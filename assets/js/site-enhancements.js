(() => {
  const language = document.getElementById('language-toggle');
  function syncLanguageLink() {
    language.search = location.search;
    language.hash = location.hash;
  }
  syncLanguageLink();
  window.addEventListener('hashchange', syncLanguageLink);
  language.addEventListener('click', () => {
    syncLanguageLink();
    const active = document.querySelector('#site-nav [aria-current="location"]');
    if (active) language.hash = window.scrollY > 80 ? active.hash : '';
    try { localStorage.setItem('site-language', language.dataset.language); } catch {}
  });

  const theme = document.getElementById('theme-toggle');
  const modes = ['auto', 'light', 'dark'];
  function updateTheme() {
    const mode = document.documentElement.dataset.mode;
    const next = modes[(modes.indexOf(mode) + 1) % modes.length];
    theme.querySelector('use').setAttribute('href', '#' + mode);
    theme.title = messages.theme.replace('{mode}', messages[mode]).replace('{next}', messages[next]);
    theme.setAttribute('aria-label', theme.title);
    theme.onclick = () => {
      document.documentElement.dataset.mode = next;
      try { localStorage.setItem('site-theme-mode', next); } catch {}
      updateTheme();
    };
  }
  updateTheme();

  // Only track the reflection while a pointer is over a glass surface.
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  for (const panel of document.querySelectorAll('.glass')) {
    let frame;
    panel.addEventListener('pointermove', event => {
      if (!motion.matches || !finePointer.matches || frame) return;
      frame = requestAnimationFrame(() => {
        const bounds = panel.getBoundingClientRect();
        panel.style.setProperty('--shine-x', (event.clientX - bounds.left) + 'px');
        panel.style.setProperty('--shine-y', (event.clientY - bounds.top) + 'px');
        frame = null;
      });
    }, { passive: true });
  }

  const viewer = document.getElementById('figure-viewer');
  if (viewer && typeof viewer.showModal === 'function') {
    const image = viewer.querySelector('img');
    const title = document.getElementById('figure-title');
    const source = viewer.querySelector('.source-link');
    const original = viewer.querySelector('.original-link');
    const close = viewer.querySelector('button');
    for (const link of document.querySelectorAll('a.figure')) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const from = link.getBoundingClientRect();
        const thumbnail = link.querySelector('img');
        image.src = original.href = link.href;
        image.alt = thumbnail.alt;
        title.textContent = link.closest('.paper').querySelector('h3').textContent;
        source.textContent = link.dataset.label;
        source.href = link.dataset.source;
        viewer.showModal();
        if (motion.matches && viewer.animate) {
          const to = viewer.getBoundingClientRect();
          const dx = from.x + from.width / 2 - to.x - to.width / 2;
          const dy = from.y + from.height / 2 - to.y - to.height / 2;
          viewer.animate([
            { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + from.width / to.width + ')', opacity: .3 },
            { transform: 'none', opacity: 1 }
          ], { duration: 350, easing: 'cubic-bezier(.2,.8,.25,1)' });
        }
      });
    }
    close.addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', event => {
      if (event.target !== viewer) return;
      const box = viewer.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) viewer.close();
    });
  }

  const menu = document.getElementById('mobile-menu-btn');
  const header = document.querySelector('header');
  function setMenu(open) {
    header.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.querySelector('use').setAttribute('href', open ? '#close' : '#menu');
  }
  menu.addEventListener('click', () => {
    const opening = !header.classList.contains('open');
    setMenu(opening);
    if (opening) header.querySelector('nav a').focus({ preventScroll: true });
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });

  const links = [...document.querySelectorAll('#site-nav a[href^="#"]')];
  if (links.length) {
    const sections = links.map(link => document.querySelector(link.hash));
    function highlight() {
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      let current = bottom ? sections.length - 1 : 0;
      sections.forEach((section, index) => {
        const top = section.getBoundingClientRect().top;
        if (bottom) {
          // Two anchor links can share the same final scroll position.
          if (links[index].hash === location.hash && top >= header.offsetHeight - 1) current = index;
        } else if (top <= header.offsetHeight + 60) current = index;
      });
      links.forEach((link, index) => {
        if (index === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    window.addEventListener('scroll', highlight, { passive: true });
    window.addEventListener('hashchange', highlight);
    window.addEventListener('resize', highlight);
    highlight();
  }

  // Size short lists naturally. Keep the last visible row intact where possible.
  for (const section of document.querySelectorAll('.compact-section')) {
    const viewport = section.querySelector('.list-viewport');
    const content = section.querySelector('.list-content');
    const toggle = section.querySelector('.expand-list');
    const slider = section.querySelector('.list-slider');
    const publications = section.id === 'publications';
    function syncSlider() {
      const distance = viewport.scrollHeight - viewport.clientHeight;
      if (distance > 0) slider.value = 100 * viewport.scrollTop / distance;
    }
    viewport.addEventListener('scroll', syncSlider, { passive: true });
    slider.addEventListener('input', () => {
      viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) * slider.valueAsNumber / 100;
    });
    function measure() {
      const limit = publications ? 2 : 3;
      const rows = content.querySelectorAll('li');
      const max = Math.max(175, window.innerHeight * (publications ? .64 : .42));
      const top = content.getBoundingClientRect().top;
      let height = max;
      for (let i = 0; i < Math.min(limit, rows.length); i++) {
        const bottom = Math.ceil(rows[i].getBoundingClientRect().bottom - top);
        if (bottom > max) break;
        if (i === limit - 1 || bottom > max * .62) height = bottom;
      }
      const overflow = content.offsetHeight > height + 1;
      const expanded = overflow && toggle.getAttribute('aria-expanded') === 'true';
      toggle.hidden = !overflow;
      toggle.setAttribute('aria-expanded', String(expanded));
      viewport.style.maxHeight = overflow && !expanded ? height + 'px' : 'none';
      slider.hidden = !overflow || expanded;
      if (slider.hidden) {
        viewport.removeAttribute('tabindex');
      } else {
        viewport.tabIndex = 0;
        const thumb = viewport.clientHeight ** 2 / viewport.scrollHeight;
        slider.style.setProperty('--thumb-height', Math.max(28, Math.round(thumb)) + 'px');
        syncSlider();
      }
    }
    toggle.addEventListener('click', () => {
      toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
      measure();
    });
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(content);
    window.addEventListener('resize', measure);
    measure();
  }

  const copy = document.getElementById('copy-email');
  if (!copy) return;
  let reset;
  copy.addEventListener('click', async () => {
    const email = copy.dataset.email;
    let copied = false;
    try {
      await navigator.clipboard.writeText(email);
      copied = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(copy.previousElementSibling);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copied = document.execCommand('copy');
      if (copied) selection.removeAllRanges();
    }
    copy.nextElementSibling.textContent = copied ? messages.copied : messages.selected;
    if (copied) copy.querySelector('use').setAttribute('href', '#check');
    clearTimeout(reset);
    reset = setTimeout(() => {
      copy.nextElementSibling.textContent = '';
      copy.querySelector('use').setAttribute('href', '#copy');
    }, 1800);
  });
})();
