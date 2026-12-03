// Counts strip under the hero, calculated from the listings data (never typed by hand).
import { listingType } from './lib/listings.js';

export function countListings(all) {
  const c = { opportunities: 0, internship: 0, research: 0, fellowship: 0, employer: 0 };
  for (const o of all) {
    const t = listingType(o);
    if (t === 'employer') c.employer++;
    else { c.opportunities++; if (t in c) c[t]++; }
  }
  return c;
}

export function init(all) {
  const row = document.getElementById('statRow');
  if (!row) return;
  const c = countListings(all);
  const items = [
    ['Opportunities listed', c.opportunities],
    ['Research programs', c.research],
    ['Internships', c.internship],
    ['Fellowships', c.fellowship],
    ['Employers with H-1B history', c.employer],
  ];
  row.innerHTML = items.map(([label, n]) => `<div><dt>${label}</dt><dd>${n}</dd></div>`).join('');
}
