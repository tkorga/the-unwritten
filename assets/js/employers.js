// Employer directory: company career pages with their H-1B history source.
// Data: data/employers.json (schema v1). These are not job openings.
import { esc, safeUrl, formatDate } from './lib/listings.js';

const PAGE = 24;

export function init(items) {
  const EMP = [...items].sort((a, b) => a.name.localeCompare(b.name));
  const $ = id => document.getElementById(id);
  const q = $('eq'), sel = $('eindustry'), list = $('elist'), more = $('emore'), count = $('ecount');
  let shown = PAGE;

  const industries = [...new Set(EMP.map(e => e.industry).filter(Boolean))].sort();
  sel.innerHTML = `<option value="all">All industries</option>` + industries.map(i => `<option value="${esc(i)}">${esc(i)} (${EMP.filter(e => e.industry === i).length})</option>`).join('');

  function card(e) {
    const url = safeUrl(e.careersUrl);
    const sp = e.sponsorship;
    const spText = sp ? `${sp.summary}${sp.year ? ` (${sp.year})` : ''}` : '';
    return `<li class="ocard">
      <div class="ocard-main">
        <p class="ocard-org">${esc(e.industry || 'Employer')}</p>
        <h3 class="ocard-title">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(e.name)}</a>` : esc(e.name)}</h3>
        ${e.careerFields?.length ? `<p class="ocard-meta">${esc(e.careerFields.join(', '))}</p>` : ''}
        <div class="ocard-badges">${spText ? `<span class="badge prev" title="${esc(sp.note || '')}">${esc(spText)}</span>` : ''}<span class="badge muted">Careers page, not a job opening</span></div>
        <p class="ocard-foot"><span class="kv"><b>Source</b> ${esc(sp?.source || '')}${sp?.via ? `, via ${esc(sp.via)}` : ''}</span>${e.linkCheck?.checked ? `<span class="kv">Link checked ${esc(formatDate(e.linkCheck.checked))}</span>` : ''}</p>
      </div>
      <div class="ocard-actions">${url ? `<a class="btn small" href="${esc(url)}" target="_blank" rel="noopener">Careers page <span aria-hidden="true">↗</span><span class="visually-hidden">(opens a new tab)</span></a>` : ''}</div>
    </li>`;
  }

  function render() {
    const term = q.value.trim().toLowerCase(), ind = sel.value;
    const hits = EMP.filter(e => (ind === 'all' || e.industry === ind) && (!term || [e.name, e.industry, ...(e.careerFields || [])].join(' ').toLowerCase().includes(term)));
    count.textContent = hits.length ? `Showing ${Math.min(shown, hits.length)} of ${hits.length} employers` : '';
    list.innerHTML = hits.length ? hits.slice(0, shown).map(card).join('') : `<li class="o-empty">No employer matches these filters. Try a field such as “finance” or “engineering”.</li>`;
    more.hidden = hits.length <= shown;
    more.textContent = `Show ${Math.min(PAGE, hits.length - shown)} more`;
  }
  q.addEventListener('input', () => { shown = PAGE; render(); });
  sel.addEventListener('change', () => { shown = PAGE; render(); });
  more.addEventListener('click', () => { shown += PAGE; render(); });
  render();
}
