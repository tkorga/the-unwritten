// Site addresses. Pure data, used by the static generator, the tests and the browser.
export const SITE_URL = 'https://tkorga.github.io/the-unwritten/';

// The site used to be one page with sections (#faq, #cpt, ...). Old shared links still land in the right place:
// the home page sends each old section anchor to its new page. Paths are relative to the site root.
export const LEGACY_HASHES = {
  opportunities: 'opportunities/',
  employers: 'employers/',
  saved: 'saved/',
  cpt: 'tools/cpt/',
  opt: 'tools/opt/',
  timing: 'tools/timeline/',
  sponsor: 'tools/sponsorship/',
  path: 'resources/#path',
  directory: 'resources/#directory',
  tips: 'resources/#tips',
  glossary: 'resources/#glossary',
  faq: 'resources/#faq',
  about: 'about/',
  contribute: 'about/#contribute',
};

export function legacyTarget(hash) {
  const key = String(hash || '').replace(/^#/, '');
  return Object.prototype.hasOwnProperty.call(LEGACY_HASHES, key) ? LEGACY_HASHES[key] : null;
}

// Filters on the opportunity explorer live in the address, e.g. opportunities/?type=research&elig=confirmed.
export const FILTER_DEFAULTS = { q: '', type: 'all', field: 'all', status: 'current', level: 'all', elig: 'all', sort: 'relevance' };

// The scholarships page keeps its own filters in the address the same way.
export const SCHOLARSHIP_FILTER_DEFAULTS = { q: '', citizen: '', dest: 'all', region: 'all', level: 'all', funding: 'all', status: 'all', due: 'all', check: 'all', category: 'all', sort: 'best' };

export function readFilters(search, defaults = FILTER_DEFAULTS) {
  const params = new URLSearchParams(search);
  const out = { ...defaults };
  for (const k of Object.keys(defaults)) { const v = params.get(k); if (v !== null) out[k] = k === 'q' ? v.slice(0, 200) : v; }
  return out;
}

// Only values that differ from the defaults go in the address, so the plain page has a clean URL.
export function writeFilters(filters, defaults = FILTER_DEFAULTS) {
  const params = new URLSearchParams();
  for (const [k, d] of Object.entries(defaults)) { const v = filters[k]; if (v !== undefined && v !== null && String(v).trim() !== '' && v !== d) params.set(k, k === 'q' ? String(v).trim() : v); }
  const s = params.toString();
  return s ? `?${s}` : '';
}
