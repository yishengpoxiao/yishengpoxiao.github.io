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

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const theme = document.getElementById('theme-toggle');
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const isDark = mode => mode === 'dark' || (mode === 'auto' && systemDark.matches);
  const modes = ['auto', 'light', 'dark'];
  function updateTheme() {
    const mode = document.documentElement.dataset.mode;
    const next = modes[(modes.indexOf(mode) + 1) % modes.length];
    theme.querySelector('use').setAttribute('href', '#' + mode);
    theme.title = messages.theme.replace('{mode}', messages[mode]).replace('{next}', messages[next]);
    theme.setAttribute('aria-label', theme.title);
    const apply = () => {
      document.documentElement.dataset.mode = next;
      try { localStorage.setItem('site-theme-mode', next); } catch {}
      updateTheme();
      const icon = theme.querySelector('.icon');
      if (motion.matches && icon.animate) {
        icon.animate([{ transform: 'rotate(-55deg) scale(.7)' }, { transform: 'none' }],
          { duration: 300, easing: 'cubic-bezier(.2,.8,.25,1.3)' });
      }
    };
    theme.onclick = () => {
      if (!motion.matches || !document.startViewTransition || isDark(mode) === isDark(next)) {
        apply();
        return;
      }
      const box = theme.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const root = document.documentElement;
      root.style.setProperty('--theme-origin', x + 'px ' + y + 'px');
      root.style.setProperty('--theme-radius', Math.ceil(radius) + 'px');
      document.startViewTransition(apply);
    };
  }
  updateTheme();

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
  const nav = document.getElementById('site-nav');
  const header = document.querySelector('header');
  const topics = document.getElementById('topic-menu');
  const disclosure = document.getElementById('topic-toggle');
  const compact = matchMedia('(max-width: 1020px)');
  disclosure.hidden = false;
  function setTopics(open) {
    topics.hidden = !open;
    disclosure.setAttribute('aria-expanded', String(open));
    if (open && compact.matches) nav.scrollTop = nav.scrollHeight;
  }
  disclosure.addEventListener('click', () => setTopics(topics.hidden));
  disclosure.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setTopics(true);
      topics.querySelector('a').focus();
    }
  });
  function setMenu(open) {
    if (!open) setTopics(false);
    header.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.querySelector('use').setAttribute('href', open ? '#close' : '#menu');
  }
  menu.addEventListener('click', () => {
    const opening = !header.classList.contains('open');
    setMenu(opening);
    if (opening) header.querySelector('nav a').focus({ preventScroll: true });
  });
  compact.addEventListener('change', () => setMenu(false));
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
    else if (!event.target.closest('.archive-tools')) setTopics(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!topics.hidden) {
      setTopics(false);
      disclosure.focus();
    } else if (header.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  header.addEventListener('focusout', event => {
    if (!event.relatedTarget) return;
    if (!event.relatedTarget.closest('.archive-tools')) setTopics(false);
    if (!header.contains(event.relatedTarget)) setMenu(false);
  });

  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = links.map(link => document.querySelector(link.hash));
  const back = document.querySelector('.to-top');
  const footer = back.parentElement;
  function placeBackButton() {
    // Keep the button clear of charts and list controls on narrow screens.
    if (compact.matches) language.before(back);
    else footer.append(back);
  }
  compact.addEventListener('change', placeBackButton);
  placeBackButton();
  back.classList.add('floating');
  let frame;
  function updateScroll() {
    frame = null;
    const distance = document.documentElement.scrollHeight - innerHeight;
    const bottom = scrollY >= distance - 2;
    let current = bottom ? sections.length - 1 : 0;
    const headerHeight = header.offsetHeight;
    sections.forEach((section, index) => {
      const top = section.getBoundingClientRect().top;
      if (bottom) {
        // Two anchor links can share the same final scroll position.
        if (links[index].hash === location.hash && top >= headerHeight - 1) current = index;
      } else if (top <= headerHeight + 60) current = index;
    });
    const selected = links[current];
    if (selected && !compact.matches) {
      const left = selected.offsetLeft;
      const width = selected.offsetWidth;
      nav.style.setProperty('--pill-x', left + 'px');
      nav.style.setProperty('--pill-width', width + 'px');
    }
    links.forEach((link, index) => {
      if (index === current) {
        if (!link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
      } else link.removeAttribute('aria-current');
    });
    header.classList.toggle('scrolled', scrollY > 24);
    back.classList.toggle('visible', scrollY > Math.min(320, innerHeight * .45));
    const progress = distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 0;
    back.style.setProperty('--progress', progress + 'turn');
  }
  function scheduleScroll() {
    if (!frame) frame = requestAnimationFrame(updateScroll);
  }
  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('hashchange', scheduleScroll);
  window.addEventListener('resize', scheduleScroll);
  if ('ResizeObserver' in window) {
    const layout = new ResizeObserver(scheduleScroll);
    layout.observe(document.body);
    layout.observe(nav);
  }
  updateScroll();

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
        if (bottom > max) {
          // Stacked thumbnails can leave the title below the list's scroll boundary.
          if (i === 0 && publications && compact.matches) height = bottom;
          break;
        }
        if (i === limit - 1 || bottom > max * .62) height = bottom;
      }
      const overflow = content.offsetHeight > height + 1;
      const expanded = overflow && toggle.getAttribute('aria-expanded') === 'true';
      toggle.hidden = !overflow;
      toggle.setAttribute('aria-expanded', String(expanded));
      viewport.style.maxHeight = overflow ? (expanded ? content.offsetHeight : height) + 'px' : 'none';
      slider.hidden = !overflow || expanded;
      if (slider.hidden) {
        viewport.removeAttribute('tabindex');
      } else {
        viewport.tabIndex = 0;
        const thumb = height ** 2 / content.offsetHeight;
        slider.style.setProperty('--thumb-height', Math.max(28, Math.round(thumb)) + 'px');
        syncSlider();
      }
    }
    toggle.addEventListener('click', () => {
      toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
      measure();
    });
    viewport.addEventListener('transitionend', syncSlider);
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
