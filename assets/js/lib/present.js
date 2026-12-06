// How a listing is summarized wherever it appears (explorer rows, home, detail pages).
// Pure functions, shared by the browser and the static generator, and tested in Node.
import { TYPE_SINGULAR, LEVEL_LABELS, STATUS, ELIGIBILITY, formatDate } from './listings.js';
import { confirmedDeadline, daysLeft } from './deadlines.js';

export const eligibilityOf = o => ELIGIBILITY[o?.eligibility?.status] || ELIGIBILITY.unverified;
export const statusOf = o => STATUS[o?.status] || STATUS.unverified;

// "Research program · Cambridge, MA · Undergraduate · 10 weeks"
export function metaLine(o) {
  return [TYPE_SINGULAR[o.type], o.location, (o.degreeLevel || []).map(l => LEVEL_LABELS[l]).filter(Boolean).join(' and '), o.duration]
    .filter(Boolean).join(' · ');
}

// One line that answers "can I still apply, and by when?". tone: urgent | soon | open | neutral | muted
export function deadlineSummary(o, today) {
  if (o.status === 'archived') return { text: 'Archived · no longer a current listing', tone: 'muted' };
  const cd = confirmedDeadline(o);
  if (cd !== null) {
    const n = daysLeft(cd, today), date = formatDate(o.deadline.date);
    if (n < 0) return { text: `Deadline passed · ${date}`, tone: 'muted' };
    if (n === 0) return { text: `Closes today · ${date}`, tone: 'urgent' };
    if (n === 1) return { text: `Closes tomorrow · ${date}`, tone: 'urgent' };
    if (n <= 7) return { text: `Closes in ${n} days · ${date}`, tone: 'urgent' };
    if (n <= 30) return { text: `Closes in ${n} days · ${date}`, tone: 'soon' };
    return { text: `Deadline ${date}`, tone: 'neutral' };
  }
  if (o.status === 'open') return { text: 'Open now · deadline not stated', tone: 'open' };
  if (o.status === 'closed') return { text: 'Closed for this cycle', tone: 'muted' };
  if (o.deadline?.lastListed) return { text: `Last listed ${o.deadline.lastListed} · past cycle`, tone: 'neutral' };
  if (o.status === 'recurring') return { text: 'Recurring · this year’s date not confirmed', tone: 'neutral' };
  return { text: 'Deadline not confirmed', tone: 'neutral' };
}

// The organization mark shown until a permitted logo exists. Well-known abbreviations are listed by hand
// (MIT, not "MI"); otherwise an acronym in the name such as "(WFIRM)" or an all-caps name such as "RAND",
// then the first letter of a one-word name, then the first letters of the first two words.
export const ORG_SHORT = {
  'Massachusetts Institute of Technology': 'MIT', 'Carnegie Mellon University': 'CMU', 'Harvard Business School': 'HBS',
  'Johns Hopkins School of Medicine': 'JHU', 'Memorial Sloan Kettering Cancer Center': 'MSK', 'Michigan State University': 'MSU',
  'Oak Ridge National Lab': 'ORNL', 'Argonne National Lab': 'ANL', 'Fermilab': 'FNAL', 'Ohio State University': 'OSU',
  'Penn State University, College of Medicine': 'PSU', 'Texas A&M University College of Medicine': 'TAMU',
  'The University of Texas MD Anderson Cancer Center': 'MDA', 'University of Texas San Antonio': 'UTSA',
  'University of Texas Southwestern Medical Center': 'UTSW', 'University of California, Berkeley': 'UCB',
  'University of California, Davis': 'UCD', 'University of California, Los Angeles': 'UCLA', 'University of Connecticut': 'UConn',
  'University of Florida': 'UF', 'University of Georgia': 'UGA', 'University of Massachusetts Amherst': 'UMass',
  'University of Michigan': 'UM', 'University of Michigan Frankel Cardiovascular Center': 'UM', 'University of Minnesota - Twin Cities': 'UMN',
  'University of Notre Dame': 'ND', 'University of Oklahoma': 'OU', 'University of Pennsylvania': 'Penn', 'University of Pittsburgh': 'Pitt',
  'University of Pittsburgh School of Medicine': 'Pitt', 'University of Rochester School of Medicine and Dentistry': 'UR',
  'University of Utah': 'UU', 'Cold Spring Harbor Laboratory': 'CSHL', 'Baylor College of Medicine': 'BCM',
  'Medical College of Wisconsin': 'MCW', 'Santa Fe Institute': 'SFI', 'Indiana University': 'IU', 'Augusta University': 'AU',
  'American Physiological Society': 'APS', 'Chick-fil-A': 'CFA', 'World Bank Group': 'WBG', 'Microsoft Corporation': 'MS',
  'Yale University': 'Yale', 'Yale School of Medicine': 'Yale', 'Emory University Laney Graduate School': 'Emory', 'Emory University': 'Emory',
  'Vanderbilt University': 'VU', 'SLAC National Accelerator Laboratory': 'SLAC', 'RAND Corporation': 'RAND',
};
const SKIP = new Set(['the', 'of', 'and', 'for', 'at', 'in', 'a', '&']);
export function monogram(org) {
  const name = String(org || '').trim();
  if (ORG_SHORT[name]) return ORG_SHORT[name];
  const paren = /\(([A-Z][A-Z0-9&]{1,4})\)/.exec(name);
  if (paren) return paren[1];
  const words = name.replace(/[^\p{L}\p{N}\s&]/gu, ' ').split(/\s+/).filter(w => w && !SKIP.has(w.toLowerCase()));
  if (!words.length) return '·';
  if (words.length === 1) return /^[A-Z]{2,5}$/.test(words[0]) ? words[0] : words[0][0].toUpperCase();
  const caps = words.find(w => /^[A-Z]{2,5}$/.test(w));
  if (caps) return caps;
  return (words[0][0] + words[1][0]).toUpperCase();
}

// Detail page address, relative to the site root.
export const detailPath = id => `opportunities/${encodeURIComponent(id)}/`;

// The home page's "verified" selection: confirmed eligible, still possible to apply, most urgent first.
export function verifiedPicks(items, today, n = 6) {
  const ok = items.filter(o => o.status !== 'archived' && o.status !== 'closed' && o.eligibility?.status === 'confirmed' && o.lastVerified);
  const live = ok.map(o => ({ o, cd: confirmedDeadline(o) }))
    .filter(({ o, cd }) => (cd !== null && daysLeft(cd, today) >= 0) || (cd === null && o.status === 'open'));
  return live.sort((a, b) => (a.cd ?? Infinity) - (b.cd ?? Infinity) || String(b.o.lastVerified).localeCompare(String(a.o.lastVerified)) || a.o.title.localeCompare(b.o.title))
    .slice(0, n).map(x => x.o);
}

// A permitted logo file for this organization, or null (then the initials are shown).
// The data records where permission comes from: { file: 'name.svg', sourceUrl: 'https://…', checked: 'YYYY-MM-DD' }.
export function logoFile(o) {
  const l = o?.logo;
  return l && typeof l.file === 'string' && /^[a-z0-9-]+\.(svg|png|webp)$/.test(l.file) && /^https:\/\//.test(l.sourceUrl || '') && l.checked ? l.file : null;
}

// The home page's Closing Soon panel: only confirmed eligible listings with a verified, upcoming deadline.
// No "open" listings without a date, no past-cycle dates. Returns all matches, soonest first.
export function closingPicks(items, today) {
  return items
    .filter(o => o.status !== 'archived' && o.status !== 'closed' && o.eligibility?.status === 'confirmed' && o.lastVerified)
    .map(o => ({ o, cd: confirmedDeadline(o) }))
    .filter(({ cd }) => cd !== null && daysLeft(cd, today) >= 0)
    .sort((a, b) => a.cd - b.cd || a.o.title.localeCompare(b.o.title))
    .map(x => x.o);
}
