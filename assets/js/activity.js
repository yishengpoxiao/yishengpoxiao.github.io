(() => {
  const locale = document.documentElement.lang;
  const zh = locale.startsWith('zh');
  const number = new Intl.NumberFormat(locale);
  const format = options => new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options });
  const dateLabel = format({ month: 'short', day: 'numeric', year: 'numeric' });
  const monthLabel = format({ month: 'short', year: 'numeric' });
  const shortMonth = format({ month: 'short' });
  const weekday = format({ weekday: 'short' });

  // Keep each chart to a single tab stop. A day is one row, a week one column.
  function interactions(container, step) {
    const buttons = [...container.querySelectorAll('button')];
    const readout = container.closest('article').querySelector('.activity-readout');
    let current = buttons.at(-1);
    let selected;
    current.tabIndex = 0;
    function show(button) {
      if (selected) delete selected.dataset.selected;
      selected = button;
      if (button) button.dataset.selected = '';
      readout.textContent = button?.getAttribute('aria-label') || '';
    }
    function select(button) {
      current.tabIndex = -1;
      current = button;
      current.tabIndex = 0;
      show(button);
    }
    container.addEventListener('pointerover', e => {
      const button = e.target.closest('button');
      if (button) show(button);
    });
    container.addEventListener('pointerleave', () => show(container.contains(document.activeElement) ? current : null));
    container.addEventListener('focusin', e => {
      if (e.target.matches('button')) select(e.target);
    });
    container.addEventListener('click', e => {
      const button = e.target.closest('button');
      if (button) select(button);
    });
    container.addEventListener('focusout', () => show(null));
    container.addEventListener('keydown', e => {
      const i = buttons.indexOf(current);
      const dest = { ArrowLeft: i-step, ArrowRight: i+step, Home: 0, End: buttons.length-1 };
      if (step === 7) Object.assign(dest, { ArrowUp: i-1, ArrowDown: i+1 });
      if (e.key === 'Escape') show(null);
      if (!Object.hasOwn(dest, e.key)) return;
      e.preventDefault();
      const next = buttons[dest[e.key]];
      if (next) {
        next.focus({ preventScroll: true });
        next.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' });
      }
    });
    container.hidden = false;
  }

  function addButton(parent, label) {
    const el = document.createElement('button');
    el.type = 'button';
    el.tabIndex = -1;
    el.setAttribute('aria-label', label);
    parent.append(el);
    return el;
  }

  function github(card) {
    const data = card.querySelector('script');
    const {start, end, counts, total, levels} = JSON.parse(data.textContent);
    const first = new Date(start);
    const offset = first.getUTCDay();
    const weeks = Math.ceil((counts.length + offset) / 7);
    const days = card.querySelector('.days');
    const months = card.querySelector('.months');
    const week = card.querySelector('.weekdays');
    card.style.setProperty('--weeks', weeks);
    card.querySelector('strong').textContent = number.format(total);
    card.querySelector('.activity-default').textContent = counts.filter(n => n > 0).length +
      ' ' + data.dataset.days + ' · ' + monthLabel.format(first) + ' – ' + monthLabel.format(new Date(end));
    for (const row of [1, 3, 5]) {
      const label = document.createElement('span');
      label.style.gridRow = row + 1;
      label.textContent = weekday.format(Date.UTC(2023, 0, 1 + row));
      week.append(label);
    }
    counts.forEach((value, i) => {
      const date = new Date(first.getTime() + i * 86400000);
      const column = Math.floor((i + offset) / 7) + 1;
      if ((date.getUTCDate() === 1 || (!i && date.getUTCDate() <= 10)) && column < weeks) {
        const label = document.createElement('span');
        label.style.gridColumn = column;
        label.textContent = shortMonth.format(date);
        months.append(label);
      }
      const unit = !zh && value === 1 ? 'contribution' : data.dataset.unit;
      const button = addButton(days, dateLabel.format(date) + ' · ' + number.format(value) + ' ' + unit);
      if (!i) button.style.gridRow = offset + 1;
      button.dataset.level = levels[i];
    });
    const viewport = card.querySelector('.calendar-window');
    interactions(viewport, 7);
    const latest = () => {
      if (days.contains(document.activeElement)) {
        document.activeElement.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'instant' });
      } else viewport.scrollLeft = viewport.scrollWidth;
    };
    latest();
    if ('ResizeObserver' in window) new ResizeObserver(latest).observe(viewport);
  }

  function codex(card) {
    const data = card.querySelector('script');
    const {monthly, total} = JSON.parse(data.textContent);
    const peak = Math.max(...Object.values(monthly));
    const summary = card.querySelector('strong');
    summary.textContent = new Intl.NumberFormat(locale, {
      notation: 'compact', maximumFractionDigits: 2
    }).format(total);
    summary.title = number.format(total) + ' tokens';
    const bars = card.querySelector('.token-bars');
    Object.entries(monthly).forEach(([month, value], i) => {
      const date = new Date(month + '-01');
      const amount = value == null ? data.dataset.empty : number.format(value) + ' tokens';
      const button = addButton(bars, monthLabel.format(date) + ' · ' + amount);
      if (value == null) button.dataset.empty = '';
      const bar = document.createElement('i');
      bar.style.setProperty('--delay', i * 24 + 'ms');
      button.append(bar);
      if (i % 3 === 0 || i === 11) button.append(shortMonth.format(date));
    });
    const scale = card.querySelector('.activity-scale');
    const values = Object.values(monthly);
    let linear = false;
    function draw() {
      scale.textContent = linear ? scale.dataset.linear : scale.dataset.sqrt;
      scale.setAttribute('aria-label', scale.textContent + ' · ' + scale.title);
      [...bars.children].forEach((bar, i) => {
        const fraction = peak ? values[i] / peak : 0;
        bar.style.setProperty('--value', (linear ? fraction : Math.sqrt(fraction)) * 100 + '%');
      });
    }
    scale.addEventListener('click', () => {
      linear = !linear;
      draw();
    });
    scale.hidden = false;
    draw();
    interactions(bars, 1);
  }

  const calendar = document.getElementById('github-activity');
  const tokens = document.getElementById('codex-activity');
  if (calendar) github(calendar);
  if (tokens) codex(tokens);
})();
