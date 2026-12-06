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

// Two letters for the organization mark: "Massachusetts Institute of Technology" -> "MI".
const SKIP = new Set(['the', 'of', 'and', 'for', 'at', 'in', 'a', '&']);
export function monogram(org) {
  const words = String(org || '').replace(/[^\p{L}\p{N}\s&]/gu, ' ').split(/\s+/).filter(w => w && !SKIP.has(w.toLowerCase()));
  if (!words.length) return '·';
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase();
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
