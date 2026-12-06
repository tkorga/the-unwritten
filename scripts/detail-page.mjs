// The detail page for one opportunity: everything we know about it, where each fact comes from,
// and one primary action (apply on the official site). Built at build time from data/opportunities.json.
import { TYPE_LABELS, TYPE_SINGULAR, LEVEL_LABELS, esc, safeUrl, formatDate, fundingLabel } from '../assets/js/lib/listings.js';
import { metaLine, deadlineSummary, eligibilityOf, statusOf, monogram, logoFile } from '../assets/js/lib/present.js';
import { confirmedDeadline } from '../assets/js/lib/deadlines.js';
import { icon } from '../assets/js/lib/icons.js';

const LINK_RESULT = { ok: 'the link works', redirected: 'the link works (it redirects)', blocked: 'the site blocks automatic checks, so check it in your browser', broken: 'the link was broken', error: 'the site returned an error', 'redirected-to-login': 'the link leads to a login page' };
const ext = (url, text) => `<a class="ext" href="${esc(url)}" target="_blank" rel="noopener">${text} ${icon('external', 14)}<span class="visually-hidden"> (opens a new tab)</span></a>`;
const BOOKMARK = icon('bookmark');

export function detailMeta(o) {
  const el = eligibilityOf(o);
  return {
    title: `${o.title} · ${o.organization} · The Unwritten Careers`,
    description: `${TYPE_SINGULAR[o.type] || 'Opportunity'} at ${o.organization}${o.location ? ` (${o.location})` : ''}. International eligibility: ${el.label.toLowerCase()}. Sources, dates and the official application link.`,
  };
}

// asOf: the data file's "updated" date, so the page text is the same on every build. The browser refreshes it.
export function detailContent(o, asOf) {
  const el = eligibilityOf(o), st = statusOf(o), dl = deadlineSummary(o, asOf);
  const apply = safeUrl(o.applicationUrl);
  const cd = confirmedDeadline(o);
  const facts = [
    ['Type', TYPE_SINGULAR[o.type]],
    ['Organization', o.organization],
    ['Location', o.location],
    ['Level', (o.degreeLevel || []).map(l => LEVEL_LABELS[l]).filter(Boolean).join(', ')],
    ['Duration', o.duration],
    ['Deadline', cd !== null ? formatDate(o.deadline.date) : o.deadline?.lastListed ? `${o.deadline.lastListed} (past cycle)` : 'Not confirmed'],
    ['Funding', fundingLabel(o)],
    ['Last verified', o.lastVerified ? formatDate(o.lastVerified) : 'Not yet verified'],
    ['Added', o.addedOn ? formatDate(o.addedOn) : ''],
  ].filter(([, v]) => v);
  const evidence = o.eligibility?.evidence;
  const elSrc = safeUrl(o.eligibility?.sourceUrl);
  const sourcePage = safeUrl(o.source?.pages?.[0] || o.source?.url);
  const link = o.linkCheck?.checked ? `The official link was checked on ${formatDate(o.linkCheck.checked)}: ${LINK_RESULT[o.linkCheck.result] || o.linkCheck.result}.` : '';
  const data = JSON.stringify({ id: o.id, title: o.title, organization: o.organization, status: o.status, deadline: o.deadline, applicationUrl: o.applicationUrl }).replace(/</g, '\\u003c');

  return `  <article class="opp-detail" id="detail-page">
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="{{root}}opportunities/">Explore</a><span aria-hidden="true">/</span><a href="{{root}}opportunities/?type=${esc(o.type)}">${esc(TYPE_LABELS[o.type] || 'Opportunities')}</a></nav>
${o.status === 'archived' ? `      <p class="notice">This listing is archived. It is kept for reference and is no longer a current opportunity.</p>\n` : ''}      <header class="detail-head">
        ${logoFile(o) ? `<img class="omark omark-lg omark-img" src="{{root}}assets/logos/${esc(logoFile(o))}" alt="" width="56" height="56">` : `<span class="omark omark-lg" data-len="${monogram(o.organization).length}" aria-hidden="true">${esc(monogram(o.organization))}</span>`}
        <div class="detail-title">
          <p class="detail-org">${esc(o.organization)}</p>
          <h1>${esc(o.title)}</h1>
          <p class="detail-meta">${esc(metaLine(o))}</p>
          <p class="orow-status"><span class="elig elig-${el.tone}">${esc(el.label)}</span><span class="dl dl-${dl.tone}" data-deadline-summary>${esc(dl.text)}</span></p>
        </div>
      </header>
      <div class="detail-actions">
        ${apply ? `<a class="btn primary" href="${esc(apply)}" target="_blank" rel="noopener">${o.status === 'archived' ? 'Visit the official page' : 'Apply on the official site'} ${icon('external')}<span class="visually-hidden"> (opens a new tab)</span></a>` : ''}
        <button type="button" class="btn save-toggle" data-save="${esc(o.id)}" aria-pressed="false">${BOOKMARK}<span class="save-text">Save</span><span class="visually-hidden"> ${esc(o.title)}</span></button>
        ${cd !== null && o.status !== 'archived' ? `<button type="button" class="btn" data-ics="${esc(o.id)}"><span class="cal-label">Add deadline to calendar</span></button>` : ''}
      </div>
      <div class="detail-grid">
        <div class="detail-main">
          <section aria-labelledby="h-elig">
            <h2 id="h-elig">International eligibility</h2>
            <p><span class="elig elig-${el.tone}">${esc(el.label)}</span></p>
            <p>${esc(el.help)}</p>
            ${evidence ? `<blockquote class="evidence"><p>${esc(evidence)}</p></blockquote>` : ''}
            <p class="src">${elSrc ? `Source: ${ext(elSrc, 'official page')}` : 'No official source yet'}${o.eligibility?.checked ? ` · Checked ${esc(formatDate(o.eligibility.checked))}` : ''}</p>
            <p class="aside-note">A program that accepts international students does not mean every student qualifies for CPT or OPT. Check your own work authorization with your DSO.</p>
          </section>
          <section aria-labelledby="h-status">
            <h2 id="h-status">Deadline and status</h2>
            <p>${esc(o.statusNote || `${st.label}.`)}</p>
            ${o.deadline?.note ? `<p>${esc(o.deadline.note)}</p>` : ''}
          </section>
${o.majors?.length ? `          <section aria-labelledby="h-fields">
            <h2 id="h-fields">Fields</h2>
            <ul class="tags">${o.majors.map(m => `<li>${esc(m)}</li>`).join('')}</ul>
          </section>\n` : ''}          <section aria-labelledby="h-funding">
            <h2 id="h-funding">Funding</h2>
            <p>${esc(fundingLabel(o))}.${o.funding?.verified ? (safeUrl(o.funding.sourceUrl) ? ` Source: ${ext(o.funding.sourceUrl, 'official page')}${o.funding.checked ? ` · Checked ${esc(formatDate(o.funding.checked))}` : ''}` : '') : ' We show funding only after checking it on the official program page.'}</p>
          </section>
          <section aria-labelledby="h-source">
            <h2 id="h-source">Where this listing comes from</h2>
            <p>${sourcePage ? `First collected by ${ext(sourcePage, esc(o.source?.name || 'the original source'))}` : `First collected by ${esc(o.source?.name || 'an unknown source')}`}${o.source?.collected ? ` on ${esc(formatDate(o.source.collected))}` : ''}.${link ? ` ${esc(link)}` : ''}</p>
            <p>Something wrong or out of date? <a href="{{root}}about/#contribute">Tell us</a>.</p>
          </section>
        </div>
        <aside class="detail-facts" aria-label="Key facts">
          <dl>${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        </aside>
      </div>
      <p class="detail-legal"><b>Not legal advice.</b> Confirm eligibility, dates and your work authorization on the official page and with your DSO.</p>
    </div>
  </article>
  <script type="application/json" id="listing-data">${data}</script>`;
}
