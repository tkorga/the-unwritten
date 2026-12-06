// "Closing soon" strip and calendar downloads.
// Any element with data-ics="<listing id>" downloads that listing's deadline as an .ics file;
// data-ics-own="<listing id>" uses the student's own deadline from the tracker instead.
import { closingSoon, localToday, daysLeftLabel, buildICS, deadlineEvent, icsFileName } from './lib/deadlines.js';
import { ELIGIBILITY, esc, safeUrl, formatDate } from './lib/listings.js';
import { store, isSaved } from './lib/saved.js';
import { requestFilter } from './filter-bus.js';

const SHOW = 8;

function download(text, name) {
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function init(items) {
  const byId = new Map(items.map(o => [o.id, o]));
  const section = document.getElementById('closing'), list = document.getElementById('clist'), note = document.getElementById('cnote');

  // calendar buttons anywhere on the page
  document.addEventListener('click', e => {
    const own = e.target.closest('[data-ics-own]');
    const prog = e.target.closest('[data-ics]');
    const btn = own || prog;
    if (!btn) return;
    const o = byId.get(btn.dataset.icsOwn || btn.dataset.ics);
    if (!o) return;
    let ev;
    if (own) {
      const date = store.get().items[o.id]?.deadline;
      if (!date) return;
      ev = { uid: `${o.id}-own-${date}`, title: `My deadline: ${o.title} (${o.organization})`, description: `Your own deadline from your shortlist on The Unwritten Careers.\nProgram page: ${o.applicationUrl}`, url: o.applicationUrl, date };
    } else {
      ev = deadlineEvent(o, o.lastVerified ? formatDate(o.lastVerified) : '');
    }
    const ics = ev && buildICS(ev);
    if (!ics) return;
    download(ics, own ? icsFileName({ title: `my ${o.title}` }) : icsFileName(o));
    const label = btn.querySelector('.cal-label');
    if (label) { const old = label.textContent; label.textContent = 'Downloaded'; setTimeout(() => { label.textContent = old; }, 2000); }
  });

  if (!section) return;
  const today = localToday();
  const soon = closingSoon(items, today, 30);
  if (!soon.length) { section.hidden = true; return; }
  section.hidden = false;

  function card({ listing: o, deadline, daysLeft }) {
    const url = safeUrl(o.applicationUrl);
    const el = ELIGIBILITY[o.eligibility?.status] || ELIGIBILITY.unverified;
    return `<li class="ccard${daysLeft <= 7 ? ' urgent' : ''}">
      <p class="cdays">${esc(daysLeftLabel(daysLeft))}</p>
      <p class="ocard-org">${esc(o.organization)}</p>
      <h3 class="ccard-title">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(o.title)}</a>` : esc(o.title)}</h3>
      <p class="cdate">Deadline ${esc(formatDate(new Date(deadline).toISOString().slice(0, 10)))}</p>
      <span class="badge ${el.tone}">${esc(el.label)}</span>
      <div class="ccard-actions">
        <button type="button" class="btn small cal-btn" data-ics="${esc(o.id)}"><span class="cal-label">Add to calendar</span><span class="visually-hidden"> for ${esc(o.title)}</span></button>
        <button type="button" class="btn small save-btn" data-save="${esc(o.id)}" aria-pressed="${isSaved(store.get(), o.id)}"><span class="save-on">Saved</span><span class="save-off">Save</span><span class="visually-hidden"> ${esc(o.title)}</span></button>
      </div>
    </li>`;
  }
  list.innerHTML = soon.slice(0, SHOW).map(card).join('');
  note.textContent = soon.length > SHOW ? `Showing the ${SHOW} soonest of ${soon.length} deadlines in the next 30 days.` : `${soon.length} confirmed ${soon.length === 1 ? 'deadline' : 'deadlines'} in the next 30 days.`;
  list.addEventListener('click', e => { const b = e.target.closest('[data-save]'); if (b) store.toggle(b.dataset.save); });
  store.subscribe(st => list.querySelectorAll('[data-save]').forEach(b => b.setAttribute('aria-pressed', String(isSaved(st, b.dataset.save)))));
  document.getElementById('call')?.addEventListener('click', () => requestFilter({ type: 'all', sort: 'deadline' }));
}
