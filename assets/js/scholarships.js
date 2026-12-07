// Scholarships page: filters on the left, scholarship rows on the right. Filters live in the address
// (scholarships/?level=undergraduate&who=africa) so a filtered view can be shared. Data: data/scholarships.json.
import { esc, safeUrl } from './lib/listings.js';
import { readFilters, writeFilters, SCHOLARSHIP_FILTER_DEFAULTS as DEFAULTS } from './lib/routes.js';
import { LEVELS, KINDS, toView, matches, sortScholarships, deadlineOf, checkLabel, metaOf } from './lib/scholarships.js';
import { monogram } from './lib/present.js';
import { icon } from './lib/icons.js';
import { localToday } from './lib/deadlines.js';

const PAGE = 24;
const TELEGRAM = 'https://t.me/joinunwritten/';

function rowHtml(s, today) {
  const url = safeUrl(s.officialUrl);
  const dl = deadlineOf(s, today), ck = checkLabel(s);
  const mark = monogram(s.provider);
  const posts = (s.telegram || []).map((t, i) => `<a class="srow-post" href="${TELEGRAM}${encodeURIComponent(t.post)}" target="_blank" rel="noopener">${i ? `Post ${i + 1}` : 'Telegram post'}${icon('external', 13)}<span class="visually-hidden"> (opens Telegram in a new tab)</span></a>`).join('');
  const title = url
    ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(s.name)}${icon('external', 14)}<span class="visually-hidden"> (official page, opens a new tab)</span></a>`
    : esc(s.name);
  return `<li class="orow srow">
    <span class="omark" data-len="${mark.length}" aria-hidden="true">${esc(mark)}</span>
    <div class="orow-body">
      <p class="orow-org">${esc(s.provider)}</p>
      <h3 class="orow-title">${title}</h3>
      <p class="orow-meta">${esc(metaOf(s))}</p>
      ${s.openTo?.text ? `<p class="srow-who">${esc(s.openTo.text)}</p>` : ''}
      <p class="orow-status"><span class="elig elig-${ck.tone}">${esc(ck.text)}</span><span class="dl dl-${dl.tone}">${esc(dl.text)}</span>${posts}</p>
    </div>
  </li>`;
}

export function init(records) {
  const items = records.map(toView);
  const $ = id => document.getElementById(id);
  const q = $('sq'), levelRow = $('slevels'), kindRow = $('skinds'), list = $('schlist'), more = $('smore'), count = $('scount'), clearBtn = $('sclearall');
  const selects = { where: $('swhere'), who: $('swho'), cover: $('scover'), check: $('scheck'), sort: $('ssort') };
  const state = { ...readFilters(location.search, DEFAULTS), shown: PAGE };
  if (state.level !== 'all' && !LEVELS[state.level]) state.level = 'all';
  if (state.kind !== 'all' && !KINDS[state.kind]) state.kind = 'all';
  q.value = state.q;
  const today = localToday();
  const save = () => { const { shown, ...rest } = state; history.replaceState(null, '', location.pathname + writeFilters({ ...rest, q: q.value }, DEFAULTS) + location.hash); };

  const chip = (group, key, label, n) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.dataset.k = key;
    b.innerHTML = `${esc(label)}<span class="n">${n}</span>`;
    b.addEventListener('click', () => { state[group] = key; state.shown = PAGE; save(); render(); });
    return b;
  };
  levelRow.appendChild(chip('level', 'all', 'All levels', items.length));
  Object.entries(LEVELS).forEach(([k, label]) => { const n = items.filter(s => (s.levels || []).includes(k)).length; if (n) levelRow.appendChild(chip('level', k, label, n)); });
  kindRow.appendChild(chip('kind', 'all', 'All types', items.length));
  Object.entries(KINDS).forEach(([k, label]) => { const n = items.filter(s => s.kind === k).length; if (n) kindRow.appendChild(chip('kind', k, label, n)); });

  for (const [key, sel] of Object.entries(selects)) {
    sel.value = state[key];
    if (sel.value !== state[key]) state[key] = sel.options[0].value;
    sel.addEventListener('change', () => { state[key] = sel.value; state.shown = PAGE; save(); render(); });
  }

  // Phones and tablets: the sidebar folds behind a Filters button.
  const panel = $('sfilters'), toggle = $('sfilterBtn'), done = $('sfilterDone'), badgeN = $('sfilterCount');
  const setOpen = open => { panel.classList.toggle('collapsed', !open); toggle.setAttribute('aria-expanded', String(open)); };
  toggle.addEventListener('click', () => { const open = toggle.getAttribute('aria-expanded') !== 'true'; setOpen(open); if (open) panel.querySelector('input, button, select')?.focus(); });
  done.addEventListener('click', () => { setOpen(false); toggle.focus(); count.scrollIntoView({ block: 'start', behavior: 'smooth' }); });

  function clearAll() {
    Object.assign(state, DEFAULTS, { shown: PAGE });
    q.value = '';
    for (const [key, sel] of Object.entries(selects)) sel.value = state[key];
    save(); render(); q.focus();
  }
  clearBtn.addEventListener('click', clearAll);

  function render() {
    [...levelRow.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === state.level)));
    [...kindRow.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === state.kind)));
    const f = { ...state, q: q.value };
    const hits = sortScholarships(items.filter(s => matches(s, f)), state.sort, today);
    const active = ['level', 'kind', 'where', 'who', 'cover', 'check'].filter(k => state[k] !== 'all').length + (q.value.trim() ? 1 : 0);
    clearBtn.hidden = !active;
    badgeN.hidden = !active; badgeN.textContent = active;
    toggle.setAttribute('aria-label', active ? `Filters, ${active} active` : 'Filters');
    count.textContent = hits.length ? `Showing ${Math.min(state.shown, hits.length)} of ${hits.length}` : '';
    list.innerHTML = hits.length
      ? hits.slice(0, state.shown).map(s => rowHtml(s, today)).join('')
      : `<li class="o-empty"><p>Nothing matches these filters. Try a broader word or clear the filters.</p><button class="btn" type="button" data-clear>Clear all filters</button></li>`;
    list.querySelector('[data-clear]')?.addEventListener('click', clearAll);
    more.hidden = hits.length <= state.shown;
    more.textContent = `Show ${Math.min(PAGE, hits.length - state.shown)} more`;
  }

  q.addEventListener('input', () => { state.shown = PAGE; save(); render(); });
  more.addEventListener('click', () => { state.shown += PAGE; render(); });
  render();
}
