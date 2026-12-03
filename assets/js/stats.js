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
  };
}

export function init(opportunities, employers) {
  const row = document.getElementById('statRow');
  if (!row) return;
  const c = countListings(opportunities, employers);
  const items = [
    ['Programs listed', c.current],
    ['Research programs', c.research],
    ['Internships', c.internship],
    ['Fellowships', c.fellowship],
    ['Employers with H-1B history', c.employers],
  ];
  row.innerHTML = items.map(([label, n]) => `<div><dt>${label}</dt><dd>${n}</dd></div>`).join('');
  const note = document.querySelector('.stat-note');
  if (note) note.textContent = `Counted from the listings below, without ${c.archived} archived ones. ${c.confirmed ? `${c.confirmed} are confirmed for this cycle; the rest` : 'None are confirmed for this cycle yet. They'} are recurring programs or past-cycle listings, so check each program’s page for this year’s dates and eligibility.`;
}
