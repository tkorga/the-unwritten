// Counts strip under the hero, calculated from the data files (never typed by hand).
// Archived listings are left out of every count.
import { isActive } from './lib/listings.js';

export function countListings(opportunities, employers) {
  const current = opportunities.filter(isActive);
  const by = t => current.filter(o => o.type === t).length;
  return {
    current: current.length,
    research: by('research'),
    internship: by('internship'),
    fellowship: by('fellowship'),
    employers: employers.length,
    archived: opportunities.length - current.length,
    confirmed: current.filter(o => o.eligibility?.status === 'confirmed').length,
    open: current.filter(o => o.status === 'open').length,
    notEligible: current.filter(o => o.eligibility?.status === 'not-eligible').length,
  };
}

export function init(opportunities, employers) {
  const row = document.getElementById('statRow');
  if (!row) return;
  const c = countListings(opportunities, employers);
  const items = [
    ['Programs listed', c.current],
    ['Confirmed eligible', c.confirmed],
    ['Open now', c.open],
    ['Research programs', c.research],
    ['Employers with H-1B history', c.employers],
  ];
  row.innerHTML = items.map(([label, n]) => `<div><dt>${label}</dt><dd>${n}</dd></div>`).join('');
  const note = document.querySelector('.stat-note');
  if (note) note.textContent = `Counted from the listings in Explore, without ${c.archived} archived ones. “Confirmed” means the program’s own page says international students can apply, checked on the date shown on each listing. ${c.notEligible ? `${c.notEligible} listed programs turned out to be restricted and are labeled “Not eligible”.` : ''}`;
}
