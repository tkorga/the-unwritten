// Opportunities list: type filter, field filter, search, "show more".
// Employers are listed separately (employers.js).
import { TYPE_LABELS, listingType, isEmployer, esc, safeUrl } from './lib/listings.js';
import { onFilter } from './filter-bus.js';

const FIELDS = { all: 'All fields', stem: 'STEM research', cs: 'Computer science', health: 'Pre-health', business: 'Business and non-STEM', grad: 'Graduate' };
const FIELD_SHORT = { stem: 'STEM', cs: 'CS', health: 'Health', business: 'Business', grad: 'Graduate' };
const PAGE = 30;

export function init(all) {
  const OPPS = all.filter(o => !isEmployer(o)).map(o => ({ ...o, _type: listingType(o) }));
  const q = document.getElementById('oq'), typeRow = document.getElementById('otypes'), chips = document.getElementById('ochips');
  const list = document.getElementById('olist'), more = document.getElementById('omore'), count = document.getElementById('ocount');
  let type = 'all', field = 'all', shown = PAGE;
  try {
    const t = localStorage.getItem('ue-otype'); if (t && TYPE_LABELS[t]) type = t;
    const f = localStorage.getItem('ue-ofield'); if (f && FIELDS[f]) field = f;
  } catch (e) {}

  const save = () => { try { localStorage.setItem('ue-otype', type); localStorage.setItem('ue-ofield', field); } catch (e) {} };
  const makeChip = (group, key, label, n) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.dataset.k = key;
    b.innerHTML = `${esc(label)}<span class="n">${n}</span>`;
    b.addEventListener('click', () => { if (group === 'type') type = key; else field = key; shown = PAGE; save(); render(); });
    return b;
  };
  Object.entries(TYPE_LABELS).forEach(([k, label]) => typeRow.appendChild(makeChip('type', k, label, k === 'all' ? OPPS.length : OPPS.filter(o => o._type === k).length)));
  Object.entries(FIELDS).forEach(([k, label]) => chips.appendChild(makeChip('field', k, label, k === 'all' ? OPPS.length : OPPS.filter(o => o.categories.includes(k)).length)));

  function row(o) {
    const url = safeUrl(o.url);
    const meta = [o.organization, o.location, o.duration].filter(Boolean).map(esc).join(' · ');
    const title = url ? `<a class="oname" href="${esc(url)}" target="_blank" rel="noopener">${esc(o.title)} ↗</a>` : `<span class="oname">${esc(o.title)}</span>`;
    const tags = o.categories.map(c => `<span class="otag ${c}">${FIELD_SHORT[c] || c}</span>`).join('');
    const deadline = o.lastListedDeadline ? `<span class="odl">Last listed deadline: ${esc(o.lastListedDeadline)}</span>` : '';
    return `<li class="orow"><div><span class="otype">${esc(TYPE_LABELS[o._type] || '')}</span><div>${title}</div>${meta ? `<p class="ometa">${meta}</p>` : ''}${o.fields ? `<p class="okw">${esc(o.fields)}</p>` : ''}</div><div class="oside"><div class="otags">${tags}</div>${deadline}</div></li>`;
  }

  function emptyState(term) {
    if (type === 'fulltime') return `<li class="o-empty">No verified full-time openings are listed yet. Browse <a href="#employers">employers that have sponsored H-1B workers</a> and check their current openings.</li>`;
    const reset = `<button class="btn" type="button" id="oclear">Clear all filters</button>`;
    return `<li class="o-empty"><p>${term ? `Nothing matches “${esc(term)}”` : 'Nothing matches these filters'}. Try a broader word, such as “biology” or “software”.</p><p style="margin-top:12px">${reset}</p></li>`;
  }

  function render() {
    [...typeRow.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === type)));
    [...chips.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === field)));
    const term = q.value.trim().toLowerCase();
    const hits = OPPS.filter(o => (type === 'all' || o._type === type)
      && (field === 'all' || o.categories.includes(field))
      && (!term || [o.title, o.organization, o.location, o.fields].join(' ').toLowerCase().includes(term)));
    count.textContent = hits.length ? `Showing ${Math.min(shown, hits.length)} of ${hits.length}` : '';
    list.innerHTML = hits.length ? hits.slice(0, shown).map(row).join('') : emptyState(q.value.trim());
    const clear = document.getElementById('oclear');
    if (clear) clear.addEventListener('click', () => { type = 'all'; field = 'all'; q.value = ''; shown = PAGE; save(); render(); q.focus(); });
    more.hidden = hits.length <= shown;
    more.textContent = `Show ${Math.min(PAGE, hits.length - shown)} more`;
  }

  q.addEventListener('input', () => { shown = PAGE; render(); });
  more.addEventListener('click', () => { shown += PAGE; render(); });
  onFilter(f => {
    if (f.type && (TYPE_LABELS[f.type])) { type = f.type; field = 'all'; }
    if (typeof f.q === 'string') q.value = f.q;
    shown = PAGE; save(); render();
  });
  render();
}
