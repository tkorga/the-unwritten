// Searchable list of opportunities loaded from data/opportunities.json.
export function init(OPPS) {

      const labels = { all: 'All', stem: 'STEM research', cs: 'Computer science', health: 'Pre-health', business: 'Business & non-STEM', grad: 'Graduate', fulltime: 'Full-time sponsors' };
  const short = { stem: 'STEM', cs: 'CS', health: 'Health', business: 'Business', grad: 'Graduate', fulltime: 'Full-time' };
  const q = document.getElementById('oq'), chips = document.getElementById('ochips'), list = document.getElementById('olist'), more = document.getElementById('omore'), count = document.getElementById('ocount');
  const esc = v => String(v).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const safeUrl = u => /^https?:\/\//i.test(u) ? u : '';
  let cat = 'all', shown = 30;
  try { const v = localStorage.getItem('ue-ocat'); if (v && labels[v]) cat = v; } catch (e) {}
  Object.entries(labels).forEach(([k, label]) => {
    const n = k === 'all' ? OPPS.length : OPPS.filter(o => o.categories.includes(k)).length;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.k = k; b.textContent = `${label} (${n})`;
    b.addEventListener('click', () => { cat = k; shown = 30; try { localStorage.setItem('ue-ocat', k); } catch (e) {} render(); });
    chips.appendChild(b);
  });
  function render() {
    [...chips.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === cat)));
    const term = q.value.trim().toLowerCase();
    const hits = OPPS.filter(o => (cat === 'all' || o.categories.includes(cat)) && (!term || [o.title, o.organization, o.location, o.fields, o.industry].join(' ').toLowerCase().includes(term)));
    count.textContent = hits.length ? `Showing ${Math.min(shown, hits.length)} of ${hits.length}` : '';
    list.innerHTML = hits.length ? hits.slice(0, shown).map(o => {
      const url = safeUrl(o.url);
      const meta = o.industry ? esc(o.industry) : [o.organization, o.location, o.duration].filter(Boolean).map(esc).join(' · ');
      return `<li class="orow"><div>${url ? `<a class="oname" href="${esc(url)}" target="_blank" rel="noopener">${esc(o.title)} ↗</a>` : `<span class="oname">${esc(o.title)}</span>`}${meta ? `<p class="ometa">${meta}</p>` : ''}${o.fields ? `<p class="okw">${esc(o.fields)}</p>` : ''}</div><div class="oside"><div class="otags">${o.categories.map(c => `<span class="otag ${c}">${short[c]}</span>`).join('')}</div>${o.lastListedDeadline ? `<span class="odl">Last listed deadline: ${esc(o.lastListedDeadline)}</span>` : ''}</div></li>`;
    }).join('') : `<li class="orow"><p class="ometa">Nothing matches “${esc(q.value)}”. Try a broader word, such as “biology” or “software”.</p></li>`;
    more.hidden = hits.length <= shown;
    more.textContent = `Show ${Math.min(30, hits.length - shown)} more`;
  }
  q.addEventListener('input', () => { shown = 30; render(); });
  more.addEventListener('click', () => { shown += 30; render(); });
  render();
}
