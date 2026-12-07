"""Normalization: countries, academic levels, funding words, dates and names."""
import re
import unicodedata
from datetime import date

# Country names as they appear in sources -> ISO 3166 alpha-2. Extend as sources add names.
COUNTRIES = {
    'united states': 'US', 'usa': 'US', 'u.s.': 'US', 'us': 'US', 'america': 'US', 'united kingdom': 'GB', 'uk': 'GB', 'england': 'GB',
    'scotland': 'GB', 'wales': 'GB', 'germany': 'DE', 'france': 'FR', 'sweden': 'SE', 'netherlands': 'NL', 'holland': 'NL',
    'switzerland': 'CH', 'italy': 'IT', 'hungary': 'HU', 'turkey': 'TR', 'türkiye': 'TR', 'turkiye': 'TR', 'australia': 'AU',
    'new zealand': 'NZ', 'japan': 'JP', 'south korea': 'KR', 'korea': 'KR', 'china': 'CN', 'singapore': 'SG',
    'united arab emirates': 'AE', 'uae': 'AE', 'qatar': 'QA', 'saudi arabia': 'SA', 'canada': 'CA', 'ireland': 'IE',
    'belgium': 'BE', 'austria': 'AT', 'spain': 'ES', 'portugal': 'PT', 'denmark': 'DK', 'norway': 'NO', 'finland': 'FI',
    'poland': 'PL', 'czech republic': 'CZ', 'czechia': 'CZ', 'south africa': 'ZA', 'kenya': 'KE', 'ethiopia': 'ET',
    'nigeria': 'NG', 'ghana': 'GH', 'rwanda': 'RW', 'uganda': 'UG', 'tanzania': 'TZ', 'egypt': 'EG', 'morocco': 'MA',
    'taiwan': 'TW', 'hong kong': 'HK', 'malaysia': 'MY', 'thailand': 'TH', 'india': 'IN', 'israel': 'IL', 'brunei': 'BN',
    'mauritius': 'MU', 'botswana': 'BW', 'senegal': 'SN', 'estonia': 'EE', 'lithuania': 'LT', 'latvia': 'LV', 'greece': 'GR',
    'romania': 'RO', 'slovenia': 'SI', 'slovakia': 'SK', 'croatia': 'HR', 'luxembourg': 'LU', 'iceland': 'IS', 'cyprus': 'CY', 'malta': 'MT',
}
COUNTRY_NAMES = {'US': 'United States', 'GB': 'United Kingdom', 'DE': 'Germany', 'FR': 'France', 'SE': 'Sweden', 'NL': 'Netherlands',
                 'CH': 'Switzerland', 'IT': 'Italy', 'HU': 'Hungary', 'TR': 'Türkiye', 'AU': 'Australia', 'NZ': 'New Zealand',
                 'JP': 'Japan', 'KR': 'South Korea', 'CN': 'China', 'SG': 'Singapore', 'AE': 'United Arab Emirates', 'QA': 'Qatar',
                 'SA': 'Saudi Arabia', 'CA': 'Canada', 'ZA': 'South Africa', 'KE': 'Kenya', 'ET': 'Ethiopia'}

# Patterns in titles or text -> academic levels.
LEVEL_PATTERNS = [
    ('postdoc', r'post-?doc'), ('phd', r'\bph\.?d\b|doctoral|doctorate'), ('masters', r"\bmaster'?s?\b|\bmsc\b|\bma\b|\bmba\b|\bllm\b|postgraduate taught"),
    ('undergraduate', r'undergrad|bachelor|first[- ]year|freshman'), ('high-school', r'high school|secondary school|\bib diploma'),
    ('exchange', r'\bexchange\b'), ('short-program', r'summer school|short course|short-term'),
]

FUNDING_PATTERNS = [
    ('fully-funded', r'fully[- ]funded|full[- ]ride|full cost of attendance'), ('full-tuition', r'full[- ]tuition|tuition[- ]free|tuition waiver'),
    ('partial-tuition', r'partial(ly)? (tuition|funded)'), ('need-based', r'need[- ]based'), ('merit', r'\bmerit\b'),
    ('stipend', r'stipend|living allowance|monthly allowance'), ('travel', r'airfare|travel (grant|allowance)|return flight'),
    ('research', r'research (grant|funding)'),
]


def country_code(name):
    if not name: return None
    key = re.sub(r'\s+', ' ', name.strip().lower().replace('the ', ''))
    return COUNTRIES.get(key)


def levels_from_text(text):
    t = (text or '').lower()
    return [lvl for lvl, pat in LEVEL_PATTERNS if re.search(pat, t)]


def funding_hints(text):
    """Funding words found in source text. Hints only: never published without verification."""
    t = (text or '').lower()
    return [f for f, pat in FUNDING_PATTERNS if re.search(pat, t)]


MONTHS = {m: i for i, m in enumerate(['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september',
                                       'october', 'november', 'december'], 1)}
MONTHS.update({k[:3]: v for k, v in list(MONTHS.items())})
MONTHS['sept'] = 9


def parse_date(text, default_year=None):
    """Parse '15 January 2027', 'January 15, 2027', '2027-01-15', '15/01/2027' (day first). Returns ISO or None.
    A date without a year returns None unless default_year is given: a year is never guessed."""
    if not text: return None
    s = text.strip().lower().replace(',', ' ')
    s = re.sub(r'(\d)(st|nd|rd|th)\b', r'\1', s)
    m = re.search(r'\b(\d{4})-(\d{1,2})-(\d{1,2})\b', s)
    if m: return _iso(int(m[1]), int(m[2]), int(m[3]))
    m = re.search(r'\b(\d{1,2})/(\d{1,2})/(\d{4})\b', s)
    if m: return _iso(int(m[3]), int(m[2]), int(m[1]))
    mon = r'(' + '|'.join(sorted(MONTHS, key=len, reverse=True)) + r')\.?'
    m = re.search(r'\b(\d{1,2})\s+' + mon + r'(?:\s+(\d{4}))?', s)
    if m: return _iso(int(m[3]) if m[3] else default_year, MONTHS[m[2]], int(m[1]))
    m = re.search(mon + r'\s+(\d{1,2})(?:\s+(\d{4}))?\b', s)
    if m: return _iso(int(m[3]) if m[3] else default_year, MONTHS[m[1]], int(m[2]))
    return None


def _iso(y, mth, d):
    if not y: return None
    try: return date(y, mth, d).isoformat()
    except ValueError: return None


def deadline_from_text(text):
    """Find 'Deadline: ...' style sentences in source text and parse the date (with an explicit year only)."""
    m = re.search(r'(?:application\s+)?deadline[s]?\s*(?:is|:|–|-)?\s*([^\n.;]{4,60})', text or '', re.I)
    return parse_date(m.group(1)) if m else None


STOP = {'the', 'of', 'for', 'and', 'in', 'at', 'to', 'a', 'an', 'program', 'programme', 'scholarship', 'scholarships',
        'international', 'students', 'student', 'fully', 'funded', 'award', 'awards'}


def norm_text(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'\b(19|20)\d{2}(/\d{2,4})?\b', ' ', s)  # cycle years
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def name_tokens(s):
    return {w for w in norm_text(s).split() if w not in STOP and len(w) > 1}


def slugify(s, maxlen=80):
    s = norm_text(s).replace(' ', '-')
    return s[:maxlen].rstrip('-') or 'scholarship'


def norm_url(u):
    """Comparable form of a URL: lower-case host without www, no scheme, query or trailing slash."""
    if not u: return None
    m = re.match(r'^\s*(?:https?://)?(?:www\d?\.)?([^/?#\s]+)([^?#\s]*)', u, re.I)
    if not m: return None
    return (m[1].lower() + m[2].rstrip('/')).lower()


def host(u):
    n = norm_url(u)
    return n.split('/')[0] if n else None
