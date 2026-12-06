// Home page, filled from the live listing data:
// - Closing soon (hero panel): confirmed eligible listings with a verified, upcoming deadline, soonest first.
// - Confirmed open: recently verified confirmed listings, skipping any already shown in the panel.
import { store, isSaved } from './lib/saved.js';
import { localToday, confirmedDeadline, daysLeft } from './lib/deadlines.js';
import { esc, formatDate } from './lib/listings.js';
import { verifiedPicks, closingPicks } from './lib/present.js';
import { row, detailUrl, orgMark } from './opp-row.js';

const PANEL = 4, LIST = 6;

function panelItem(o, today) {
  const n = daysLeft(confirmedDeadline(o), today);
  const when = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `${n} days`;
  return `<li class="closing-item">
    <a href="${esc(detailUrl(o.id))}">
      <span class="closing-days${n <= 7 ? ' is-urgent' : ''}"><span class="visually-hidden">Closes in </span>${esc(when)}</span>
      ${orgMark(o, 'omark omark-sm')}
      <span class="closing-body"><span class="closing-title">${esc(o.title)}</span><span class="closing-org">${esc(o.organization)} · ${esc(formatDate(o.deadline.date))}</span></span>
    </a>
  </li>`;
}

export function init(items) {
  const today = localToday();
  const shown = new Set();

  const panel = document.getElementById('closingList');
  if (panel) {
    const all = closingPicks(items, today), top = all.slice(0, PANEL);
    top.forEach(o => shown.add(o.id));
    panel.innerHTML = top.map(o => panelItem(o, today)).join('');
    document.getElementById('closingEmpty').hidden = top.length > 0;
    const more = document.getElementById('closingAll');
    if (more && all.length) more.firstChild.textContent = `${all.length} confirmed deadlines ahead · see all `;
  }

  const list = document.getElementById('homePicks');
  if (!list) return;
  const picks = verifiedPicks(items, today, LIST + PANEL).filter(o => !shown.has(o.id)).slice(0, LIST);
  if (!picks.length) { list.closest('section').hidden = true; return; }
  list.innerHTML = picks.map(o => row(o, { today, saved: isSaved(store.get(), o.id) })).join('');
  list.addEventListener('click', e => { const b = e.target.closest('[data-save]'); if (b) store.toggle(b.dataset.save); });
  store.subscribe(st => list.querySelectorAll('[data-save]').forEach(b => b.setAttribute('aria-pressed', String(isSaved(st, b.dataset.save)))));
}
