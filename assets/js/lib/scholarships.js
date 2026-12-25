// Scholarship helpers (pure, tested in Node). Data: data/scholarships.json, schema 2, written by the
// pipeline in scholarships/. Nothing here guesses: unknown facts are shown as unknown.

export const LEVELS = { 'high-school': 'High school', undergraduate: 'Undergraduate', masters: 'Master’s', phd: 'PhD', postdoc: 'Postdoctoral', exchange: 'Exchange', 'short-program': 'Short program' };
export const FUNDING = { 'fully-funded': 'Fully funded', 'full-tuition': 'Full tuition', 'partial-tuition': 'Partial tuition', 'need-based': 'Need-based aid',
  merit: 'Merit scholarship', stipend: 'Living stipend', travel: 'Travel grant', research: 'Research funding', unverified: 'Funding not verified' };
export const CATEGORIES = { 'named-scholarship': 'Named scholarship', 'university-aid': 'University financial aid', government: 'Government scholarship',
  foundation: 'Foundation scholarship', 'funded-degree': 'Funded degree program', exchange: 'Exchange program', research: 'Research scholarship', fellowship: 'Fellowship' };
export const STATUS = { open: 'Open', 'opening-soon': 'Opening soon', recurring: 'Recurring, next cycle not announced', closed: 'Closed', archived: 'Archived', unknown: 'Status unknown' };
export const COVERS = { tuition: 'Tuition', stipend: 'Living stipend', accommodation: 'Accommodation', travel: 'Travel', insurance: 'Health insurance' };
export const FIELDS = { officialUrl: 'Official link', eligibility: 'International eligibility', nationalities: 'Eligible nationalities', levels: 'Academic level',
  funding: 'Funding', deadline: 'Deadline', status: 'Application status' };

export const COUNTRY_NAMES = { US: 'United States', GB: 'United Kingdom', CA: 'Canada', DE: 'Germany', FR: 'France', SE: 'Sweden', NL: 'Netherlands',
  CH: 'Switzerland', IT: 'Italy', HU: 'Hungary', TR: 'Türkiye', AU: 'Australia', NZ: 'New Zealand', JP: 'Japan', KR: 'South Korea', CN: 'China',
  SG: 'Singapore', AE: 'United Arab Emirates', QA: 'Qatar', SA: 'Saudi Arabia', ZA: 'South Africa', KE: 'Kenya', ET: 'Ethiopia', NG: 'Nigeria',
  GH: 'Ghana', RW: 'Rwanda', UG: 'Uganda', TZ: 'Tanzania', EG: 'Egypt', MA: 'Morocco', DK: 'Denmark', NO: 'Norway', FI: 'Finland', BE: 'Belgium',
  AT: 'Austria', ES: 'Spain', PT: 'Portugal', IE: 'Ireland', PL: 'Poland', CZ: 'Czechia', GR: 'Greece', HK: 'Hong Kong', TW: 'Taiwan', MY: 'Malaysia',
  IN: 'India', IL: 'Israel', LU: 'Luxembourg', SI: 'Slovenia', SK: 'Slovakia', HR: 'Croatia', EE: 'Estonia', LT: 'Lithuania', LV: 'Latvia',
  RO: 'Romania', CY: 'Cyprus', MT: 'Malta', IS: 'Iceland', BW: 'Botswana', SN: 'Senegal', MU: 'Mauritius', BN: 'Brunei', TH: 'Thailand',
  DZ: 'Algeria', AO: 'Angola', BJ: 'Benin', BF: 'Burkina Faso', BI: 'Burundi', CV: 'Cabo Verde', CM: 'Cameroon', CF: 'Central African Republic', TD: 'Chad',
  KM: 'Comoros', CG: 'Congo', CD: 'DR Congo', CI: 'Côte d’Ivoire', DJ: 'Djibouti', GQ: 'Equatorial Guinea', ER: 'Eritrea', SZ: 'Eswatini', GA: 'Gabon',
  GM: 'Gambia', GN: 'Guinea', GW: 'Guinea-Bissau', LS: 'Lesotho', LR: 'Liberia', LY: 'Libya', MG: 'Madagascar', MW: 'Malawi', ML: 'Mali', MR: 'Mauritania',
  MZ: 'Mozambique', NA: 'Namibia', NE: 'Niger', ST: 'São Tomé and Príncipe', SC: 'Seychelles', SL: 'Sierra Leone', SO: 'Somalia', SS: 'South Sudan',
  SD: 'Sudan', TG: 'Togo', TN: 'Tunisia', ZM: 'Zambia', ZW: 'Zimbabwe', BD: 'Bangladesh', PK: 'Pakistan', NP: 'Nepal', LK: 'Sri Lanka', ID: 'Indonesia',
  PH: 'Philippines', VN: 'Vietnam', MM: 'Myanmar', KH: 'Cambodia', AF: 'Afghanistan', MN: 'Mongolia', KZ: 'Kazakhstan', UZ: 'Uzbekistan',
  JO: 'Jordan', LB: 'Lebanon', IR: 'Iran', IQ: 'Iraq', YE: 'Yemen', SY: 'Syria', PS: 'Palestine', BR: 'Brazil', MX: 'Mexico', CO: 'Colombia',
  PE: 'Peru', AR: 'Argentina', CL: 'Chile', JM: 'Jamaica', HT: 'Haiti', UA: 'Ukraine', RS: 'Serbia', BG: 'Bulgaria', AL: 'Albania' };

// Regions of the world, by ISO country code, for "where you would study" and for regional eligibility.
const AFRICA = 'DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW'.split(' ');
const EUROPE = 'AL AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LT LU MT NL NO PL PT RO RS SK SI ES SE CH UA GB'.split(' ');
const ASIA = 'AF BD BN KH CN HK IN ID JP KZ MY MN MM NP KR PK PH SG LK TW TH UZ VN'.split(' ');
const MIDDLE_EAST = 'IR IQ IL JO LB PS QA SA SY TR AE YE'.split(' ');
const AMERICAS = ['US', 'CA', 'MX', 'BR', 'AR', 'CO', 'PE', 'CL', 'JM', 'HT'];
const OCEANIA = ['AU', 'NZ'];
export const REGIONS = { 'north-america': 'North America', europe: 'Europe', asia: 'Asia', 'middle-east': 'Middle East', africa: 'Africa', oceania: 'Oceania', 'latin-america': 'Latin America and the Caribbean' };
const REGION_OF = {};
for (const [r, list] of [['africa', AFRICA], ['europe', EUROPE], ['asia', ASIA], ['middle-east', MIDDLE_EAST], ['oceania', OCEANIA]]) for (const c of list) REGION_OF[c] = r;
for (const c of AMERICAS) REGION_OF[c] = ['US', 'CA'].includes(c) ? 'north-america' : 'latin-america';
export const regionOf = code => REGION_OF[code] || null;
export const countryName = code => COUNTRY_NAMES[code] || code;

// Choices for "I am a citizen of", grouped by region, names sorted.
export const CITIZENSHIP = Object.entries({ africa: AFRICA, asia: ASIA, 'middle-east': MIDDLE_EAST, 'latin-america': AMERICAS.filter(c => !['US', 'CA'].includes(c)),
  europe: EUROPE, 'north-america': ['US', 'CA'], oceania: OCEANIA })
  .map(([r, list]) => [r, [...list].sort((a, b) => countryName(a).localeCompare(countryName(b)))]);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = 86400000;
export const parseDay = iso => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? Date.parse(`${iso}T00:00:00Z`) : null);
export const shortDate = iso => { const d = new Date(parseDay(iso)); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; };
export const detailPath = id => `scholarships/${encodeURIComponent(id)}/`;

export const fieldStatus = (r, f) => r.verification?.fields?.[f]?.status || 'pending';
const known = (r, f) => ['verified', 'previously-verified'].includes(fieldStatus(r, f));

// The deadline shown as current: a verified date on a record that is not recurring, closed or archived.
// (A record whose open status is not confirmed still shows its verified deadline, without saying it is open.)
export function currentDeadline(r) {
  const a = r.application || {};
  return a.deadline && fieldStatus(r, 'deadline') === 'verified' && !['recurring', 'closed', 'archived'].includes(a.status) ? a.deadline : null;
}
const deadlineLine = (dl, n) => `Deadline ${shortDate(dl)} · ${n === 0 ? 'today' : n === 1 ? 'tomorrow' : `${n} days left`}`;

export const daysUntil = (iso, today) => Math.round((parseDay(iso) - today) / DAY);

// Application status with a deadline line. A passed date never reads as current.
export function statusInfo(r, today) {
  const a = r.application || {};
  let key = STATUS[a.status] ? a.status : 'unknown';
  const dl = currentDeadline(r);
  if (dl && daysUntil(dl, today) < 0 && key !== 'unknown') key = a.recurring ? 'recurring' : 'closed';
  const label = STATUS[key];
  if (key === 'open' || key === 'opening-soon') {
    if (dl) {
      const n = daysUntil(dl, today);
      return { key, label, tone: n <= 7 ? 'urgent' : n <= 30 ? 'soon' : 'open', when: deadlineLine(dl, n), days: n, deadline: dl };
    }
    if (key === 'opening-soon' && a.opens && known(r, 'status')) return { key, label, tone: 'soon', when: `Opens ${shortDate(a.opens)}`, days: null };
    return { key, label, tone: 'open', when: 'Deadline not announced', days: null };
  }
  if (key === 'recurring') return { key, label, tone: 'muted', when: a.deadline && known(r, 'deadline') ? `Last deadline ${shortDate(a.deadline)}` : 'Deadline not announced', days: null };
  if (key === 'closed') return { key, label, tone: 'muted', when: 'Closed for this cycle', days: null };
  if (key === 'archived') return { key, label, tone: 'muted', when: 'Kept for reference', days: null };
  if (dl) {
    const n = daysUntil(dl, today);
    return n >= 0 ? { key, label, tone: 'muted', when: `${deadlineLine(dl, n)} · confirm it is open`, days: n, deadline: dl }
      : { key, label, tone: 'muted', when: `Deadline ${shortDate(dl)} has passed`, days: null };
  }
  return { key, label, tone: 'muted', when: 'Check the official page', days: null };
}

// One public verification label. Field-level detail lives on the detail page.
export function verificationOf(r) {
  const fields = Object.values(r.verification?.fields || {});
  if (fields.some(f => f.status === 'conflict')) return { key: 'conflict', tone: 'warn', label: 'Conflicting information' };
  if (fields.some(f => f.status === 'verified')) return { key: 'verified', tone: 'good', label: `Verified on official source · ${shortDate(r.verification.lastVerified)}` };
  if (fields.some(f => f.status === 'previously-verified')) return { key: 'previous', tone: 'prev', label: 'Previously verified' };
  return { key: 'pending', tone: 'muted', label: 'Verification pending' };
}

export const fundingVerified = r => known(r, 'funding') && (r.funding?.classes || []).some(c => c !== 'unverified');
export const isFullyFunded = r => fundingVerified(r) && r.funding.classes.includes('fully-funded');

// The single funding label for a row: the strongest verified class, or "Funding not verified".
const FUNDING_ORDER = ['fully-funded', 'full-tuition', 'need-based', 'partial-tuition', 'merit', 'stipend', 'research', 'travel'];
export function fundingLabel(r) {
  if (!fundingVerified(r)) return FUNDING.unverified;
  return FUNDING[FUNDING_ORDER.find(c => r.funding.classes.includes(c))] || FUNDING.unverified;
}

export function destinationOf(r) {
  const c = r.destination?.countries || [];
  if (!c.length) return r.destination?.label || 'Not stated';
  return c.length > 3 ? `${c.slice(0, 2).map(countryName).join(', ')} and ${c.length - 2} more` : c.map(countryName).join(', ');
}
export const levelsOf = r => (r.eligibility?.levels || []).map(l => LEVELS[l]).filter(Boolean).join(', ');

// Can a citizen of `code` apply? true / false / null (unknown). Only verified information answers true.
export function eligibleFor(r, code) {
  if (!code) return null;
  const el = r.eligibility || {}, nat = el.nationalities || {};
  if (el.international === false) return false;
  if (nat.exclude?.includes(code)) return false;
  if (nat.include?.length) return nat.include.includes(code) ? (known(r, 'nationalities') ? true : null) : false;
  const regions = (nat.regions || []).filter(x => x !== 'worldwide');
  if (regions.length) {
    const mine = regionOf(code);
    const developing = mine && !['europe', 'north-america', 'oceania'].includes(mine);
    const ok = regions.some(x => x === mine || (x === 'developing' && developing));
    if (!ok) return regions.every(x => REGIONS[x] || x === 'developing') ? false : null;
    return known(r, 'nationalities') || known(r, 'eligibility') ? true : null;
  }
  return el.international === true && known(r, 'eligibility') ? true : null;
}

const hay = r => [r.title, r.organization, r.summary, r.eligibility?.summary, destinationOf(r), levelsOf(r), ...(r.destination?.countries || []).map(countryName),
  ...(r.eligibility?.fields || [])].join(' ').toLowerCase();

export const SCHOLARSHIP_FILTERS = { q: '', citizen: '', dest: 'all', region: 'all', level: 'all', funding: 'all', status: 'all', due: 'all', check: 'all', category: 'all', sort: 'best' };

export function matches(r, f, today) {
  if (f.level && f.level !== 'all' && !(r.eligibility?.levels || []).includes(f.level)) return false;
  if (f.dest && f.dest !== 'all' && !(r.destination?.countries || []).includes(f.dest)) return false;
  if (f.region && f.region !== 'all' && !(r.destination?.countries || []).some(c => regionOf(c) === f.region)) return false;
  if (f.funding && f.funding !== 'all') {
    if (f.funding === 'unverified' ? fundingVerified(r) : !(fundingVerified(r) && r.funding.classes.includes(f.funding))) return false;
  }
  // Archived records are kept for reference and only show when asked for.
  if ((f.status || 'all') !== 'archived' && r.application?.status === 'archived') return false;
  if (f.status && f.status !== 'all') {
    const s = statusInfo(r, today).key;
    if (f.status === 'available' ? !['open', 'opening-soon'].includes(s) : s !== f.status) return false;
  }
  if (f.due && f.due !== 'all') {
    const s = statusInfo(r, today);
    if (s.days === null || s.days < 0 || s.days > Number(f.due)) return false;
  }
  if (f.check && f.check !== 'all' && verificationOf(r).key !== f.check) return false;
  if (f.category && f.category !== 'all' && r.category !== f.category) return false;
  if (f.citizen && eligibleFor(r, f.citizen) === false) return false;
  const term = String(f.q || '').trim().toLowerCase();
  if (term && !term.split(/\s+/).every(w => hay(r).includes(w))) return false;
  return true;
}

// Best match: open and verified first (soonest deadline first), then fully funded, then other verified, then the rest.
export function rank(r, today) {
  const s = statusInfo(r, today).key, v = verificationOf(r).key;
  if (['open', 'opening-soon'].includes(s) && v !== 'pending') return 0;
  if (v !== 'pending') return isFullyFunded(r) ? 1 : 2;
  return r.category === 'university-aid' ? 4 : 3;
}

export function sortScholarships(list, by, today) {
  const name = (a, b) => a.title.localeCompare(b.title);
  const due = r => { const d = statusInfo(r, today).days; return d === null ? Infinity : d; };
  const copy = [...list];
  if (by === 'deadline') return copy.sort((a, b) => due(a) - due(b) || name(a, b));
  if (by === 'added') return copy.sort((a, b) => (b.created || '').localeCompare(a.created || '') || name(a, b));
  if (by === 'verified') return copy.sort((a, b) => (b.verification?.lastVerified || '').localeCompare(a.verification?.lastVerified || '') || name(a, b));
  if (by === 'name') return copy.sort(name);
  return copy.sort((a, b) => rank(a, today) - rank(b, today) || due(a) - due(b) || name(a, b));
}

// Open now with a verified deadline that has not passed and verified eligibility, soonest first.
export function closingSoon(list, today, n = 4) {
  return list.map(r => ({ r, s: statusInfo(r, today) })).filter(({ r, s }) => s.key === 'open' && s.days !== null && known(r, 'eligibility'))
    .sort((a, b) => a.s.days - b.s.days || a.r.title.localeCompare(b.r.title)).slice(0, n).map(x => x.r);
}

// Featured: verified international eligibility, open or opening soon, deadline not passed.
// Fully funded first, then soonest deadline. A fixed, published rule; never paid placement.
export function featured(list, today, n = 6, exclude = new Set()) {
  const d = r => statusInfo(r, today).days ?? 999;
  return list.filter(r => !exclude.has(r.id) && known(r, 'eligibility') && r.eligibility?.international !== false && ['open', 'opening-soon'].includes(statusInfo(r, today).key))
    .sort((a, b) => (isFullyFunded(b) - isFullyFunded(a)) || d(a) - d(b) || a.title.localeCompare(b.title))
    .slice(0, n);
}

export function recentlyAdded(list, n = 4) {
  return list.filter(r => verificationOf(r).key !== 'pending').sort((a, b) => (b.created || '').localeCompare(a.created || '') || a.title.localeCompare(b.title)).slice(0, n);
}

export function counts(all, today) {
  const list = all.filter(r => r.application?.status !== 'archived');
  const tally = {};
  for (const r of list) for (const c of new Set(r.destination?.countries || [])) tally[c] = (tally[c] || 0) + 1;
  return {
    total: list.length,
    verified: list.filter(r => verificationOf(r).key !== 'pending').length,
    open: list.filter(r => ['open', 'opening-soon'].includes(statusInfo(r, today).key)).length,
    fullyFunded: list.filter(isFullyFunded).length,
    countries: Object.entries(tally).sort((a, b) => b[1] - a[1] || countryName(a[0]).localeCompare(countryName(b[0]))),
    levels: Object.keys(LEVELS).map(k => [k, list.filter(r => (r.eligibility?.levels || []).includes(k)).length]).filter(([, n]) => n),
  };
}

// The shape the saved list and calendar code use for opportunities, so a saved scholarship works the same way.
export const SAVED_PREFIX = 's:';
export function asListing(r) {
  const dl = currentDeadline(r);
  return { id: SAVED_PREFIX + r.id, title: r.title, organization: r.organization, applicationUrl: r.links?.apply || r.links?.official || '',
    detailPath: detailPath(r.id), kind: 'scholarship',
    eligibility: { status: known(r, 'eligibility') && r.eligibility?.international ? 'confirmed' : 'unverified' },
    status: { open: 'open', 'opening-soon': 'open', recurring: 'recurring', closed: 'closed', archived: 'archived' }[r.application?.status] || 'unverified',
    deadline: dl ? { confirmed: true, date: dl } : { confirmed: false }, lastVerified: r.verification?.lastVerified || null };
}
