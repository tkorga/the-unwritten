// Starts the features present on the current page. Each page has its own HTML (built from src/ by
// scripts/build-site.mjs); a feature runs only when its element is on the page.
import * as nav from './nav.js';
import * as welcome from './welcome.js';
import * as guilloche from './guilloche.js';
import * as stages from './stages.js';
import * as cpt from './cpt.js';
import * as opt from './opt.js';
import * as opportunities from './opportunities.js';
import * as employers from './employers.js';
import * as stats from './stats.js';
import * as saved from './saved.js';
import * as closing from './closing.js';
import * as directory from './directory.js';
import * as glossary from './glossary.js';
import * as faq from './faq.js';
import * as suggest from './suggest.js';
import * as home from './home.js';
import * as detail from './detail.js';
import * as scholarships from './scholarships.js';
import * as scholarshipDetail from './scholarship-detail.js';
import * as homeScholarships from './home-scholarships.js';
import * as searchScope from './search-scope.js';
import { asListing } from './lib/scholarships.js';
import { store } from './lib/saved.js';

// One failing feature should not stop the others.
function start(name, fn) {
  try { fn(); } catch (err) { console.error(`[${name}] failed to start`, err); }
}
const has = id => !!document.getElementById(id);

start('nav', () => nav.init());
[['welcome', welcome, 'greetWord'], ['guilloche', guilloche, 'guilloche'], ['stages', stages, 'steps'], ['cpt', cpt, 'cpt-list'],
 ['opt', opt, 'optForm'], ['detail', detail, 'detail-page'], ['scholarship-detail', scholarshipDetail, 'scholarship-page'], ['search-scope', searchScope, 'searchScope'], ['directory', directory, 'grid'], ['glossary', glossary, 'gloss'], ['faq', faq, 'faqList'], ['suggest', suggest, 'suggestForm']]
  .forEach(([name, mod, id]) => { if (has(id)) start(name, () => mod.init()); });

// The Saved count in the header, on every page.
start('saved-count', () => {
  const els = [...document.querySelectorAll('[data-saved-count]')];
  const show = st => { const n = Object.keys(st.items).length; els.forEach(el => { el.textContent = n; el.hidden = n === 0; }); };
  show(store.get());
  store.subscribe(show);
});

// Listing data, only on pages that show listings. Paths resolve from this file, so they work at any page depth.
const needs = { opps: ['olist', 'statRow', 'slist', 'clist', 'homePicks', 'detail-page'].some(has), emps: ['elist', 'statRow'].some(has),
  schol: ['schlist', 'schFeatured', 'slist', 'homeScholarships'].some(has) };
const load = path => fetch(new URL(`../../${path}`, import.meta.url)).then(res => { if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`); return res.json(); });

if (needs.opps || needs.emps || needs.schol) {
  Promise.all([needs.opps ? load('data/opportunities.json') : null, needs.emps ? load('data/employers.json') : null, needs.schol ? load('data/scholarships.json').catch(err => { console.error('[data] could not load scholarships', err); return null; }) : null])
    .then(([opps, emps, schol]) => {
      const savedListings = [...(opps?.items || []), ...(schol?.items || []).map(asListing)];
      if (schol && (has('schFeatured') || has('schlist'))) start('scholarships', () => scholarships.init(schol.items));
      if (schol && has('homeScholarships')) start('home-scholarships', () => homeScholarships.init(schol.items));
      if (has('olist')) start('opportunities', () => opportunities.init(opps.items));
      if (has('elist')) start('employers', () => employers.init(emps.items));
      if (has('statRow')) start('stats', () => stats.init(opps.items, emps.items));
      if (has('slist')) start('saved', () => saved.init(savedListings));
      if (has('homePicks')) start('home', () => home.init(opps.items));
      if (opps) start('closing', () => closing.init(has('slist') ? savedListings : opps.items));
    })
    .catch(err => {
      console.error('[data] could not load listings', err);
      for (const id of ['olist', 'elist', 'slist', 'schlist', 'schFeatured']) {
        const list = document.getElementById(id);
        if (list) list.innerHTML = '<li class="o-empty">The list could not load. Refresh the page to try again.</li>';
      }
    });
}
