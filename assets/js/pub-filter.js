(() => {
  const filters = document.querySelector('.filters');
  const topics = [...filters.querySelectorAll('[data-topic]')];
  const clear = filters.querySelector('[type=reset]');
  const status = document.getElementById('count');
  const groups = [...document.querySelectorAll('.year-group')];
  const papers = [...document.querySelectorAll('.paper')];
  const fields = ['year', 'type', 'role'];
  const search = filters.elements.q;
  const normalize = value => value.toLowerCase().trim().replace(/\s+/g, ' ');
  const entries = papers.map(paper => ({
    paper,
    text: normalize(paper.dataset.keywords + ' ' + [...paper.querySelectorAll('h3, .venue, .authors')].map(el => el.textContent).join(' ')),
    tags: paper.dataset.tags.split(',').map(normalize)
  }));
  let topic = '';
  let legacy = '';

  function readURL() {
    const params = new URLSearchParams(location.search);
    search.value = params.get('q') || '';
    for (const field of fields) {
      const select = filters.elements[field];
      select.value = params.get(field) || '';
      if (!select.value) select.selectedIndex = 0;
    }
    topic = topics.find(button => button.dataset.topic === params.get('topic'))?.dataset.topic || '';
    // Keep bookmarks from the original single-filter publication page working.
    const previous = normalize(params.get('filter') || '');
    legacy = '';
    if (previous === 'first/co-first author') filters.elements.role.value = 'lead';
    else if (['journal', 'conference'].includes(previous)) filters.elements.type.value = previous;
    else if (!topic && previous && entries.some(entry => entry.tags.includes(previous))) {
      legacy = previous;
    }
    render();
  }

  function render() {
    document.getElementById('language-toggle').search = location.search;
    const words = normalize(search.value).split(' ');
    let count = 0;
    let changed = false;
    for (const {paper, text, tags} of entries) {
      const hide = (topic && paper.dataset.topic !== topic)
        || (legacy && !tags.includes(legacy))
        || fields.some(field => filters.elements[field].value && filters.elements[field].value !== paper.dataset[field])
        || !words.every(word => text.includes(word));
      if (hide !== paper.hidden) {
        changed = true;
        paper.hidden = hide;
      }
      if (!paper.hidden) count++;
    }
    for (const group of groups) group.hidden = !group.querySelector('.paper:not([hidden])');
    for (const button of topics) {
      button.setAttribute('aria-pressed', String(!legacy && topic === button.dataset.topic));
    }
    const active = topic || legacy || fields.some(field => filters.elements[field].value) || search.value;
    clear.hidden = !active;
    const label = count ? (active ? messages.matches : messages.total) : messages.empty;
    status.textContent = label.replace('{count}', count).replace('{total}', papers.length)
      + (legacy ? ' · ' + legacy : '');
    if (changed && !filters.hidden) filters.dispatchEvent(new Event('resultschange'));
  }

  function update() {
    const url = new URL(location.href);
    url.searchParams.delete('filter');
    if (legacy) url.searchParams.set('filter', legacy);
    for (const key of [...fields, 'q', 'topic']) {
      const value = key === 'topic' ? topic : filters.elements[key].value.trim();
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, '', url);
    render();
  }

  for (const button of topics) {
    button.addEventListener('click', () => {
      topic = button.dataset.topic;
      legacy = '';
      update();
    });
  }
  filters.addEventListener('input', update);
  filters.addEventListener('submit', event => event.preventDefault());
  filters.addEventListener('reset', () => {
    topic = legacy = '';
    requestAnimationFrame(() => {
      update();
      topics[0].focus({ preventScroll: true });
    });
  });
  window.addEventListener('popstate', readURL);
  readURL();
  filters.hidden = false;
})();
