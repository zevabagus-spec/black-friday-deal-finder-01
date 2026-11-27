// Lantern's behaviour: hash routes, live search and filters, sorting, the
// cross-store comparison strip, and the stats bar. All data comes from deals.js;
// nothing is fetched from the network, so the site works offline.
//
//   #/            the deal list, with search and filters
//   #/deal/<id>   one deal, with its full check record
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals, compareGroups } from './deals.js';
import { listPage, dealPage, dealRows, missingPage, compareStrip } from './views.js';

const app = document.getElementById('app');
const stats = document.getElementById('stats');

const categories = [...new Set(deals.map((d) => d.category))].sort();
const stores = [...new Set(deals.map((d) => d.store))].sort();

const state = { q: '', category: 'All categories', store: 'All stores', minOff: '0', sort: 'discount' };

function percentOff(d) {
  return Math.round((1 - d.price / d.was) * 100);
}

function applyFilters() {
  const q = state.q.trim().toLowerCase();
  const min = Number(state.minOff);
  let shown = deals.filter(
    (d) =>
      (q === '' || `${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) &&
      (state.category === 'All categories' || d.category === state.category) &&
      (state.store === 'All stores' || d.store === state.store) &&
      percentOff(d) >= min,
  );
  if (state.sort === 'discount') shown.sort((a, b) => percentOff(b) - percentOff(a) || b.was - b.price - (a.was - a.price));
  if (state.sort === 'saving') shown.sort((a, b) => b.was - b.price - (a.was - a.price));
  if (state.sort === 'price') shown.sort((a, b) => a.price - b.price);
  if (state.sort === 'newlow') {
    const rank = { 'new-low': 0, strong: 1, routine: 2 };
    shown.sort((a, b) => rank[a.verdict] - rank[b.verdict] || percentOff(b) - percentOff(a));
  }
  return shown;
}

function renderStats() {
  const totalSaved = deals.reduce((sum, d) => sum + (d.was - d.price), 0);
  const newLows = deals.filter((d) => d.verdict === 'new-low').length;
  const best = deals.reduce((a, b) => (percentOff(b) > percentOff(a) ? b : a), deals[0]);
  stats.innerHTML =
    `<span><b>${deals.length}</b> deals checked</span>` +
    `<span><b>${stores.length}</b> stores</span>` +
    `<span><b>${newLows}</b> new lows</span>` +
    `<span>Biggest cut: <b>${percentOff(best)}% off</b> the ${best.title}</span>` +
    `<span>Total savings on this page: <b>$${totalSaved.toLocaleString('en-US')}</b></span>`;
}

function renderList() {
  document.title = 'Lantern — Black Friday deals worth chasing';
  const shown = applyFilters();
  app.innerHTML = listPage(shown, state, categories, stores) + compareStrip(compareGroups());
  const count = document.getElementById('count');
  count.textContent = `Showing ${shown.length} of ${deals.length} deals — all prices checked Friday 27 November 2026 (UTC).`;
  const grid = document.getElementById('deals');
  const rerender = () => {
    const next = applyFilters();
    grid.innerHTML = dealRows(next);
    count.textContent = `Showing ${next.length} of ${deals.length} deals — all prices checked Friday 27 November 2026 (UTC).`;
  };
  document.getElementById('q').addEventListener('input', (e) => {
    state.q = e.target.value;
    rerender();
  });
  for (const id of ['category', 'store', 'minOff', 'sort']) {
    document.getElementById(id).addEventListener('change', (e) => {
      state[id] = e.target.value;
      rerender();
    });
  }
}

function readHashState() {
  // Deep-linkable filters: #/?category=Audio&minOff=50&sort=price&store=Amazon&q=dyson
  // Unknown or invalid values are ignored, so a bad link never breaks the page.
  const query = location.hash.split('?')[1];
  if (!query) return;
  const params = new URLSearchParams(query);
  const q = params.get('q');
  if (q !== null) state.q = q.slice(0, 80);
  const category = params.get('category');
  if (category && (category === 'All categories' || categories.includes(category))) state.category = category;
  const store = params.get('store');
  if (store && (store === 'All stores' || stores.includes(store))) state.store = store;
  const minOff = params.get('minOff');
  if (['0', '25', '40', '50'].includes(minOff)) state.minOff = minOff;
  const sort = params.get('sort');
  if (['discount', 'saving', 'price', 'newlow'].includes(sort)) state.sort = sort;
}

function render() {
  window.__shotReady = false;
  renderStats();
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    if (found) {
      document.title = `${found.title} | Lantern`;
      const sibling = found.group
        ? deals.find((d) => d.group === found.group && d.id !== found.id)
        : undefined;
      app.innerHTML = dealPage(found, sibling);
    } else {
      document.title = 'Not found | Lantern';
      app.innerHTML = missingPage();
    }
  } else {
    readHashState();
    renderList();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
