// Employer directory: company career pages with official H-1B approval counts
// (USCIS H-1B Employer Data Hub). Data: data/employers.json (schema v1). These are not job openings.
import { esc, safeUrl, formatDate } from './lib/listings.js';
import { latestYear, trendYears, sortEmployers, approvalsLabel } from './lib/h1b.js';
import { icon } from './lib/icons.js';

const TOP = 6; // shown before "See more"
const fmt = n => Number(n).toLocaleString('en-US');

export function init(items) {
  const EMP = [...items];
  const $ = id => document.getElementById(id);
  const q = $('eq'), sel = $('eindustry'), sortSel = $('esort'), uniOnly = $('euni'), list = $('elist'), more = $('emore'), count = $('ecount');
  let expanded = false;

  const industries = [...new Set(EMP.map(e => e.industry).filter(Boolean))].sort();
  sel.innerHTML = `<option value="all">All industries</option>` + industries.map(i => `<option value="${esc(i)}">${esc(i)} (${EMP.filter(e => e.industry === i).length})</option>`).join('');
  const ly = EMP.map(e => e.sponsorship?.latestCompleteYear).find(Boolean);
  if (ly) [...sortSel.options].forEach(o => { o.textContent = o.textContent.replace('{FY}', `FY${ly}`); });

  function trend(e) {
    const ys = trendYears(e.sponsorship);
    if (!ys.length) return '';
    const max = Math.max(1, ...ys.map(y => y.initialApproval + y.continuingApproval));
    const bars = ys.map(y => {
      const total = y.initialApproval + y.continuingApproval;
      const h = Math.max(2, Math.round(total / max * 36));
      return `<span class="tbar${y.partial ? ' partial' : ''}" style="height:${h}px" title="FY${y.fiscalYear}${y.partial ? ' (partial year)' : ''}: ${fmt(y.initialApproval)} new, ${fmt(y.continuingApproval)} continuing"></span>`;
    }).join('');
    const labels = ys.map(y => `<span>’${String(y.fiscalYear).slice(2)}${y.partial ? '*' : ''}</span>`).join('');
    return `<div class="trend" aria-hidden="true"><div class="tbars">${bars}</div><div class="tlabels">${labels}</div></div>`;
  }

  function card(e) {
    const url = safeUrl(e.careersUrl);
    const sp = e.sponsorship || {};
    const y = latestYear(sp);
    const nums = y ? `<p class="h1b-nums"><b>${fmt(y.initialApproval)}</b> new H-1B approvals <span>·</span> <b>${fmt(y.continuingApproval)}</b> continuing <span class="h1b-fy">FY${y.fiscalYear}</span></p>` : `<p class="h1b-nums muted">${esc(sp.note || 'No H-1B counts matched.')}</p>`;
    const rows = (sp.years || []).map(r => `<tr><td>FY${r.fiscalYear}${r.partial ? ' (partial)' : ''}</td><td>${fmt(r.initialApproval)}</td><td>${fmt(r.initialDenial)}</td><td>${fmt(r.continuingApproval)}</td><td>${fmt(r.continuingDenial)}</td></tr>`).join('');
    const details = sp.verified ? `<details class="ocard-more"><summary>Details</summary>
      <div class="ocard-details">
        <div class="h1b-table-wrap"><table class="h1b-table"><thead><tr><th>Year</th><th>New approved</th><th>New denied</th><th>Continuing approved</th><th>Continuing denied</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p><b>Counted as:</b> ${esc((sp.matchedNames || []).join('; '))}</p>
        ${sp.note ? `<p>${esc(sp.note)}</p>` : ''}
        <p>Counts are for the whole company, by the date USCIS made its first decision. They don’t show whether a particular job sponsors. Source: <a href="${esc(sp.sourceUrl)}" target="_blank" rel="noopener">${esc(sp.source)}</a>${sp.checked ? `, processed ${esc(formatDate(sp.checked))}` : ''}.</p>
      </div></details>` : '';
    return `<li class="ocard">
      <div class="ocard-main">
        <p class="ocard-org">${esc(e.industry || 'Employer')}</p>
        <h3 class="ocard-title">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(e.name)}</a>` : esc(e.name)}</h3>
        ${nums}
        ${e.careerFields?.length ? `<p class="ocard-meta">${esc(e.careerFields.join(', '))}</p>` : ''}
        <div class="ocard-badges">${sp.capExempt ? `<span class="badge good" title="Universities can file H-1B petitions at any time of year, outside the lottery.">University: no H-1B lottery</span>` : ''}${y ? `<span class="badge info">${esc(approvalsLabel(y))}</span>` : ''}<span class="badge muted">Careers page, not a job opening</span></div>
      </div>
      <div class="ocard-actions">${trend(e)}${url ? `<a class="btn small" href="${esc(url)}" target="_blank" rel="noopener">Careers page ${icon('external', 14)}<span class="visually-hidden"> (opens a new tab)</span></a>` : ''}${details}</div>
    </li>`;
  }

  function render() {
    const term = q.value.trim().toLowerCase(), ind = sel.value;
    const hits = sortEmployers(EMP.filter(e => (ind === 'all' || e.industry === ind) && (!uniOnly.checked || e.sponsorship?.capExempt) && (!term || [e.name, e.industry, ...(e.careerFields || []), ...(e.sponsorship?.matchedNames || [])].join(' ').toLowerCase().includes(term))), sortSel.value);
    const shown = expanded ? hits.length : TOP;
    count.textContent = hits.length ? `Showing ${Math.min(shown, hits.length)} of ${hits.length} employers` : '';
    list.innerHTML = hits.length ? hits.slice(0, shown).map(card).join('') : `<li class="o-empty">No employer matches these filters. Try a field such as “finance” or “engineering”.</li>`;
    more.hidden = hits.length <= TOP;
    more.setAttribute('aria-expanded', String(expanded));
    more.innerHTML = expanded ? `Show fewer ${icon('chevronUp')}` : `See ${hits.length - TOP} more ${icon('chevronDown')}`;
  }
  [q].forEach(el => el.addEventListener('input', () => { expanded = false; render(); }));
  [sel, sortSel, uniOnly].forEach(el => el.addEventListener('change', () => { expanded = false; render(); }));
  more.addEventListener('click', () => {
    expanded = !expanded; render();
    if (expanded) list.children[TOP]?.querySelector('a, button, summary')?.focus({ preventScroll: true });
    else document.getElementById('employers').scrollIntoView({ block: 'start' });
  });
  render();
}
