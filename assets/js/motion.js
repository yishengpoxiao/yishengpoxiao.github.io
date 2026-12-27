(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)');
  const light = document.querySelector('.pointer-light');
  let pending, active;

  function release() {
    if (!active) return;
    active.style.removeProperty('translate');
    active.style.removeProperty('--rx');
    active.style.removeProperty('--ry');
    active = null;
  }

  function reset() {
    cancelAnimationFrame(pending);
    light.classList.remove('lit', 'over-link');
    release();
  }

  // Batch pointer events into one layout read and paint per frame.
  function move(event) {
    if (event.pointerType !== 'mouse' || event.target.closest('input, textarea, select, dialog, .calendar, .token-bars')) {
      reset();
      return;
    }
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      const { clientX: x, clientY: y, target } = event;
      const glass = target.closest('.glass');
      const panel = glass?.getBoundingClientRect();
      const tilt = target.closest('.figure, .brain');
      const item = tilt || target.closest('.social a, .bar .icon-button, .to-top');
      const box = item?.getBoundingClientRect();

      light.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      light.classList.toggle('over-link', !!target.closest('a:not(.figure),button'));
      light.classList.add('lit');
      if (panel) {
        glass.style.setProperty('--shine-x', (x - panel.left) + 'px');
        glass.style.setProperty('--shine-y', (y - panel.top) + 'px');
      }
      if (item !== active) release();
      if (!item || !box.width || !box.height) return;
      active = item;
      const dx = (x - box.left) / box.width - .5;
      const dy = (y - box.top) / box.height - .5;
      if (tilt) {
        const angle = tilt.matches('.brain') ? 7 : 12;
        item.style.setProperty('--rx', -dy * angle + 'deg');
        item.style.setProperty('--ry', dx * angle + 'deg');
      } else {
        item.style.translate = dx * 10 + 'px ' + dy * 8 + 'px';
      }
    });
  }
  function track(enabled) {
    const method = enabled ? 'addEventListener' : 'removeEventListener';
    document[method]('pointermove', move, { passive: true });
    document[method]('pointerleave', reset);
    document[method]('pointercancel', reset);
    document[method]('scroll', reset, true);
    window[method]('blur', reset);
    if (!enabled) reset();
  }

  // Keep content visible by default, including when JS or animation is disabled.
  let observer;
  const playing = new Map();
  function enter(target, distance, duration, delay = 0) {
    if (target.matches(':focus-within, :target')) return;
    playing.get(target)?.cancel();
    const animation = target.animate([
      { opacity: .25, transform: 'translateY(' + distance + 'px)' },
      { opacity: 1, transform: 'none' }
    ], { duration, delay, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' });
    playing.set(target, animation);
    animation.onfinish = animation.oncancel = () => {
      if (playing.get(target) === animation) playing.delete(target);
    };
  }
  document.querySelector('.filters')?.addEventListener('resultschange', () => {
    if (!motion.matches || !observer) return;
    enter(document.getElementById('count'), 4, 180);
    let delay = 0;
    for (const paper of document.querySelectorAll('#all-publications .paper:not([hidden])')) {
      const box = paper.getBoundingClientRect();
      if (box.top >= innerHeight) break;
      if (box.bottom <= 0) continue;
      observer.unobserve(paper);
      enter(paper, 9, 260, delay);
      delay = Math.min(120, delay + 40);
    }
  });
  function reveal() {
    if (!motion.matches) {
      observer?.disconnect();
      for (const animation of playing.values()) animation.cancel();
      return;
    }
    if (!window.IntersectionObserver || !Element.prototype.animate) return;
    observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (target.matches('.calendar-window, .token-bars')) target.classList.add('charted');
        else enter(target, 16, 480);
      }
    });
    for (const block of document.querySelectorAll('.compact-section, .calendar-window, .token-bars, #all-publications .paper')) {
      if (block.hidden || block.getBoundingClientRect().top >= innerHeight) observer.observe(block);
    }
  }
  function syncPointer() {
    track(motion.matches && pointer.matches);
  }
  motion.addEventListener('change', reveal);
  motion.addEventListener('change', syncPointer);
  pointer.addEventListener('change', syncPointer);
  syncPointer();
  reveal();
})();
