// Static site generator: builds every page from src/layout.html, src/partials/ and src/pages/.
// No framework and no dependencies. Output is plain HTML committed to the repo and served by GitHub Pages.
//
//   npm run build        writes the pages
//   npm test             fails if a page is out of date with src/
//
// Template tokens: {{root}} is the relative path back to the site root ("./", "../", "../../"), so the same
// files work under /the-unwritten/ on GitHub Pages and at / on a local server. {{current:key}} marks the
// active navigation link. {{partial:name}} inserts src/partials/name.html. {{count:key}} and {{updated}}
// come from data/opportunities.json ({{count:scholarships}} and {{scholarshipsUpdated}} from data/scholarships.json); {{community}} renders the community links from src/site.json.
// One detail page is built per opportunity (scripts/detail-page.mjs), plus sitemap.xml.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES } from './site-pages.mjs';
import { SITE_URL, LEGACY_HASHES } from '../assets/js/lib/routes.js';
import { isActive, formatDate, esc } from '../assets/js/lib/listings.js';
import { parseDay } from '../assets/js/lib/deadlines.js';
import { detailPath } from '../assets/js/lib/present.js';
import { detailContent, detailMeta } from './detail-page.mjs';
import { scholarshipMeta, scholarshipContent } from './scholarship-page.mjs';
import * as SL from '../assets/js/lib/scholarships.js';
import { icon } from '../assets/js/lib/icons.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(ROOT, p), 'utf8');
const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// "opportunities/index.html" -> depth 1 -> "../"
export function rootFor(out) { const depth = out.split('/').length - 1; return depth ? '../'.repeat(depth) : './'; }
export function urlFor(out) { return SITE_URL + out.replace(/(^|\/)index\.html$/, '$1'); }

const legacyScript = () => `<script>(function(){var m=${JSON.stringify(LEGACY_HASHES)};var h=location.hash.slice(1);if(Object.prototype.hasOwnProperty.call(m,h))location.replace(m[h]);})();</script>\n`;

// Counts shown in the page markup (so they are there without JavaScript).
export function counts(items, employers, scholarships = [], asOf = null) {
  const cur = items.filter(isActive);
  const sc = SL.counts(scholarships, asOf ?? Date.now());
  return {
    current: cur.length, confirmed: cur.filter(o => o.eligibility?.status === 'confirmed').length,
    internship: cur.filter(o => o.type === 'internship').length, research: cur.filter(o => o.type === 'research').length,
    fellowship: cur.filter(o => o.type === 'fellowship').length, employers: employers.length,
    scholarships: sc.total, scholarshipsVerified: sc.verified, scholarshipsOpen: sc.open, scholarshipsFullyFunded: sc.fullyFunded,
  };
}

// Scholarship page sections that are plain links, so they work without JavaScript and are indexed.
function scholarshipDestinations(items) {
  return SL.counts(items, 0).countries.slice(0, 16).map(([c, n]) =>
    `        <li><a href="?dest=${c}#directory"><span class="dest-name">${esc(SL.countryName(c))}</span><code>${c}</code><span class="dots" aria-hidden="true"></span><span class="dest-n">${n}<span class="visually-hidden"> scholarships</span></span></a></li>`).join('\n');
}
function scholarshipLevels(items) {
  return SL.counts(items, 0).levels.map(([k, n]) => `<a href="?level=${k}#directory">${esc(SL.LEVELS[k])}<span>${n}</span></a>`).join('');
}
function scholarshipQuick(n) {
  return [['level=undergraduate', 'Undergraduate'], ['level=masters', 'Master’s'], ['level=phd', 'PhD'], ['level=high-school', 'High school']]
    .map(([q, l]) => `<a href="?${q}#directory">${l}</a>`).join('') + `<a class="ff" href="?funding=fully-funded#directory">Fully funded · ${n.scholarshipsFullyFunded}</a>`;
}
function citizenshipOptions() {
  return SL.CITIZENSHIP.map(([r, list]) => `<optgroup label="${esc(SL.REGIONS[r])}">${list.map(c => `<option value="${c}">${esc(SL.countryName(c))}</option>`).join('')}</optgroup>`).join('');
}

// Telegram actions appear only for official links set in src/site.json (t.me addresses); a missing link shows nothing.
const TELEGRAM = /^https:\/\/t\.me\/[A-Za-z0-9_+]+\/?$/;
function communityLinks(c) {
  const links = [[c.telegramChannel, 'Join the channel', ' primary'], [c.telegramGroup, 'Join the group chat', '']].filter(([url]) => url && TELEGRAM.test(url));
  if (!links.length) return '';
  return `        <div class="community-ctas">\n${links.map(([url, label, cls]) => `          <a class="btn${cls}" href="${esc(url)}" target="_blank" rel="noopener">${icon('telegram')} ${label}<span class="visually-hidden"> (opens Telegram in a new tab)</span></a>`).join('\n')}\n        </div>`;
}

// Review builds swap partials (e.g. home-hero -> home-hero-a) without touching the real pages.
let partialOverrides = {};

function fill(template, vars, page) {
  let html = template.replace(/\{\{partial:([a-z-]+)\}\}/g, (_, name) => read(`src/partials/${partialOverrides[name] || name}.html`).replace(/\n$/, ''));
  html = html.replace(/\{\{icon:([a-zA-Z]+)\}\}/g, (_, name) => icon(name));
  html = html.replace(/\{\{current:([a-z]+)\}\}/g, (_, key) => (key === page ? ' aria-current="page"' : ''));
  return html.replace(/\{\{([a-zA-Z]+)\}\}/g, (m, key) => (key in vars ? vars[key] : m));
}

function siteData() {
  const opps = JSON.parse(read('data/opportunities.json')), emps = JSON.parse(read('data/employers.json'));
  const schol = JSON.parse(read('data/scholarships.json'));
  const site = JSON.parse(read('src/site.json'));
  return { opps, emps, schol, site, n: counts(opps.items, emps.items, schol.items, parseDay(schol.updated)) };
}

function sitemap(outs) {
  const urls = outs.filter(o => o !== '404.html').map(o => `  <url><loc>${urlFor(o)}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function buildSite({ extraPages = [], overrides = {} } = {}) {
  partialOverrides = overrides;
  const layout = read('src/layout.html'), header = read('src/partials/header.html'), footer = read('src/partials/footer.html');
  const { opps, schol, site, n } = siteData();
  const asOf = parseDay(opps.updated);
  const dataVars = html => html
    .replace(/\{\{count:([a-zA-Z]+)\}\}/g, (m, k) => (k in n ? String(n[k]) : m))
    .replace(/\{\{updated\}\}/g, formatDate(opps.updated))
    .replace(/\{\{scholarshipsUpdated\}\}/g, formatDate(schol.updated))
    .replace(/\{\{telegramChannel\}\}/g, esc(site.community.telegramChannel))
    .replace(/\{\{scholarshipDestinations\}\}/g, scholarshipDestinations(schol.items))
    .replace(/\{\{scholarshipLevels\}\}/g, scholarshipLevels(schol.items))
    .replace(/\{\{scholarshipQuick\}\}/g, scholarshipQuick(n))
    .replace(/\{\{citizenshipOptions\}\}/g, citizenshipOptions())
    .replace(/\{\{community\}\}\n?/g, (m) => { const html = communityLinks(site.community); return html ? html + '\n' : ''; })
    .replace(/\{\{members\}\}/g, esc(site.community.members));
  const schAsOf = parseDay(schol.updated);
  const scholarshipPages = schol.items.map(r => ({ out: `${SL.detailPath(r.id)}index.html`, page: 'scholarships', ...scholarshipMeta(r), content: scholarshipContent(r, schol.items, schAsOf) }));
  const detailPages = opps.items.map(o => ({ out: `${detailPath(o.id)}index.html`, page: 'explore', ...detailMeta(o), content: detailContent(o, asOf) }));
  const pages = [...PAGES, ...detailPages, ...scholarshipPages, ...extraPages].map(p => {
    const root = p.absolute ? new URL(SITE_URL).pathname : rootFor(p.out);
    const vars = {
      title: attr(p.title), ogTitle: attr(p.ogTitle || p.title), description: attr(p.description), url: urlFor(p.out), site: SITE_URL,
      page: p.page, bodyClass: p.bodyClass ? ` ${p.bodyClass}` : '', robots: p.noindex ? '<meta name="robots" content="noindex">\n' : '', legacy: p.legacy ? legacyScript() : '',
    };
    if (p.overrides) partialOverrides = p.overrides;
    const content = p.content ?? read(`src/pages/${p.src}.html`);
    const body = { header: fill(header, {}, p.page).trimEnd(), footer: fill(footer, {}, p.page).trimEnd(), content: dataVars(fill(content, {}, p.page)).trimEnd() };
    const html = fill(fill(layout, { ...vars, ...body }, p.page), { root }, p.page);
    partialOverrides = overrides;
    const left = html.match(/\{\{[^}]+\}\}/);
    if (left) throw new Error(`${p.out}: unfilled template token ${left[0]}`);
    return { out: p.out, html };
  });
  partialOverrides = {};
  return [...pages, { out: 'sitemap.xml', html: sitemap(pages.filter(p => !p.out.startsWith('review/')).map(p => p.out)) }];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = buildSite();
  for (const { out, html } of files) {
    mkdirSync(dirname(join(ROOT, out)), { recursive: true });
    writeFileSync(join(ROOT, out), html);
  }
  console.log(`Built ${files.length - 1} pages and sitemap.xml.`);
}
