// The opportunity row: one layout for every list of opportunities (explorer, home).
// The whole row opens the listing's detail page; the bookmark saves it. Apply lives on the detail page.
import { esc } from './lib/listings.js';
import { metaLine, deadlineSummary, eligibilityOf, monogram, detailPath } from './lib/present.js';

const ROOT = new URL('../../', import.meta.url);
export const detailUrl = id => new URL(detailPath(id), ROOT).href;

const BOOKMARK = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.4-6 4.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';

export function bookmarkButton(o, saved) {
  return `<button type="button" class="bookmark" data-save="${esc(o.id)}" aria-pressed="${saved}" aria-label="Save ${esc(o.title)}" title="Save">${BOOKMARK}</button>`;
}

export function row(o, { today, saved = false }) {
  const el = eligibilityOf(o), dl = deadlineSummary(o, today);
  return `<li class="orow${o.status === 'archived' ? ' is-archived' : ''}">
    <span class="omark" aria-hidden="true">${esc(monogram(o.organization))}</span>
    <div class="orow-body">
      <p class="orow-org">${esc(o.organization)}</p>
      <h3 class="orow-title"><a href="${esc(detailUrl(o.id))}">${esc(o.title)}</a></h3>
      <p class="orow-meta">${esc(metaLine(o))}</p>
      <p class="orow-status"><span class="elig elig-${el.tone}">${esc(el.label)}</span><span class="dl dl-${dl.tone}">${esc(dl.text)}</span></p>
    </div>
    ${bookmarkButton(o, saved)}
  </li>`;
}
