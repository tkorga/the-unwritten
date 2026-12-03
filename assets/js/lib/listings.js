// Helpers shared by the opportunities list, the employers list and the counts strip.

export const TYPE_LABELS = {
  all: 'All',
  internship: 'Internships',
  research: 'Research programs',
  fellowship: 'Fellowships',
  fulltime: 'Full-time jobs',
};

// Provisional listing type, derived from the source category and title.
// Phase 3 replaces this with an explicit `type` field on every listing.
export function listingType(o) {
  if (o.type) return o.type;
  if (o.categories.includes('fulltime')) return 'employer';
  const t = o.title.toLowerCase();
  if (/fellow/.test(t)) return 'fellowship';
  if (/intern|co-op|\bcoop\b/.test(t) || o.categories.includes('cs') || o.categories.includes('business')) return 'internship';
  return 'research';
}

export const isEmployer = o => listingType(o) === 'employer';

export const esc = v => String(v).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export const safeUrl = u => (typeof u === 'string' && /^https?:\/\//i.test(u)) ? u : '';
