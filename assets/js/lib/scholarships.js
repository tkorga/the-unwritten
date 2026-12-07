// Scholarship helpers (pure, tested in Node). Data: data/scholarships.json (schema 2, written by the
// pipeline in scholarships/). toView() turns a schema-2 record into the flat shape this page displays.

export const LEVELS = { 'high-school': 'High school', undergraduate: 'Undergraduate', masters: 'Master’s', phd: 'PhD' };
export const KINDS = { scholarship: 'Named scholarships', aid: 'University financial aid', program: 'Fully funded programs' };
export const WHERE = { us: 'United States', other: 'Other countries' };
export const WHO = { international: 'Any international student', africa: 'Students from Africa', women: 'Women’s colleges' };
export const COVER = { full: 'Full cost or full ride', tuition: 'Full tuition', need: 'Need-based aid', partial: 'Partial or merit award' };
export const CHECK = { verified: 'Checked on the official page', posted: 'Not yet checked' };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = 86400000;
const utc = iso => Date.parse(`${iso}T00:00:00Z`);
export const shortDate = iso => { const d = new Date(utc(iso)); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; };
export const monthYear = iso => { const d = new Date(utc(iso)); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

export const COUNTRY_NAMES = { US: 'United States', GB: 'United Kingdom', CA: 'Canada', DE: 'Germany', FR: 'France', ZA: 'South Africa', KE: 'Kenya',
  QA: 'Qatar', ET: 'Ethiopia', IT: 'Italy', NL: 'Netherlands', SE: 'Sweden', CH: 'Switzerland', HU: 'Hungary', TR: 'Türkiye', AU: 'Australia',
  NZ: 'New Zealand', JP: 'Japan', KR: 'South Korea', CN: 'China', SG: 'Singapore', AE: 'United Arab Emirates', SA: 'Saudi Arabia' };

const KIND_OF = { 'university-aid': 'aid', fellowship: 'program', exchange: 'program', 'funded-degree': 'program' };
const COVER_OF = [['fully-funded', 'full'], ['full-tuition', 'tuition'], ['need-based', 'need'], ['partial-tuition', 'partial'], ['merit', 'partial']];

// Schema-2 record -> the flat view used by the list. Unverified funding is shown as "Funding not verified".
export function toView(r) {
  const verified = !!r.verification?.lastVerified;
  const fundingOk = ['verified', 'previously-verified'].includes(r.verification?.fields?.funding?.status);
  const classes = r.funding?.classes || [];
  const countries = r.destination?.countries || [];
  const groups = [];
  if (r.eligibility?.international !== false) groups.push('international');
  if ((r.eligibility?.nationalities?.regions || []).includes('africa')) groups.push('africa');
  if ((r.tags || []).includes('womens-college')) groups.push('women');
  return {
    id: r.id, name: r.title, provider: r.organization, kind: KIND_OF[r.category] || 'scholarship',
    where: countries.includes('US') ? 'us' : 'other',
    studyCountry: countries.length ? countries.map(c => COUNTRY_NAMES[c] || c).join(', ') : r.destination?.label,
    levels: (r.eligibility?.levels || []).filter(l => LEVELS[l]),
    openTo: { groups, text: verified ? r.eligibility?.summary : ((r.tags || []).includes('womens-college') ? 'Women’s college' : null) },
    coverage: { kind: fundingOk ? (COVER_OF.find(([c]) => classes.includes(c)) || [])[1] || null : null,
      text: fundingOk ? r.funding.summary : (r.summary || 'Funding not verified'), amounts: fundingOk ? r.funding.amountText : null },
    deadline: { date: r.application?.deadline || null, note: r.application?.deadlineNote || null },
    status: r.application?.status || 'unknown',
    officialUrl: r.links?.official || null, telegram: r.sources?.telegram || [],
    verification: { status: verified ? 'verified' : 'posted', checked: r.verification?.lastVerified || null },
  };
}

export const isVerified = s => s.verification?.status === 'verified';

// A deadline is shown as a date only when the official page states it (verified). Otherwise the
// row says where the information came from, never a guessed date.
export function deadlineOf(s, today) {
  const d = s.deadline;
  if (isVerified(s) && d?.date) {
    const left = Math.round((utc(d.date) - today) / DAY);
    if (left < 0) return { tone: 'muted', text: `Closed ${shortDate(d.date)} · check for the next cycle`, sortKey: Infinity };
    const when = left === 0 ? 'today' : left === 1 ? 'tomorrow' : `in ${left} days`;
    return { tone: left <= 7 ? 'urgent' : left <= 30 ? 'soon' : 'open', text: `Due ${shortDate(d.date)} (${when})`, sortKey: utc(d.date) };
  }
  if (isVerified(s) && s.status === 'recurring') return { tone: 'muted', text: `Next cycle not announced${d?.note ? ` · last cycle: ${d.note}` : ''}`, sortKey: Infinity };
  if (isVerified(s) && d?.note) return { tone: 'muted', text: d.note, sortKey: Infinity };
  return { tone: 'muted', text: 'Deadline: see the official page', sortKey: Infinity };
}

export function checkLabel(s) {
  if (isVerified(s)) return { tone: 'good', text: `Checked on the official page ${shortDate(s.verification.checked)}` };
  const first = s.telegram?.[0]?.date;
  return { tone: 'muted', text: first ? `Shared on Telegram ${monthYear(first)} · not yet checked` : 'Not yet checked' };
}

// "Undergraduate · United States · Full tuition, housing and meals"
export function metaOf(s) {
  return [(s.levels || []).map(l => LEVELS[l]).filter(Boolean).join(', '), s.studyCountry, s.coverage?.text].filter(Boolean).join(' · ');
}

const hay = s => [s.name, s.provider, s.studyCountry, s.coverage?.text, s.openTo?.text, ...(s.levels || []).map(l => LEVELS[l])].join(' ').toLowerCase();

export function matches(s, f) {
  if (f.level !== 'all' && !(s.levels || []).includes(f.level)) return false;
  if (f.kind !== 'all' && s.kind !== f.kind) return false;
  if (f.where !== 'all' && s.where !== f.where) return false;
  if (f.who !== 'all' && !(s.openTo?.groups || []).includes(f.who)) return false;
  if (f.cover !== 'all' && s.coverage?.kind !== f.cover) return false;
  if (f.check !== 'all' && (f.check === 'verified') !== isVerified(s)) return false;
  const term = String(f.q || '').trim().toLowerCase();
  if (term && !term.split(/\s+/).every(w => hay(s).includes(w))) return false;
  return true;
}

// Best match: checked scholarships with an upcoming deadline first, then other checked ones,
// then named scholarships, then the rest; A–Z within each group.
export function sortScholarships(list, by, today) {
  const name = (a, b) => a.name.localeCompare(b.name);
  const dl = s => deadlineOf(s, today).sortKey;
  const posted = s => s.telegram?.map(t => t.date).sort().at(-1) || '';
  if (by === 'deadline') return [...list].sort((a, b) => dl(a) - dl(b) || name(a, b));
  if (by === 'newest') return [...list].sort((a, b) => posted(b).localeCompare(posted(a)) || name(a, b));
  if (by === 'name') return [...list].sort(name);
  const rank = s => isVerified(s) ? (dl(s) < Infinity ? 0 : 1) : s.kind === 'aid' ? 3 : 2;
  return [...list].sort((a, b) => rank(a) - rank(b) || dl(a) - dl(b) || name(a, b));
}
