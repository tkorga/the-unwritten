// Scholarship detail page. Complete without JavaScript; this adds saving, the calendar file,
// a status line that stays current after the build date, and a back link that keeps your filters.
import { store, isSaved } from './lib/saved.js';
import { localToday, buildICS } from './lib/deadlines.js';
import { statusInfo, currentDeadline, shortDate, SAVED_PREFIX } from './lib/scholarships.js';

function download(text, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function init() {
  const page = document.getElementById('scholarship-page');
  if (!page) return;
  let r;
  try { r = JSON.parse(document.getElementById('scholarship-data').textContent); } catch (e) { return; }
  const today = localToday();

  const s = statusInfo(r, today);
  page.querySelectorAll('[data-status-label]').forEach(el => { el.textContent = s.label; el.className = `stag stag-${s.tone}`; });
  page.querySelectorAll('[data-status-when]').forEach(el => { el.textContent = s.when; });

  const cal = page.querySelector('[data-sch-ics]');
  const dl = currentDeadline(r);
  if (cal && (!dl || s.days === null || s.days < 0)) cal.hidden = true;
  cal?.addEventListener('click', () => {
    const link = r.links.apply || r.links.official;
    const ics = buildICS({ uid: `scholarship-${r.id}-${dl}`, title: `Deadline: ${r.title} (${r.organization})`, date: dl, url: link,
      description: `Scholarship deadline stated on the official page, verified ${shortDate(r.verification.lastVerified)}. Confirm the date and time zone before you apply: ${link}\n\nSaved from The Unwritten.` });
    if (!ics) return;
    download(ics, `deadline-${r.id.slice(0, 60)}.ics`);
    const label = cal.querySelector('.cal-label'); const old = label.textContent;
    label.textContent = 'Downloaded'; setTimeout(() => { label.textContent = old; }, 2000);
  });

  // Back to the list with the same filters, when you came from it.
  const back = page.querySelector('[data-back]');
  if (back && document.referrer && new URL(document.referrer).pathname === new URL(back.href).pathname && history.length > 1) {
    back.addEventListener('click', e => { e.preventDefault(); history.back(); });
  }

  const id = SAVED_PREFIX + r.id;
  const buttons = [...page.querySelectorAll('[data-save]')];
  const sync = st => buttons.forEach(b => {
    const on = isSaved(st, id);
    b.setAttribute('aria-pressed', String(on));
    const label = b.querySelector('.save-text'); if (label) label.textContent = on ? 'Saved' : 'Save';
  });
  buttons.forEach(b => b.addEventListener('click', () => store.toggle(id)));
  sync(store.get());
  store.subscribe(sync);
}
