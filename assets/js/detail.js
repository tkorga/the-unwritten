// Opportunity detail page. The page is complete without JavaScript (built by scripts/build-site.mjs);
// this adds saving and keeps the "closes in N days" line current.
import { store, isSaved } from './lib/saved.js';
import { localToday } from './lib/deadlines.js';
import { deadlineSummary } from './lib/present.js';

export function init() {
  const page = document.getElementById('detail-page');
  if (!page) return;
  let listing = null;
  try { listing = JSON.parse(document.getElementById('listing-data').textContent); } catch (e) { return; }

  const dl = page.querySelector('[data-deadline-summary]');
  if (dl) { const s = deadlineSummary(listing, localToday()); dl.textContent = s.text; dl.className = `dl dl-${s.tone}`; }
  // A deadline that has passed since the page was built no longer offers a calendar reminder.
  const cal = page.querySelector('[data-ics]');
  if (cal && deadlineSummary(listing, localToday()).text.startsWith('Deadline passed')) cal.hidden = true;

  const buttons = [...page.querySelectorAll('[data-save]')];
  const sync = st => buttons.forEach(b => {
    const on = isSaved(st, listing.id);
    b.setAttribute('aria-pressed', String(on));
    const label = b.querySelector('.save-text');
    if (label) label.textContent = on ? 'Saved' : 'Save';
  });
  buttons.forEach(b => b.addEventListener('click', () => store.toggle(listing.id)));
  sync(store.get());
  store.subscribe(sync);
}
