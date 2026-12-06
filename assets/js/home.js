// Home page: a short list of recently verified opportunities that are confirmed open to
// international students and still possible to apply to. Not the whole database.
import { store, isSaved } from './lib/saved.js';
import { localToday } from './lib/deadlines.js';
import { verifiedPicks } from './lib/present.js';
import { row } from './opp-row.js';

export function init(items) {
  const list = document.getElementById('homePicks');
  if (!list) return;
  const today = localToday();
  const picks = verifiedPicks(items, today, 6);
  if (!picks.length) { list.closest('section').hidden = true; return; }
  list.innerHTML = picks.map(o => row(o, { today, saved: isSaved(store.get(), o.id) })).join('');
  list.addEventListener('click', e => { const b = e.target.closest('[data-save]'); if (b) store.toggle(b.dataset.save); });
  store.subscribe(st => list.querySelectorAll('[data-save]').forEach(b => b.setAttribute('aria-pressed', String(isSaved(st, b.dataset.save)))));
}
