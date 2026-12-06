// Entry point: starts each feature. Each module owns one section of the page.
import * as nav from './nav.js';
import * as hero from './hero.js';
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
import * as toolsGate from './tools-gate.js';

// One failing feature should not stop the others.
function start(name, fn) {
  try { fn(); } catch (err) { console.error(`[${name}] failed to start`, err); }
}

[['nav', nav], ['hero', hero], ['welcome', welcome], ['guilloche', guilloche], ['stages', stages], ['cpt', cpt], ['opt', opt],
 ['directory', directory], ['glossary', glossary], ['faq', faq], ['suggest', suggest], ['toolsGate', toolsGate]]
  .forEach(([name, mod]) => start(name, () => mod.init()));

const load = path => fetch(path).then(res => { if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`); return res.json(); });

Promise.all([load('data/opportunities.json'), load('data/employers.json')])
  .then(([opps, emps]) => {
    start('opportunities', () => opportunities.init(opps.items));
    start('employers', () => employers.init(emps.items));
    start('stats', () => stats.init(opps.items, emps.items));
    start('saved', () => saved.init(opps.items));
    start('closing', () => closing.init(opps.items));
  })
  .catch(err => {
    console.error('[data] could not load listings', err);
    for (const id of ['olist', 'elist']) {
      const list = document.getElementById(id);
      if (list) list.innerHTML = '<li class="o-empty">The list could not load. Refresh the page to try again.</li>';
    }
  });
