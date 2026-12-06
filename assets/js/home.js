// Home page: a short list of recently verified opportunities that are confirmed open to
// international students and still possible to apply to. Not the whole database.
import { store, isSaved } from './lib/saved.js';
import { localToday } from './lib/deadlines.js';
import { verifiedPicks } from './lib/present.js';
import { row } from './opp-row.js';

export function init(items) {
  const list = document.getElementById('homePicks'), hero = document.getElementById('heroPicks');
  if (!list) return;
  const today = localToday();
  // When the hero shows the three soonest (hero option A), the list below continues with the next six.
  const all = verifiedPicks(items, today, hero ? 9 : 6);
  const heroPicks = hero ? all.slice(0, 3) : [], picks = hero ? all.slice(3) : all;
  const fill = (el, xs) => {
    el.innerHTML = xs.map(o => row(o, { today, saved: isSaved(store.get(), o.id) })).join('');
    el.addEventListener('click', e => { const b = e.target.closest('[data-save]'); if (b) store.toggle(b.dataset.save); });
  };
  if (hero) fill(hero, heroPicks);
  if (!picks.length) list.closest('section').hidden = true; else fill(list, picks);
  store.subscribe(st => document.querySelectorAll('#homePicks [data-save], #heroPicks [data-save]').forEach(b => b.setAttribute('aria-pressed', String(isSaved(st, b.dataset.save)))));
}
