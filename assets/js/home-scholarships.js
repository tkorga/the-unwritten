// Home page scholarship section: verified scholarships open now, fully funded first.
import { featured } from './lib/scholarships.js';
import { row } from './scholarships.js';
import { localToday } from './lib/deadlines.js';
import { store, isSaved } from './lib/saved.js';

export function init(items) {
  const list = document.getElementById('homeScholarships');
  const picks = featured(items, localToday(), 4);
  list.innerHTML = picks.length ? picks.map(r => row(r, localToday(), { compact: true })).join('') : '<li class="o-empty">No verified scholarships are open right now.</li>';
  list.addEventListener('click', e => { const b = e.target.closest('[data-save]'); if (b) store.toggle(b.dataset.save); });
  store.subscribe(st => list.querySelectorAll('[data-save]').forEach(b => b.setAttribute('aria-pressed', String(isSaved(st, b.dataset.save)))));
}
