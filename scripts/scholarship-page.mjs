// The detail page for one scholarship: what it covers, who can apply, how and when, and for every fact
// where it was checked. Built at build time from data/scholarships.json (schema 2).
import { esc, safeUrl } from '../assets/js/lib/listings.js';
import { icon } from '../assets/js/lib/icons.js';
import { monogram } from '../assets/js/lib/present.js';
import { LEVELS, CATEGORIES, COVERS, FIELDS, FUNDING, REGIONS, statusInfo, verificationOf, fundingLabel, fundingVerified, destinationOf, levelsOf,
  countryName, currentDeadline, shortDate, fieldStatus, isFullyFunded, detailPath } from '../assets/js/lib/scholarships.js';
import { SITE_URL } from '../assets/js/lib/routes.js';

const SOURCE_NAMES = { 'eacea-erasmus-mundus': 'Erasmus Mundus catalogue (EACEA)', scholars4dev: 'Scholars4Dev', 'opportunity-desk': 'Opportunity Desk', telegram: 'The Unwritten Telegram channel' };
const FIELD_STATUS = { verified: 'Verified', 'previously-verified': 'Previously verified', pending: 'Not yet verified', conflict: 'Conflicting information' };
const ext = (url, text) => `<a class="ext" href="${esc(url)}" target="_blank" rel="noopener">${text} ${icon('external', 14)}<span class="visually-hidden"> (opens a new tab)</span></a>`;
const yesNo = v => (v === true ? 'Covered' : v === false ? 'Not covered' : 'Not stated');

export function scholarshipMeta(r) {
  return {
    title: `${r.title} · ${r.organization} · The Unwritten`,
    description: `${CATEGORIES[r.category] || 'Scholarship'} for ${levelsOf(r) || 'students'} in ${destinationOf(r)}. ${fundingLabel(r)}. Eligibility, deadline and funding with the official source and verification date.`,
  };
}

function related(r, all, asOf) {
  const score = x => (x.destination.countries.some(c => r.destination.countries.includes(c)) ? 2 : 0) + (x.eligibility.levels.some(l => r.eligibility.levels.includes(l)) ? 1 : 0);
  return all.filter(x => x.id !== r.id && verificationOf(x).key !== 'pending' && score(x) > 0 && !['closed', 'archived'].includes(statusInfo(x, asOf).key))
    .sort((a, b) => score(b) - score(a) || a.title.localeCompare(b.title)).slice(0, 4);
}

// asOf: the data file's "updated" date, so the page is the same on every build. The browser refreshes the status line.
export function scholarshipContent(r, all, asOf) {
  const st = statusInfo(r, asOf), ver = verificationOf(r);
  const official = safeUrl(r.links.official), apply = safeUrl(r.links.apply) || official;
  const dl = currentDeadline(r);
  const fOk = fundingVerified(r);
  const el = r.eligibility, nat = el.nationalities || {};
  const fs = f => fieldStatus(r, f);
  const evidence = f => {
    const e = r.verification.fields[f]?.evidence;
    return e?.url ? `${e.quote ? `<blockquote class="evidence"><p>${esc(e.quote)}</p></blockquote>` : ''}<p class="src">Source: ${ext(safeUrl(e.url), 'official page')}${r.verification.fields[f].checked ? ` · checked ${esc(shortDate(r.verification.fields[f].checked))}` : ''}</p>` : '';
  };
  const natLine = [
    nat.include?.length ? `Open to citizens of ${nat.include.map(countryName).join(', ')}.` : '',
    nat.regions?.filter(x => REGIONS[x]).length ? `Open to applicants from ${nat.regions.filter(x => REGIONS[x]).map(x => REGIONS[x]).join(', ')}.` : '',
    nat.regions?.includes('developing') ? 'Open to applicants from developing countries.' : '',
    nat.regions?.includes('worldwide') ? 'Open to applicants of any nationality.' : '',
    nat.exclude?.length ? `Not open to citizens of ${nat.exclude.map(countryName).join(', ')}.` : '',
  ].filter(Boolean).join(' ');
  const facts = [
    ['Type', CATEGORIES[r.category]],
    ['Study in', destinationOf(r)],
    ['Level', levelsOf(r)],
    ['Funding', fundingLabel(r)],
    ['Status', st.label],
    ['Deadline', dl ? shortDate(dl) : (st.key === 'recurring' && r.application.deadline && fs('deadline') !== 'pending' ? `Last cycle: ${shortDate(r.application.deadline)}` : 'Not announced')],
    ['Cycle', r.application.cycle],
    ['Duration', r.application.duration],
    ['Last verified', r.verification.lastVerified ? shortDate(r.verification.lastVerified) : 'Not yet verified'],
    ['Added', shortDate(r.created)],
  ].filter(([, v]) => v);
  const rel = related(r, all, asOf);
  const sources = [
    ...(r.sources.telegram || []).map(t => `<li>${ext(`https://t.me/joinunwritten/${t.post}`, 'Post in The Unwritten Telegram channel')} · ${esc(shortDate(t.date))}</li>`),
    ...(r.sources.discovery || []).filter(d => safeUrl(d.url)).map(d => `<li>Found through ${ext(d.url, esc(SOURCE_NAMES[d.source] || d.source))}${d.seen ? ` · ${esc(shortDate(d.seen))}` : ''}</li>`),
    ...(r.sources.discovery || []).filter(d => d.source === 'editorial').map(d => `<li>Added by The Unwritten from the awarding organization’s own page${d.seen ? ` · ${esc(shortDate(d.seen))}` : ''}</li>`),
  ];
  const data = JSON.stringify({ id: r.id, title: r.title, organization: r.organization, application: r.application, links: r.links,
    verification: { fields: { deadline: r.verification.fields.deadline, status: r.verification.fields.status, eligibility: r.verification.fields.eligibility }, lastVerified: r.verification.lastVerified },
    eligibility: { international: el.international } }).replace(/</g, '\\u003c');
  const crumbs = JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Scholarships', item: `${SITE_URL}scholarships/` },
    { '@type': 'ListItem', position: 2, name: r.title, item: `${SITE_URL}${detailPath(r.id)}` }] }).replace(/</g, '\\u003c');

  return `  <article class="opp-detail sch-detail" id="scholarship-page">
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="{{root}}scholarships/" data-back>Scholarships</a><span aria-hidden="true">/</span><a href="{{root}}scholarships/?category=${esc(r.category)}#directory">${esc(CATEGORIES[r.category] || 'Scholarships')}</a></nav>
${st.key === 'archived' ? `      <p class="notice">This listing is archived and kept for reference.${r.application?.deadlineNote ? ' ' + esc(r.application.deadlineNote) : ''}</p>\n` : ''}      <header class="detail-head">
        <span class="omark omark-lg" data-len="${monogram(r.organization).length}" aria-hidden="true">${esc(monogram(r.organization))}</span>
        <div class="detail-title">
          <p class="detail-org">${esc(r.organization)}</p>
          <h1>${esc(r.title)}</h1>
          <p class="detail-meta">${esc(destinationOf(r))} · ${esc(levelsOf(r) || 'Level not stated')} · ${esc(CATEGORIES[r.category] || '')}</p>
          <p class="sch-tags"><span class="stag${isFullyFunded(r) ? ' stag-ff' : fOk ? ' stag-ok' : ''}">${esc(fundingLabel(r))}</span><span class="stag stag-${st.tone}" data-status-label>${esc(st.label)}</span><span class="sch-when" data-status-when>${esc(st.when)}</span></p>
          <p class="sver sver-${ver.tone}">${esc(ver.label)}</p>
        </div>
      </header>
      <div class="detail-actions">
        ${apply ? `<a class="btn primary" href="${esc(apply)}" target="_blank" rel="noopener">${['open', 'opening-soon'].includes(st.key) ? 'Apply on the official site' : 'Visit the official page'} ${icon('external')}<span class="visually-hidden"> (opens a new tab)</span></a>` : ''}
        <button type="button" class="btn save-toggle" data-save="s:${esc(r.id)}" aria-pressed="false">${icon('bookmark')}<span class="save-text">Save</span><span class="visually-hidden"> ${esc(r.title)}</span></button>
        ${dl ? `<button type="button" class="btn" data-sch-ics><span class="cal-label">Add deadline to calendar</span></button>` : ''}
      </div>
      <div class="detail-grid">
        <div class="detail-main">
${r.summary ? `          <p class="sch-summary">${esc(r.summary)}</p>\n` : ''}          <section aria-labelledby="h-funding">
            <h2 id="h-funding">Funding</h2>
${fOk ? `            <p><strong>${esc(r.funding.classes.filter(c => c !== 'unverified').map(c => FUNDING[c]).join(' · '))}</strong>${r.funding.summary ? `. ${esc(r.funding.summary)}` : ''}</p>
            <table class="cover-table"><caption class="visually-hidden">What the scholarship covers</caption><tbody>${Object.entries(COVERS).map(([k, label]) => `<tr><th scope="row">${label}</th><td class="cv-${r.funding.covers[k] === true ? 'yes' : r.funding.covers[k] === false ? 'no' : 'unk'}">${yesNo(r.funding.covers[k])}</td></tr>`).join('')}</tbody></table>
${r.funding.amountText ? `            <p>${esc(r.funding.amountText)}</p>\n` : ''}            ${evidence('funding')}` : `            <p>Funding not verified. We show what a scholarship covers only after reading it on the official page. Check the ${official ? ext(official, 'official page') : 'official page'}.</p>`}
          </section>
          <section aria-labelledby="h-elig">
            <h2 id="h-elig">Who can apply</h2>
            ${fs('eligibility') === 'pending' ? '<p>International eligibility has not been verified yet. Confirm on the official page before you apply.</p>' : `<p>${el.international === true ? 'International students can apply.' : el.international === false ? 'Not open to international students.' : 'International eligibility is not stated.'}${el.summary ? ` ${esc(el.summary)}` : ''}</p>`}
${natLine ? `            <p>${esc(natLine)}${fs('nationalities') !== 'verified' ? ' (not yet verified)' : ''}</p>\n` : ''}${el.exclusions ? `            <p><strong>Important exclusions.</strong> ${esc(el.exclusions)}</p>\n` : ''}${el.academic ? `            <p><strong>Academic requirements.</strong> ${esc(el.academic)}</p>\n` : ''}${el.language ? `            <p><strong>Language.</strong> ${esc(el.language)}</p>\n` : ''}${el.financialNeed ? `            <p><strong>Financial need.</strong> ${esc(el.financialNeed)}</p>\n` : ''}${el.fields?.length ? `            <ul class="tags">${el.fields.map(f => `<li>${esc(f)}</li>`).join('')}</ul>\n` : ''}            ${fs('eligibility') !== 'pending' ? evidence('eligibility') : ''}
          </section>
          <section aria-labelledby="h-apply">
            <h2 id="h-apply">Deadline and how to apply</h2>
            <p><span class="stag stag-${st.tone}">${esc(st.label)}</span> <span data-status-when>${esc(st.when)}</span></p>
${r.application.deadlineNote && fs('deadline') !== 'pending' ? `            <p>${esc(r.application.deadlineNote)}</p>\n` : ''}${r.application.timezone && dl ? `            <p>Time zone: ${esc(r.application.timezone)}.</p>\n` : ''}${r.application.method ? `            <p><strong>How to apply.</strong> ${esc(r.application.method)}</p>\n` : ''}${r.application.requirements?.length ? `            <ul>${r.application.requirements.map(x => `<li>${esc(x)}</li>`).join('')}</ul>\n` : ''}${r.application.fee ? `            <p><strong>Application fee.</strong> ${esc(r.application.fee)}</p>\n` : ''}            ${fs('deadline') === 'verified' ? evidence('deadline') : ''}
            <p class="aside-note">A past deadline is never shown as current. When a cycle closes, the listing says so until the next one is announced.</p>
          </section>
          <section aria-labelledby="h-ver">
            <h2 id="h-ver">What we verified</h2>
            <table class="ver-table"><thead><tr><th scope="col">Fact</th><th scope="col">Status</th><th scope="col">Checked</th></tr></thead><tbody>
${Object.entries(FIELDS).map(([k, label]) => { const f = r.verification.fields[k] || {}; return `              <tr><th scope="row">${label}</th><td class="vs-${f.status || 'pending'}">${FIELD_STATUS[f.status] || FIELD_STATUS.pending}</td><td>${f.checked ? esc(shortDate(f.checked)) : '—'}</td></tr>`; }).join('\n')}
            </tbody></table>
          </section>
          <section aria-labelledby="h-source">
            <h2 id="h-source">Where this listing comes from</h2>
            <ul class="src-list">${sources.join('')}</ul>
            <p>Summaries are written by The Unwritten. Facts marked verified come from the awarding organization’s own page${official ? ` (${ext(official, 'official page')})` : ''}.</p>
            <p>Something wrong or out of date? <a href="{{root}}about/#contribute">Report inaccurate information</a>.</p>
          </section>
${rel.length ? `          <section aria-labelledby="h-related">
            <h2 id="h-related">Related scholarships</h2>
            <ul class="rel-list">${rel.map(x => `<li><a href="{{root}}${detailPath(x.id)}">${esc(x.title)}</a><span>${esc(x.organization)} · ${esc(destinationOf(x))} · ${esc(fundingLabel(x))}</span></li>`).join('')}</ul>
          </section>\n` : ''}        </div>
        <aside class="detail-facts" aria-label="Key facts">
          <dl>${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        </aside>
      </div>
      <p class="detail-legal"><b>Always confirm on the official page.</b> Scholarship rules change every year. The Unwritten is an independent student project and is not affiliated with any awarding organization.</p>
    </div>
  </article>
  <script type="application/json" id="scholarship-data">${data}</script>
  <script type="application/ld+json">${crumbs}</script>`;
}
