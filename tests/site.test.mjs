// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite, rootFor, urlFor } from '../scripts/build-site.mjs';
import { PAGES } from '../scripts/site-pages.mjs';
import { LEGACY_HASHES, legacyTarget, readFilters, writeFilters, FILTER_DEFAULTS, SITE_URL } from '../assets/js/lib/routes.js';
import { fundingLabel } from '../assets/js/lib/listings.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const built = buildSite();
const fileFor = out => join(ROOT, out);

test('every generated page is up to date with src/ (run npm run build)', () => {
  for (const { out, html } of built) {
    assert.ok(existsSync(fileFor(out)), `${out} is missing`);
    assert.equal(readFileSync(fileFor(out), 'utf8'), html, `${out} is out of date`);
  }
});

test('root paths and canonical URLs', () => {
  assert.equal(rootFor('index.html'), './');
  assert.equal(rootFor('tools/cpt/index.html'), '../../');
  assert.equal(urlFor('index.html'), SITE_URL);
  assert.equal(urlFor('tools/opt/index.html'), `${SITE_URL}tools/opt/`);
  assert.ok(SITE_URL.endsWith('/the-unwritten/'));
});

const ids = html => [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
// Resolve a page-relative href the way a browser would, against the page's address under the site root.
function resolve(out, href) {
  const base = '/' + out.replace(/index\.html$/, '');
  const u = new URL(href, `https://example.test${base}`);
  let path = u.pathname.replace(/^\//, '');
  if (path === '' || path.endsWith('/')) path += 'index.html';
  return { path, hash: decodeURIComponent(u.hash.slice(1)) };
}

test('every page has one h1, a title, a description and the shared header and footer', () => {
  for (const { out, html } of built) {
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `${out}: h1 count`);
    assert.match(html, /<title>[^<]+<\/title>/);
    assert.match(html, /<meta name="description" content="[^"]+">/);
    assert.match(html, /<header class="top">/); assert.match(html, /<footer>/);
    const dup = ids(html).filter((id, i, a) => a.indexOf(id) !== i);
    assert.deepEqual(dup, [], `${out}: duplicate ids`);
    assert.doesNotMatch(html, /data-otype|on-demand/, `${out}: leftover single-page markup`);
  }
});

test('internal links and assets resolve to real files and anchors', () => {
  const pages = new Map(built.map(b => [b.out, b.html]));
  for (const { out, html } of built) {
    if (out === '404.html') continue; // uses absolute /the-unwritten/ paths, checked below
    for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|data:)/.test(href)) continue;
      const { path, hash } = resolve(out, href);
      const target = pages.get(path);
      assert.ok(target || existsSync(fileFor(path)), `${out}: ${href} -> ${path} does not exist`);
      if (hash) assert.ok(ids(target || readFileSync(fileFor(path), 'utf8')).includes(hash), `${out}: ${href} -> #${hash} not found in ${path}`);
    }
  }
});

test('the 404 page links with absolute paths under /the-unwritten/', () => {
  const html = built.find(b => b.out === '404.html').html;
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|#)/.test(href)) continue;
    assert.ok(href.startsWith('/the-unwritten/'), href);
    const { path } = resolve('index.html', href.replace('/the-unwritten/', ''));
    assert.ok(existsSync(fileFor(path)), href);
  }
});

test('the navigation marks the current page', () => {
  const explore = built.find(b => b.out === 'opportunities/index.html').html;
  assert.match(explore, /href="\.\.\/opportunities\/" aria-current="page">Explore</);
  assert.doesNotMatch(explore, /href="\.\.\/employers\/" aria-current/);
});

test('old single-page anchors redirect to real pages and anchors', () => {
  const home = built.find(b => b.out === 'index.html').html;
  assert.match(home, /location\.replace/);
  for (const [hash, target] of Object.entries(LEGACY_HASHES)) {
    assert.equal(legacyTarget(`#${hash}`), target);
    const { path, hash: anchor } = resolve('index.html', target);
    const page = built.find(b => b.out === path);
    assert.ok(page, `#${hash} -> ${target}: no such page`);
    if (anchor) assert.ok(ids(page.html).includes(anchor), `#${hash} -> ${target}: anchor missing`);
  }
  assert.equal(legacyTarget('#closing'), null); // still on the home page
  assert.equal(legacyTarget('#toString'), null);
});

test('explorer filters round-trip through the address', () => {
  assert.deepEqual(readFilters(''), FILTER_DEFAULTS);
  assert.equal(writeFilters(FILTER_DEFAULTS), '');
  const f = { ...FILTER_DEFAULTS, type: 'research', elig: 'confirmed', q: '  marine biology ' };
  const s = writeFilters(f);
  assert.equal(s, '?q=marine+biology&type=research&elig=confirmed');
  assert.deepEqual(readFilters(s), { ...f, q: 'marine biology' });
  assert.equal(readFilters('?q=' + 'x'.repeat(500)).q.length, 200);
});

test('funding is shown only when verified', () => {
  assert.equal(fundingLabel({ compensation: 'a stipend of $6,500' }), 'Funding not verified');
  assert.equal(fundingLabel({ funding: { verified: false, text: '$5,000' } }), 'Funding not verified');
  assert.equal(fundingLabel({ funding: { verified: true, text: '$5,000 stipend' } }), '$5,000 stipend');
  assert.equal(fundingLabel(null), 'Funding not verified');
});

test('PAGES covers every template in src/pages', () => {
  for (const p of PAGES) assert.ok(existsSync(join(ROOT, 'src/pages', `${p.src}.html`)), p.src);
});

test('stylesheets have balanced braces (an unclosed rule silently unstyles the rest of the page)', () => {
  for (const f of ['base', 'components', 'pages']) {
    const css = readFileSync(join(ROOT, 'assets/css', `${f}.css`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    let depth = 0;
    for (const ch of css) { if (ch === '{') depth++; else if (ch === '}') { depth--; assert.ok(depth >= 0, `${f}.css: extra }`); } }
    assert.equal(depth, 0, `${f}.css: unclosed {`);
  }
});
