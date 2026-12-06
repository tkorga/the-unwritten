// Static site generator: builds every page from src/layout.html, src/partials/ and src/pages/.
// No framework and no dependencies. Output is plain HTML committed to the repo and served by GitHub Pages.
//
//   npm run build        writes the pages
//   npm test             fails if a page is out of date with src/
//
// Template tokens: {{root}} is the relative path back to the site root ("./", "../", "../../"), so the same
// files work under /the-unwritten/ on GitHub Pages and at / on a local server. {{current:key}} marks the
// active navigation link. {{partial:name}} inserts src/partials/name.html.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES } from './site-pages.mjs';
import { SITE_URL, LEGACY_HASHES } from '../assets/js/lib/routes.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(ROOT, p), 'utf8');
const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// "opportunities/index.html" -> depth 1 -> "../"
export function rootFor(out) { const depth = out.split('/').length - 1; return depth ? '../'.repeat(depth) : './'; }
export function urlFor(out) { return SITE_URL + out.replace(/(^|\/)index\.html$/, '$1'); }

const legacyScript = () => `<script>(function(){var m=${JSON.stringify(LEGACY_HASHES)};var h=location.hash.slice(1);if(Object.prototype.hasOwnProperty.call(m,h))location.replace(m[h]);})();</script>\n`;

function fill(template, vars, page) {
  let html = template.replace(/\{\{partial:([a-z-]+)\}\}/g, (_, name) => read(`src/partials/${name}.html`).replace(/\n$/, ''));
  html = html.replace(/\{\{current:([a-z]+)\}\}/g, (_, key) => (key === page ? ' aria-current="page"' : ''));
  return html.replace(/\{\{([a-zA-Z]+)\}\}/g, (m, key) => (key in vars ? vars[key] : m));
}

export function buildSite() {
  const layout = read('src/layout.html'), header = read('src/partials/header.html'), footer = read('src/partials/footer.html');
  return PAGES.map(p => {
    const root = p.absolute ? new URL(SITE_URL).pathname : rootFor(p.out);
    const vars = {
      title: attr(p.title), ogTitle: attr(p.ogTitle || p.title), description: attr(p.description), url: urlFor(p.out), site: SITE_URL,
      page: p.page, robots: p.noindex ? '<meta name="robots" content="noindex">\n' : '', legacy: p.legacy ? legacyScript() : '',
    };
    const body = { header: fill(header, {}, p.page).trimEnd(), footer: fill(footer, {}, p.page).trimEnd(), content: fill(read(`src/pages/${p.src}.html`), {}, p.page).trimEnd() };
    const html = fill(fill(layout, { ...vars, ...body }, p.page), { root }, p.page);
    const left = html.match(/\{\{[^}]+\}\}/);
    if (left) throw new Error(`${p.out}: unfilled template token ${left[0]}`);
    return { out: p.out, html };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const { out, html } of buildSite()) {
    mkdirSync(dirname(join(ROOT, out)), { recursive: true });
    writeFileSync(join(ROOT, out), html);
  }
  console.log(`Built ${PAGES.length} pages.`);
}
