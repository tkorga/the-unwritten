// The opportunity row: one layout for every list of opportunities (explorer, home).
// The whole row opens the listing's detail page; the bookmark saves it. Apply lives on the detail page.
import { esc } from './lib/listings.js';
import { metaLine, deadlineSummary, eligibilityOf, monogram, detailPath, logoFile } from './lib/present.js';
import { icon } from './lib/icons.js';

const ROOT = new URL('../../', import.meta.url);
export const detailUrl = id => new URL(detailPath(id), ROOT).href;

export function orgMark(o, cls = 'omark') {
  const file = logoFile(o);
  return file
    ? `<img class="${cls} omark-img" src="${esc(new URL(`assets/logos/${file}`, ROOT).href)}" alt="" width="40" height="40" loading="lazy">`
    : (m => `<span class="${cls}" data-len="${m.length}" aria-hidden="true">${esc(m)}</span>`)(monogram(o.organization));
}

const BOOKMARK = icon('bookmark', 18);

export function bookmarkButton(o, saved) {
  return `<button type="button" class="bookmark" data-save="${esc(o.id)}" aria-pressed="${saved}" aria-label="Save ${esc(o.title)}" title="Save">${BOOKMARK}</button>`;
}

export function row(o, { today, saved = false }) {
  const el = eligibilityOf(o), dl = deadlineSummary(o, today);
  return `<li class="orow${o.status === 'archived' ? ' is-archived' : ''}">
    ${orgMark(o)}
    <div class="orow-body">
      <p class="orow-org">${esc(o.organization)}</p>
      <h3 class="orow-title"><a href="${esc(detailUrl(o.id))}">${esc(o.title)}</a></h3>
      <p class="orow-meta">${esc(metaLine(o))}</p>
      <p class="orow-status"><span class="elig elig-${el.tone}">${esc(el.label)}</span><span class="dl dl-${dl.tone}">${esc(dl.text)}</span></p>
    </div>
    ${bookmarkButton(o, saved)}
  </li>`;
}
