// Builds pages for design review only: the home page with each hero option and the proposed section
// surfaces. Output goes to review/, which is git-ignored, so it is never committed or deployed.
//   npm run build:review   then open http://localhost:8000/review/
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite } from './build-site.mjs';
import { PAGES } from './site-pages.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const home = PAGES.find(p => p.out === 'index.html');
const OPTIONS = [
  ['a', 'Option A: product first', 'Cream page. The headline and search on the left; on the right, a white panel with real opportunities that close soon. Shows what the site does in the first second.'],
  ['b', 'Option B: dark forest', 'A full-width dark green band with cream type. The multilingual welcome carries the emotion; category counts sit under the search. No imagery.'],
  ['c', 'Option C: centered on sage', 'A soft sage band with a centered headline and search, quiet facts, and the word welcome in twelve languages as a typographic line.'],
];
const pages = OPTIONS.map(([k, title]) => ({
  ...home, out: `review/home-${k}/index.html`, legacy: false, noindex: true, bodyClass: `surfaces hero-option-${k}`,
  title: `${title} · Review`, overrides: { 'home-hero': `home-hero-${k}` },
}));
const index = `  <section class="page-head">
    <div class="wrap">
      <header class="page-header">
        <p class="eyebrow">Design review</p>
        <h1>Homepage hero options</h1>
        <p class="page-sub">Each option is the full home page with real data. All three use the proposed section surfaces (white, soft sage and dark green) below the hero. Not part of the live site.</p>
      </header>
      <ul class="tool-list">
${OPTIONS.map(([k, title, desc]) => `        <li><a href="{{root}}review/home-${k}/"><span class="tool-name">${title}</span><span class="tool-desc">${desc}</span></a></li>`).join('\n')}
        <li><a href="{{root}}"><span class="tool-name">Current home page</span><span class="tool-desc">For comparison: the version that is live now.</span></a></li>
      </ul>
    </div>
  </section>`;
pages.push({ out: 'review/index.html', page: 'review', noindex: true, title: 'Design review', description: 'Design review pages.', content: index });
const files = buildSite({ extraPages: pages }).filter(f => f.out.startsWith('review/'));
for (const { out, html } of files) { mkdirSync(dirname(join(ROOT, out)), { recursive: true }); writeFileSync(join(ROOT, out), html); }
console.log(`Built ${files.length} review pages in review/.`);
