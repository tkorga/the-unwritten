// Employer directory: company career pages, kept separate from opportunity listings.
import { isEmployer, esc, safeUrl } from './lib/listings.js';

const PAGE = 24;

export function init(all) {
  const EMP = all.filter(isEmployer).sort((a, b) => a.title.localeCompare(b.title));
  const q = document.getElementById('eq'), list = document.getElementById('elist'), more = document.getElementById('emore'), count = document.getElementById('ecount');
  let shown = PAGE;

  function row(e) {
    const url = safeUrl(e.url);
    const name = url ? `<a class="oname" href="${esc(url)}" target="_blank" rel="noopener">${esc(e.title)} ↗</a>` : `<span class="oname">${esc(e.title)}</span>`;
    return `<li class="orow"><div><span class="otype">Employer</span><div>${name}</div>${e.industry ? `<p class="ometa">${esc(e.industry)}</p>` : ''}${e.fields ? `<p class="okw">${esc(e.fields)}</p>` : ''}</div><div class="oside"><div class="otags"><span class="otag fulltime">Past H-1B sponsor</span></div><span class="odl">Source: USCIS data, via F-1 Internships</span></div></li>`;
  }

  function render() {
    const term = q.value.trim().toLowerCase();
    const hits = EMP.filter(e => !term || [e.title, e.industry, e.fields].join(' ').toLowerCase().includes(term));
    count.textContent = hits.length ? `Showing ${Math.min(shown, hits.length)} of ${hits.length} employers` : '';
    list.innerHTML = hits.length ? hits.slice(0, shown).map(row).join('') : `<li class="o-empty">No employer matches “${esc(q.value.trim())}”. Try a field, such as “finance” or “engineering”.</li>`;
    more.hidden = hits.length <= shown;
    more.textContent = `Show ${Math.min(PAGE, hits.length - shown)} more`;
  }
  q.addEventListener('input', () => { shown = PAGE; render(); });
  more.addEventListener('click', () => { shown += PAGE; render(); });
  render();
}
