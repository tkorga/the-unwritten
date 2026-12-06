// Opportunity explorer: type and field filters, more filters, sorting and search over
// opportunity rows (see opp-row.js); each row opens the listing's detail page. Data: data/opportunities.json (schema v1).
import { TYPE_LABELS, FIELD_LABELS, isActive, esc, nextOccurrence, relevance } from './lib/listings.js';
import { readFilters, writeFilters } from './lib/routes.js';
import { store, isSaved } from './lib/saved.js';
import { row } from './opp-row.js';
import { localToday } from './lib/deadlines.js';

const PAGE = 24;
const EMPLOYERS_URL = new URL('../../employers/', import.meta.url).href;
// Default order: confirmed first, restricted last.
const ELIG_RANK = { confirmed: 0, 'previously-eligible': 1, unverified: 2, 'not-eligible': 3 };

export function init(items) {
  const ALL = items;
  const $ = id => document.getElementById(id);
  const q = $('oq'), typeRow = $('otypes'), chips = $('ochips'), list = $('olist'), more = $('omore'), count = $('ocount');
  const selStatus = $('ostatus'), selLevel = $('olevel'), selElig = $('oelig'), selSort = $('osort'), clearBtn = $('oclearall');
  const state = { type: 'all', field: 'all', status: 'current', level: 'all', elig: 'all', sort: 'relevance', shown: PAGE };
  // Filters live in the address (opportunities/?type=research&q=biology), so a filtered view can be shared.
  const fromUrl = readFilters(location.search);
  Object.assign(state, {
    type: TYPE_LABELS[fromUrl.type] ? fromUrl.type : 'all',
    field: fromUrl.field === 'all' || FIELD_LABELS[fromUrl.field] ? fromUrl.field : 'all',
    status: fromUrl.status, level: fromUrl.level, elig: fromUrl.elig, sort: fromUrl.sort,
  });
  q.value = fromUrl.q;
  const save = () => { const { shown, ...rest } = state; history.replaceState(null, '', location.pathname + writeFilters({ ...rest, q: q.value }) + location.hash); };
  const now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

  // chips with counts (current listings only, so the numbers match the default view)
  const current = ALL.filter(isActive);
  const chip = (group, key, label, n) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.dataset.k = key;
    b.innerHTML = `${esc(label)}<span class="n">${n}</span>`;
    b.addEventListener('click', () => { state[group] = key; state.shown = PAGE; save(); render(); });
    return b;
  };
  // Types with no current listings (full-time jobs, for now) are not offered as filters.
  Object.entries(TYPE_LABELS).forEach(([k, label]) => {
    const n = k === 'all' ? current.length : current.filter(o => o.type === k).length;
    if (n || k === 'all' || k === state.type) typeRow.appendChild(chip('type', k, label, n));
  });
  chips.appendChild(chip('field', 'all', 'All fields', current.length));
  Object.entries(FIELD_LABELS).forEach(([k, label]) => chips.appendChild(chip('field', k, label, current.filter(o => o.sourceCategories.includes(k)).length)));
  const archivedN = ALL.length - current.length;
  selStatus.querySelector('option[value="archived"]').textContent = `Archived (${archivedN})`;

  for (const [sel, key] of [[selStatus, 'status'], [selLevel, 'level'], [selElig, 'elig'], [selSort, 'sort']]) {
    sel.value = state[key];
    if (sel.value !== state[key]) state[key] = sel.options[0].value;
    sel.addEventListener('change', () => { state[key] = sel.value; state.shown = PAGE; save(); render(); });
  }
  clearBtn.addEventListener('click', () => clearAll());

  // Phones and tablets: the sidebar folds behind a Filters button.
  const panel = $('ofilters'), toggle = $('ofilterBtn'), done = $('ofilterDone'), badgeN = $('ofilterCount');
  const setOpen = open => { panel.classList.toggle('collapsed', !open); toggle.setAttribute('aria-expanded', String(open)); };
  toggle?.addEventListener('click', () => { const open = toggle.getAttribute('aria-expanded') !== 'true'; setOpen(open); if (open) panel.querySelector('input, button, select')?.focus(); });
  done?.addEventListener('click', () => { setOpen(false); toggle.focus(); $('ocount').scrollIntoView({ block: 'start', behavior: 'smooth' }); });

  function clearAll() {
    Object.assign(state, { type: 'all', field: 'all', status: 'current', level: 'all', elig: 'all', sort: 'relevance', shown: PAGE });
    q.value = ''; selStatus.value = 'current'; selLevel.value = 'all'; selElig.value = 'all'; selSort.value = 'relevance';
    save(); render(); q.focus();
  }

  const card = o => row(o, { today: localToday(), saved: isSaved(store.get(), o.id) });

  function matches(o, term) {
    if (state.status === 'current' && !isActive(o)) return false;
    if (state.status === 'archived' && isActive(o)) return false;
    if (state.status !== 'current' && state.status !== 'archived' && state.status !== 'any' && o.status !== state.status) return false;
    if (state.type !== 'all' && o.type !== state.type) return false;
    if (state.field !== 'all' && !o.sourceCategories.includes(state.field)) return false;
    if (state.level !== 'all' && !(o.degreeLevel || []).includes(state.level)) return false;
    if (state.elig !== 'all' && o.eligibility?.status !== state.elig) return false;
    if (term && relevance(o, term) === 0) return false;
    return true;
  }

  function sorted(hits, term) {
    const byTitle = (a, b) => a.title.localeCompare(b.title);
    if (state.sort === 'deadline') {
      // confirmed dates first (by date), then past-cycle month/day as a rough guide, then none
      const k = o => o.deadline?.confirmed && o.deadline.date ? Date.parse(o.deadline.date + 'T00:00:00Z') : (nextOccurrence(o.deadline?.lastListed, today) ?? Infinity) + 1e13;
      return hits.sort((a, b) => k(a) - k(b) || byTitle(a, b));
    }
    if (state.sort === 'newest') return hits.sort((a, b) => (b.addedOn || '').localeCompare(a.addedOn || '') || byTitle(a, b));
    if (state.sort === 'verified') return hits.sort((a, b) => (b.lastVerified || '').localeCompare(a.lastVerified || '') || byTitle(a, b));
    const rank = x => ELIG_RANK[x.eligibility?.status] ?? 2;
    if (term) return hits.sort((a, b) => relevance(b, term) - relevance(a, term) || rank(a) - rank(b) || byTitle(a, b));
    return hits.sort((a, b) => rank(a) - rank(b) || (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || byTitle(a, b));
  }

  function emptyState(term) {
    if (state.type === 'fulltime' && state.status !== 'archived') return `<li class="o-empty">No verified full-time openings are listed yet. Browse <a href="${EMPLOYERS_URL}">employers that have sponsored H-1B workers</a> and check their current openings.</li>`;
    return `<li class="o-empty"><p>${term ? `Nothing matches “${esc(term)}” with these filters` : 'Nothing matches these filters'}. Try a broader word, such as “biology” or “software”, or clear the filters.</p><p style="margin-top:12px"><button class="btn" type="button" data-clear>Clear all filters</button></p></li>`;
  }

  function render() {
    [...typeRow.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === state.type)));
    [...chips.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === state.field)));
    const term = q.value.trim();
    const hits = sorted(ALL.filter(o => matches(o, term)), term);
    const filtered = state.type !== 'all' || state.field !== 'all' || state.status !== 'current' || state.level !== 'all' || state.elig !== 'all' || term;
    clearBtn.hidden = !filtered;
    const active = [state.type !== 'all', state.field !== 'all', state.status !== 'current', state.level !== 'all', state.elig !== 'all', !!term].filter(Boolean).length;
    if (badgeN) { badgeN.hidden = !active; badgeN.textContent = active; toggle.setAttribute('aria-label', active ? `Filters, ${active} active` : 'Filters'); }
    count.textContent = hits.length ? `Showing ${Math.min(state.shown, hits.length)} of ${hits.length}${state.status === 'archived' ? ' archived' : ''}` : '';
    list.innerHTML = hits.length ? hits.slice(0, state.shown).map(card).join('') : emptyState(term);
    list.querySelector('[data-clear]')?.addEventListener('click', clearAll);
    more.hidden = hits.length <= state.shown;
    more.textContent = `Show ${Math.min(PAGE, hits.length - state.shown)} more`;
  }

  list.addEventListener('click', e => { const b = e.target.closest('[data-save]'); if (b) store.toggle(b.dataset.save); });
  store.subscribe(st => list.querySelectorAll('[data-save]').forEach(b => b.setAttribute('aria-pressed', String(isSaved(st, b.dataset.save)))));
  q.addEventListener('input', () => { state.shown = PAGE; save(); render(); });
  more.addEventListener('click', () => { state.shown += PAGE; render(); });
  render();
}
