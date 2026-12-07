// Scholarships page: closing soon, featured and recently added (computed from today's date), and the
// directory with filters on the left. Filters live in the address (scholarships/?level=masters&citizen=ET)
// so a filtered view can be shared and comes back when you return from a detail page. Data: data/scholarships.json.
import { esc } from './lib/listings.js';
import { readFilters, writeFilters, SCHOLARSHIP_FILTER_DEFAULTS as DEFAULTS } from './lib/routes.js';
import { LEVELS, matches, sortScholarships, statusInfo, verificationOf, fundingLabel, fundingVerified, isFullyFunded, destinationOf, levelsOf,
  eligibleFor, closingSoon, featured, recentlyAdded, counts, countryName, detailPath, SAVED_PREFIX } from './lib/scholarships.js';
import { monogram } from './lib/present.js';
import { icon } from './lib/icons.js';
import { localToday } from './lib/deadlines.js';
import { store, isSaved } from './lib/saved.js';

const PAGE = 20;
const ROOT = new URL('../../', import.meta.url);
const url = r => new URL(detailPath(r.id), ROOT).href;
const BOOKMARK = icon('bookmark', 18);

export function row(r, today, { citizen = '', compact = false } = {}) {
  const s = statusInfo(r, today), v = verificationOf(r), m = monogram(r.organization);
  const saved = isSaved(store.get(), SAVED_PREFIX + r.id);
  const fit = citizen ? eligibleFor(r, citizen) : null;
  const fitTag = citizen ? (fit === true ? `<span class="stag stag-fit">Open to citizens of ${esc(countryName(citizen))}</span>` : `<span class="stag stag-muted">Check eligibility for ${esc(countryName(citizen))}</span>`) : '';
  const elig = r.eligibility?.summary && v.key !== 'pending' ? r.eligibility.summary : '';
  return `<li class="srow2 srow-${s.tone}${compact ? ' is-compact' : ''}">
    <span class="omark" data-len="${m.length}" aria-hidden="true">${esc(m)}</span>
    <div class="srow-body">
      <p class="orow-org">${esc(r.organization)}</p>
      <h3 class="orow-title"><a href="${esc(url(r))}">${esc(r.title)}</a></h3>
      <p class="orow-meta">${esc(destinationOf(r))} · ${esc(levelsOf(r) || 'Level not stated')}</p>
      <p class="sch-tags"><span class="stag${isFullyFunded(r) ? ' stag-ff' : fundingVerified(r) ? ' stag-ok' : ''}">${esc(fundingLabel(r))}</span><span class="stag stag-${s.tone}">${esc(s.label)}</span><span class="sch-when">${esc(s.when)}</span>${fitTag}</p>
      ${!compact && elig ? `<p class="srow-elig">${esc(elig.length > 150 ? elig.slice(0, 147).replace(/\s+\S*$/, '') + '…' : elig)}</p>` : ''}
      <p class="sver sver-${v.tone}">${esc(v.label)}</p>
    </div>
    <button type="button" class="bookmark" data-save="${SAVED_PREFIX}${esc(r.id)}" aria-pressed="${saved}" aria-label="Save ${esc(r.title)}" title="Save">${BOOKMARK}</button>
  </li>`;
}

function panelItem(r, today) {
  const s = statusInfo(r, today);
  return `<li class="closing-item"><a href="${esc(url(r))}">
    <span class="closing-days${s.days <= 7 ? ' is-urgent' : ''}">${s.days === 0 ? 'Today' : s.days === 1 ? 'Tomorrow' : `${s.days} days`}</span>
    <span class="closing-main"><span class="closing-name">${esc(r.title)}</span><span class="closing-org">${esc(r.organization)} · ${esc(fundingLabel(r))}</span></span></a></li>`;
}

export function init(items) {
  const $ = id => document.getElementById(id);
  const today = localToday();
  const c = counts(items, today);

  // Live numbers (the page is built with the numbers as of the data date).
  const stats = document.querySelector('[data-sch-stats]');
  if (stats) stats.innerHTML = `<b>${c.total}</b> scholarships · <b>${c.verified}</b> verified on official sources · <b>${c.open}</b> open now`;

  // Closing soon panel, then featured and recent without repeating what the panel shows.
  const soon = closingSoon(items, today, 4);
  const shown = new Set(soon.map(r => r.id));
  if ($('schClosing')) {
    $('schClosing').innerHTML = soon.map(r => panelItem(r, today)).join('');
    $('schClosingEmpty').hidden = soon.length > 0;
  }
  if ($('schFeatured')) {
    const f = featured(items, today, 6, shown);
    f.forEach(r => shown.add(r.id));
    $('schFeatured').innerHTML = f.length ? f.map(r => row(r, today)).join('') : '<li class="o-empty">No verified scholarships are open right now. Check back soon.</li>';
  }
  if ($('schRecent')) $('schRecent').innerHTML = recentlyAdded(items.filter(r => !shown.has(r.id)), 4).map(r => row(r, today, { compact: true })).join('');

  // Bookmarks anywhere on the page
  document.addEventListener('click', e => { const b = e.target.closest('.srow2 [data-save]'); if (b) store.toggle(b.dataset.save); });
  store.subscribe(st => document.querySelectorAll('.srow2 [data-save]').forEach(b => b.setAttribute('aria-pressed', String(isSaved(st, b.dataset.save)))));

  // ---- Directory ----
  const list = $('schlist');
  if (!list) return;
  const q = $('sq'), heroQ = $('schq'), levelRow = $('slevels'), more = $('smore'), count = $('scount'), clearBtn = $('sclearall');
  const selects = { citizen: $('scitizen'), funding: $('sfunding'), status: $('sstatus'), due: $('sdue'), dest: $('sdest'), region: $('sregion'), category: $('scategory'), check: $('scheck'), sort: $('ssort') };
  selects.dest.insertAdjacentHTML('beforeend', c.countries.map(([code, n]) => `<option value="${code}">${esc(countryName(code))} (${n})</option>`).join(''));
  const state = { ...readFilters(location.search, DEFAULTS), shown: PAGE };
  if (state.level !== 'all' && !LEVELS[state.level]) state.level = 'all';
  q.value = state.q; if (heroQ) heroQ.value = state.q;
  const save = () => { const { shown: _s, ...rest } = state; history.replaceState(null, '', location.pathname + writeFilters({ ...rest, q: q.value }, DEFAULTS) + location.hash); };

  const chip = (key, label, n) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.dataset.k = key;
    b.innerHTML = `${esc(label)}<span class="n">${n}</span>`;
    b.addEventListener('click', () => { state.level = key; state.shown = PAGE; save(); render(); });
    return b;
  };
  levelRow.appendChild(chip('all', 'All levels', items.length));
  c.levels.forEach(([k, n]) => levelRow.appendChild(chip(k, LEVELS[k], n)));

  for (const [key, sel] of Object.entries(selects)) {
    sel.value = state[key];
    if (sel.value !== state[key]) { state[key] = DEFAULTS[key]; sel.value = state[key]; }
    sel.addEventListener('change', () => { state[key] = sel.value; state.shown = PAGE; save(); render(); });
  }

  const panel = $('sfilters'), toggle = $('sfilterBtn'), done = $('sfilterDone'), badgeN = $('sfilterCount');
  const setOpen = open => { panel.classList.toggle('collapsed', !open); toggle.setAttribute('aria-expanded', String(open)); };
  toggle.addEventListener('click', () => { const open = toggle.getAttribute('aria-expanded') !== 'true'; setOpen(open); if (open) panel.querySelector('input, button, select')?.focus(); });
  done.addEventListener('click', () => { setOpen(false); toggle.focus(); count.scrollIntoView({ block: 'start', behavior: 'smooth' }); });

  function clearAll() {
    Object.assign(state, DEFAULTS, { shown: PAGE });
    q.value = ''; if (heroQ) heroQ.value = '';
    for (const [key, sel] of Object.entries(selects)) sel.value = state[key];
    save(); render(); q.focus();
  }
  clearBtn.addEventListener('click', clearAll);

  function render() {
    [...levelRow.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === state.level)));
    const f = { ...state, q: q.value };
    const hits = sortScholarships(items.filter(r => matches(r, f, today)), state.sort, today);
    const active = Object.keys(DEFAULTS).filter(k => k !== 'sort' && k !== 'q' && state[k] !== DEFAULTS[k]).length + (q.value.trim() ? 1 : 0);
    clearBtn.hidden = !active;
    badgeN.hidden = !active; badgeN.textContent = active;
    toggle.setAttribute('aria-label', active ? `Filters, ${active} active` : 'Filters');
    count.textContent = hits.length ? `Showing ${Math.min(state.shown, hits.length)} of ${hits.length} scholarships` : '';
    list.innerHTML = hits.length
      ? hits.slice(0, state.shown).map(r => row(r, today, { citizen: state.citizen })).join('')
      : `<li class="o-empty"><p>No scholarship matches all of these filters${state.citizen ? `, for citizens of ${esc(countryName(state.citizen))}` : ''}. Try removing one, or clear them all.</p><button class="btn" type="button" data-clear>Clear all filters</button></li>`;
    list.querySelector('[data-clear]')?.addEventListener('click', clearAll);
    more.hidden = hits.length <= state.shown;
    more.textContent = `Show ${Math.min(PAGE, hits.length - state.shown)} more`;
  }

  q.addEventListener('input', () => { state.q = q.value; state.shown = PAGE; save(); render(); });
  more.addEventListener('click', () => { state.shown += PAGE; render(); });
  render();
}
