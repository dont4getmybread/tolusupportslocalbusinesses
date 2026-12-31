'use strict';

(() => {
  const filters = document.querySelector('.client-filters');
  const search = filters.querySelector('input');
  const options = [...filters.querySelectorAll('[data-category]')];
  const clients = [...document.querySelectorAll('.client[data-ticket]')];
  const empty = document.querySelector('.no-results');
  const status = document.querySelector('.client-status');
  let category = 'all';

  function normalise(value) {
    return value.toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function render() {
    const term = normalise(search.value);
    let count = 0;
    for (const option of options) {
      option.setAttribute('aria-pressed', String(option.dataset.category === category));
    }
    for (const client of clients) {
      const keywords = [client.querySelector('h2').textContent, client.querySelector('p').textContent,
        client.dataset.keywords, client.dataset.ticket];
      const matches = keywords.some(word => normalise(word).includes(term));
      client.hidden = !matches || (category !== 'all' && category !== client.dataset.ticket);
      if (!client.hidden) count++;
    }
    empty.hidden = count !== 0;
    status.textContent = count === 1 ? '1 client shown' : count + ' clients shown';
  }

  function readFilter() {
    const value = new URLSearchParams(location.search).get('category');
    category = options.some(button => button.dataset.category === value) ? value : 'all';
    render();
  }

  function choose(value) {
    const url = new URL(location.href);
    if (value === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', value);
    if (url.href !== location.href) history.pushState(null, '', url);
    category = value;
    render();
  }

  for (const option of options) {
    option.addEventListener('click', () => choose(option.dataset.category));
  }
  search.addEventListener('input', render);
  empty.querySelector('button').addEventListener('click', () => {
    search.value = '';
    choose('all');
    search.focus();
  });
  window.addEventListener('popstate', readFilter);
  window.addEventListener('pageshow', readFilter);
  readFilter();
  filters.hidden = false;
})();
