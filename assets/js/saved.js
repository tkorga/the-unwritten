// "Saved and applications" section: saved opportunities with a lightweight tracker
// (status, the student's own deadline, notes). State lives in lib/saved.js (this browser only).
import { store, TRACKER_STATUSES, NOTES_MAX, joinSaved, sortRows, countByStatus } from './lib/saved.js';
import { ELIGIBILITY, STATUS, esc, safeUrl, formatDate } from './lib/listings.js';
import { confirmedDeadline, localToday, daysLeft, daysLeftLabel } from './lib/deadlines.js';

const ROOT = new URL('../../', import.meta.url);

export function init(listings) {
  const $ = id => document.getElementById(id);
  const list = $('slist'), chips = $('sfilter'), sortSel = $('ssort'), count = $('scount'), empty = $('sempty'), warn = $('sstorage');
  const headerCount = [...document.querySelectorAll('[data-saved-count]')];
  let filter = 'all';

  if (!store.available()) warn.hidden = false;

  function renderChips(state) {
    const c = countByStatus(state), total = Object.keys(state.items).length;
    chips.innerHTML = [['all', 'All', total], ...Object.entries(TRACKER_STATUSES).map(([k, l]) => [k, l, c[k]])]
      .map(([k, l, n]) => `<button type="button" class="chip" data-k="${k}" aria-pressed="${k === filter}">${esc(l)}<span class="n">${n}</span></button>`).join('');
  }

  function row({ id, entry, listing }) {
    const statusOpts = Object.entries(TRACKER_STATUSES).map(([k, l]) => `<option value="${k}"${k === entry.status ? ' selected' : ''}>${esc(l)}</option>`).join('');
    const head = listing
      ? `<p class="ocard-org">${esc(listing.organization)}</p>
         <h3 class="ocard-title">${listing.detailPath ? `<a href="${esc(new URL(listing.detailPath, ROOT).href)}">${esc(listing.title)}</a>` : safeUrl(listing.applicationUrl) ? `<a href="${esc(listing.applicationUrl)}" target="_blank" rel="noopener">${esc(listing.title)}</a>` : esc(listing.title)}</h3>
         ${listing.kind === 'scholarship' ? '<p class="ocard-meta">Scholarship</p>' : ''}
         <div class="ocard-badges"><span class="badge ${(ELIGIBILITY[listing.eligibility?.status] || ELIGIBILITY.unverified).tone}">${esc((ELIGIBILITY[listing.eligibility?.status] || ELIGIBILITY.unverified).label)}</span><span class="badge ${(STATUS[listing.status] || STATUS.unverified).tone}">${esc((STATUS[listing.status] || STATUS.unverified).label)}</span></div>
         ${confirmedDeadline(listing) !== null ? `<p class="ocard-foot"><span class="kv"><b>Program deadline</b> ${esc(formatDate(listing.deadline.date))} <i class="${daysLeft(confirmedDeadline(listing), localToday()) < 0 ? 'past' : 'soon'}">(${esc(daysLeftLabel(daysLeft(confirmedDeadline(listing), localToday())).toLowerCase())})</i></span></p>${daysLeft(confirmedDeadline(listing), localToday()) >= 0 ? `<p><button type="button" class="btn small cal-btn" data-ics="${esc(id)}"><span class="cal-label">Add program deadline to calendar</span></button></p>` : ''}` : listing.deadline?.lastListed ? `<p class="ocard-foot"><span class="kv"><b>Last listed deadline</b> ${esc(listing.deadline.lastListed)} <i>(past cycle)</i></span></p>` : ''}`
      : `<h3 class="ocard-title">This listing is no longer on the site</h3><p class="ocard-meta">It may have been merged or removed. Your notes are still here.</p>`;
    return `<li class="ocard track-card" data-id="${esc(id)}">
      <div class="ocard-main">${head}</div>
      <div class="track-fields">
        <label>Status <select data-f="status">${statusOpts}</select></label>
        <label>My deadline <input type="date" data-f="deadline" value="${esc(entry.deadline)}"></label>
        <label class="track-notes">Notes <textarea data-f="notes" rows="2" maxlength="${NOTES_MAX}" placeholder="Contacts, materials, next step">${esc(entry.notes)}</textarea></label>
        <div class="track-actions"><span class="track-meta">Saved ${esc(formatDate(entry.savedAt.slice(0, 10)))}</span><span class="track-btns">${entry.deadline && listing ? `<button type="button" class="btn small cal-btn" data-ics-own="${esc(id)}"><span class="cal-label">Remind me</span><span class="visually-hidden"> about my deadline</span></button>` : ''}<button type="button" class="btn small" data-remove>Remove</button></span></div>
      </div>
    </li>`;
  }

  function render(state = store.get()) {
    const total = Object.keys(state.items).length;
    headerCount.forEach(el => { el.textContent = total; el.hidden = total === 0; });
    renderChips(state);
    const rows = sortRows(joinSaved(state, listings), sortSel.value).filter(r => filter === 'all' || r.entry.status === filter);
    empty.hidden = total > 0;
    chips.hidden = sortSel.parentElement.hidden = total === 0;
    count.textContent = total ? `${rows.length} of ${total} saved` : '';
    // keep focus on the field being edited when the list re-renders
    const active = document.activeElement, activeId = active?.closest?.('.track-card')?.dataset.id, activeF = active?.dataset?.f;
    list.innerHTML = rows.length ? rows.map(row).join('') : (total ? `<li class="o-empty">Nothing saved with this status.</li>` : '');
    if (activeId && activeF) {
      const el = list.querySelector(`.track-card[data-id="${CSS.escape(activeId)}"] [data-f="${activeF}"]`);
      if (el) { el.focus(); if (el.setSelectionRange && typeof el.value === 'string' && el.type !== 'date') el.setSelectionRange(el.value.length, el.value.length); }
    }
  }

  chips.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { filter = b.dataset.k; render(); } });
  sortSel.addEventListener('change', () => render());
  list.addEventListener('change', e => {
    const card = e.target.closest('.track-card'), f = e.target.dataset.f;
    if (card && (f === 'status' || f === 'deadline')) store.update(card.dataset.id, { [f]: e.target.value });
  });
  // notes save as you type, without re-rendering the list on every key
  list.addEventListener('input', e => {
    const card = e.target.closest('.track-card');
    if (card && e.target.dataset.f === 'notes') { unsub(); store.update(card.dataset.id, { notes: e.target.value }); unsub = store.subscribe(onChange); }
  });
  list.addEventListener('click', e => {
    const card = e.target.closest('.track-card');
    if (card && e.target.closest('[data-remove]')) store.remove(card.dataset.id);
  });

  const onChange = state => render(state);
  let unsub = store.subscribe(onChange);
  render();
}
