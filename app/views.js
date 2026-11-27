// HTML for every page of Lantern, built from the deal data. Every value that comes
// from the data is escaped before it goes into the page, and every price shown is
// computed from the deal's own price and was fields, so the discount on screen
// always matches the two prices.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
const saved = (d) => d.was - d.price;
const day = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';

const VERDICTS = {
  'new-low': { label: 'NEW LOW', note: 'Lowest price the sources have ever tracked.' },
  strong: { label: 'STRONG DEAL', note: 'A deep, genuine cut worth acting on.' },
  routine: { label: 'ROUTINE SALE', note: 'A real discount, but a small one.' },
};

export function verdictChip(d) {
  const v = VERDICTS[d.verdict] || VERDICTS.routine;
  return `<span class="verdict verdict-${escape(d.verdict)}">${escape(v.label)}</span>`;
}

export function dealCard(d) {
  return `<article class="card">
  <div class="card-top"><span class="store">${escape(d.store)}</span><span class="category">${escape(d.category)}</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="price-line"><span class="price">${usd(d.price)}</span> <s class="was">${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
  <p class="save-line">You save ${usd(saved(d))}</p>
  <p class="verdict-line">${verdictChip(d)} <span class="verdict-note">${escape(d.verdictNote)}</span></p>
  <p class="checked-line">Checked ${day(d.checked)} · ${escape(d.source)}</p>
  <p class="buy-line"><a class="buy" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} &rarr;</a></p>
</article>`;
}

export function dealRows(deals) {
  if (deals.length === 0) {
    return '<p class="empty">No deal matches those filters. Try clearing the search or choosing a wider discount.</p>';
  }
  return deals.map(dealCard).join('');
}

export function compareStrip(groups) {
  if (groups.length === 0) return '';
  const rows = groups
    .map((g) => {
      const best = g[0];
      const others = g.slice(1);
      const cells = others
        .map(
          (o) =>
            `<span class="compare-other">${escape(o.store)} ${usd(o.price)} <em>+${usd(o.price - best.price)} more</em></span>`,
        )
        .join('');
      return `<li><strong>${escape(best.title)}</strong> — best price <b>${usd(best.price)} at ${escape(best.store)}</b> ${cells}</li>`;
    })
    .join('');
  return `<section class="compare"><h2>Same product, two stores — the cheaper one wins</h2><ul>${rows}</ul></section>`;
}

export function listPage(deals, state, categories, stores) {
  const catOptions = ['All categories', ...categories]
    .map((c) => `<option value="${escape(c)}"${state.category === c ? ' selected' : ''}>${escape(c)}</option>`)
    .join('');
  const storeOptions = ['All stores', ...stores]
    .map((s) => `<option value="${escape(s)}"${state.store === s ? ' selected' : ''}>${escape(s)}</option>`)
    .join('');
  const minOptions = [
    ['0', 'Any discount'],
    ['25', '25% off or more'],
    ['40', '40% off or more'],
    ['50', '50% off or more'],
  ]
    .map(([v, label]) => `<option value="${v}"${state.minOff === v ? ' selected' : ''}>${label}</option>`)
    .join('');
  const sortOptions = [
    ['discount', 'Biggest discount first'],
    ['saving', 'Biggest saving ($) first'],
    ['price', 'Lowest price first'],
    ['newlow', 'New lows first'],
  ]
    .map(([v, label]) => `<option value="${v}"${state.sort === v ? ' selected' : ''}>${label}</option>`)
    .join('');
  return `<section class="hero">
  <h1>Black Friday deals worth chasing</h1>
  <p>36 real deals, each price checked at its store on Friday 27 November 2026. Every card shows the sale price, the usual price, the discount, when it was checked and where the price was read — plus an honest verdict on whether it is really a deal.</p>
</section>
<section class="filters" aria-label="Search and filters">
  <label>Search <input id="q" type="search" placeholder="Try &ldquo;headphones&rdquo; or &ldquo;Dyson&rdquo;" value="${escape(state.q)}"></label>
  <label>Category <select id="category">${catOptions}</select></label>
  <label>Store <select id="store">${storeOptions}</select></label>
  <label>Discount <select id="minOff">${minOptions}</select></label>
  <label>Sort by <select id="sort">${sortOptions}</select></label>
</section>
<p class="count" id="count"></p>
<div class="deals" id="deals">${dealRows(deals)}</div>`;
}

export function dealPage(d, sibling) {
  const compareLine = sibling
    ? `<p class="compare-note">Same product at ${escape(sibling.store)}: ${usd(sibling.price)} — ${sibling.price > d.price ? `this one is ${usd(sibling.price - d.price)} cheaper here` : `that one is ${usd(d.price - sibling.price)} cheaper there`}.</p>`
    : '';
  return `<p><a class="back" href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="card-top"><span class="store">${escape(d.store)}</span><span class="category">${escape(d.category)}</span></div>
  <h1>${escape(d.title)}</h1>
  <p class="price-line big"><span class="price">${usd(d.price)}</span> <s class="was">${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
  <p class="save-line">You save ${usd(saved(d))} (${percentOff(d)}% off the usual price).</p>
  <p class="verdict-line">${verdictChip(d)} <span class="verdict-note">${escape(d.verdictNote)}</span></p>
  ${compareLine}
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Discount</dt><dd>${percentOff(d)}% off — you save ${usd(saved(d))}</dd>
    <dt>Price checked</dt><dd>${day(d.checked)}</dd>
    <dt>Where it was read</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p><a class="buy" href="${escape(d.url)}" target="_blank" rel="noopener">View it at ${escape(d.store)} &rarr;</a></p>
  <p class="fine">Prices move during Black Friday — check the price at the store before you buy. This site lists no product, price or link that no store or deals source showed when it was checked.</p>
</article>`;
}

export function missingPage() {
  return `<h1>Not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
