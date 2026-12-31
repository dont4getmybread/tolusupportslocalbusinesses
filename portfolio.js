'use strict';

(() => {
  const filters = document.querySelector('.client-filters');
  const search = filters.querySelector('input');
  const options = [...filters.querySelectorAll('[data-category]')];
  const clients = [...document.querySelectorAll('.client[data-ticket]')];
  const empty = document.querySelector('.no-results');
  const status = document.querySelector('.client-status');
  let category = 'all';

  // Respond to the pointer in use, including a mouse on a touchscreen laptop.
  // Without JavaScript the links stay visible and usable.
  clients.forEach((client, index) => {
    const heading = client.querySelector('h2');
    const info = client.querySelector('.client-info');
    const toggle = document.createElement('button');
    info.id = 'client-details-' + index;
    toggle.type = 'button';
    toggle.className = 'client-toggle';
    toggle.textContent = heading.textContent;
    toggle.setAttribute('aria-controls', info.id);
    heading.replaceChildren(toggle);

    function reveal(open) {
      toggle.setAttribute('aria-expanded', String(open));
      client.classList.toggle('is-open', open);
    }
    reveal(false);

    let hovering = false;
    client.addEventListener('pointerenter', event => {
      hovering = event.pointerType === 'mouse';
      if (hovering) reveal(true);
    });
    client.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      hovering = false;
      if (!info.querySelector(':focus-visible')) reveal(false);
    });
    toggle.addEventListener('click', event => {
      if (!hovering || event.detail === 0) reveal(!client.classList.contains('is-open'));
    });
    client.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      toggle.focus();
      reveal(false);
    });
    client.addEventListener('focusout', event => {
      if (!hovering && !client.contains(event.relatedTarget)) reveal(false);
    });
    document.addEventListener('pointerdown', event => {
      if (!client.contains(event.target)) reveal(false);
    });
  });
  document.querySelector('.client-grid').classList.add('enhanced');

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
