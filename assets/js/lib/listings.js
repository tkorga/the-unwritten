// Shared helpers and labels for opportunity and employer listings (data schema v1).
// Pure functions only, so they can be tested in Node.

export const TYPE_LABELS = {
  all: 'All',
  internship: 'Internships',
  research: 'Research programs',
  fellowship: 'Fellowships',
  fulltime: 'Full-time jobs',
};
export const TYPE_SINGULAR = { internship: 'Internship', research: 'Research program', fellowship: 'Fellowship', fulltime: 'Full-time job' };

export const STATUS = {
  open: { label: 'Open now', tone: 'good' },
  recurring: { label: 'Recurring · check this year', tone: 'info' },
  closed: { label: 'Closed for this cycle', tone: 'muted' },
  unverified: { label: 'Status unverified', tone: 'muted' },
  archived: { label: 'Archived', tone: 'muted' },
};

export const ELIGIBILITY = {
  'confirmed': { label: 'Confirmed eligible', tone: 'good', help: 'Current official information says international students in this category can apply.' },
  'previously-eligible': { label: 'Previously eligible', tone: 'prev', help: 'International students could apply in a past cycle. Not yet confirmed for this cycle.' },
  'unverified': { label: 'Eligibility unverified', tone: 'muted', help: 'There is not enough information to say.' },
  'not-eligible': { label: 'Not eligible', tone: 'bad', help: 'Official information limits applicants by citizenship, permanent residency or another rule.' },
};

export const LEVEL_LABELS = { undergraduate: 'Undergraduate', graduate: 'Graduate' };

export const FIELD_LABELS = { stem: 'STEM research', cs: 'Computer science', health: 'Pre-health', business: 'Business and non-STEM', grad: 'Graduate' };

export const isActive = o => o.status !== 'archived';

export const esc = v => String(v ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export const safeUrl = u => (typeof u === 'string' && /^https?:\/\//i.test(u)) ? u : '';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "Feb 15" -> the next Feb 15 on or after `today` (UTC ms). Used only to order past-cycle deadlines
// by month; it is never shown as a confirmed date.
export function nextOccurrence(monthDay, today) {
  const m = /^([A-Z][a-z]{2}) (\d{1,2})$/.exec(monthDay || '');
  if (!m) return null;
  const mi = MONTHS.indexOf(m[1]);
  if (mi < 0) return null;
  const y = new Date(today).getUTCFullYear();
  let t = Date.UTC(y, mi, Number(m[2]));
  if (t < today) t = Date.UTC(y + 1, mi, Number(m[2]));
  return t;
}

// Search relevance: title matches count most, then organization, then majors and location.
export function relevance(o, term) {
  if (!term) return 0;
  const t = term.toLowerCase();
  let s = 0;
  if (o.title.toLowerCase().includes(t)) s += 3;
  if ((o.organization || '').toLowerCase().includes(t)) s += 2;
  if ((o.majors || []).join(' ').toLowerCase().includes(t)) s += 1;
  if ((o.location || '').toLowerCase().includes(t)) s += 1;
  return s;
}

export function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

// Funding is shown only after it has been checked on the official program page (o.funding, verified: true).
// o.compensation keeps the text copied from the original directory for future verification; it is never displayed.
export function fundingLabel(o) {
  const f = o?.funding;
  return f && f.verified === true && typeof f.text === 'string' && f.text.trim() ? f.text.trim() : 'Funding not verified';
}

// Standard employer industries (data/employers.json "industry"). The company's own description is kept in
// "industryOriginal". Add a category here before using it in the data.
export const INDUSTRIES = [
  'Software and internet', 'Hardware and semiconductors', 'IT services', 'Consulting and professional services', 'Finance',
  'Healthcare', 'Retail and e-commerce', 'Telecommunications', 'Automotive and transportation', 'Higher education',
];
