"""Scholarship record (schema v2) and the rules a record must meet before it is published.

One record per scholarship. Unknown facts are null; nothing is filled in to complete the schema.
Verification is per field: a deadline can be verified while living costs are not.
The same shape can move to a database table later (one row per record, JSON columns for lists).
"""
import re
from datetime import date

SCHEMA_VERSION = 2

LEVELS = ('high-school', 'undergraduate', 'masters', 'phd', 'postdoc', 'exchange', 'short-program')
FUNDING = ('fully-funded', 'full-tuition', 'partial-tuition', 'need-based', 'merit', 'stipend', 'travel', 'research', 'unverified')
CATEGORIES = ('named-scholarship', 'university-aid', 'government', 'foundation', 'funded-degree', 'exchange', 'research', 'fellowship')
STATUS = ('open', 'opening-soon', 'recurring', 'closed', 'archived', 'unknown')
DEADLINE_TYPES = ('fixed', 'rolling', 'varies', 'none', 'unknown')
FIELD_STATUS = ('verified', 'previously-verified', 'pending', 'conflict')
VERIFIED_FIELDS = ('officialUrl', 'eligibility', 'nationalities', 'levels', 'funding', 'deadline', 'status')
COVERS = ('tuition', 'stipend', 'accommodation', 'travel', 'insurance')
REGIONS = ('africa', 'asia', 'latin-america', 'caribbean', 'middle-east', 'europe', 'oceania', 'north-america', 'developing', 'commonwealth', 'worldwide')

ISO_DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
ISO2 = re.compile(r'^[A-Z]{2}$')
SLUG = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
HTTPS = re.compile(r'^https://[^\s]+$')


def empty_record(id_, title, organization, today):
    """A new record with every fact unknown."""
    return {
        'id': id_, 'slug': id_, 'title': title, 'organization': organization, 'category': None, 'summary': None,
        'destination': {'countries': [], 'label': None},
        'eligibility': {'international': None, 'nationalities': {'include': None, 'exclude': None, 'regions': None},
                        'levels': [], 'fields': None, 'academic': None, 'language': None, 'financialNeed': None,
                        'summary': None, 'exclusions': None},
        'funding': {'classes': ['unverified'], 'amount': None, 'currency': None, 'amountText': None,
                    'covers': {k: None for k in COVERS}, 'summary': None},
        'application': {'status': 'unknown', 'recurring': None, 'opens': None, 'deadline': None, 'timezone': None,
                        'deadlineType': 'unknown', 'deadlineNote': None, 'cycle': None, 'duration': None,
                        'requirements': None, 'method': None, 'fee': None},
        'links': {'official': None, 'apply': None},
        'sources': {'discovery': [], 'telegram': []},
        'verification': {'fields': {f: {'status': 'pending', 'checked': None, 'evidence': None} for f in VERIFIED_FIELDS},
                         'lastVerified': None},
        'created': today, 'modified': today,
        'review': {'notes': None},
    }


def field_status(rec, name):
    return rec.get('verification', {}).get('fields', {}).get(name, {}).get('status', 'pending')


def is_verified(rec, name):
    return field_status(rec, name) == 'verified'


def validate(rec):
    """Return a list of problems; an empty list means the record can be published."""
    e = []
    def need(cond, msg):
        if not cond: e.append(msg)
    need(isinstance(rec.get('id'), str) and SLUG.match(rec['id']), 'id must be a slug')
    need(rec.get('slug') == rec.get('id'), 'slug must equal id (stable URLs)')
    need(bool(rec.get('title')) and bool(rec.get('organization')), 'title and organization are required')
    need(rec.get('category') in CATEGORIES, f"category must be one of {CATEGORIES}")
    dest = rec.get('destination', {})
    need(all(ISO2.match(c) for c in dest.get('countries', [])), 'destination countries must be ISO 3166 alpha-2 codes')
    need(bool(dest.get('countries')) or bool(dest.get('label')), 'destination needs countries or a label (e.g. Online)')
    el = rec.get('eligibility', {})
    need(el.get('levels') and all(l in LEVELS for l in el['levels']), f'eligibility.levels must use {LEVELS}')
    nat = el.get('nationalities', {})
    for k in ('include', 'exclude'):
        need(nat.get(k) is None or all(ISO2.match(c) for c in nat[k]), f'nationalities.{k} must be ISO codes or null')
    need(nat.get('regions') is None or all(r in REGIONS for r in nat['regions']), f'nationalities.regions must use {REGIONS}')
    fu = rec.get('funding', {})
    need(fu.get('classes') and all(c in FUNDING for c in fu['classes']), f'funding.classes must use {FUNDING}')
    need(set(fu.get('covers', {})) == set(COVERS), 'funding.covers must list every coverage flag')
    ap = rec.get('application', {})
    need(ap.get('status') in STATUS, f'application.status must be one of {STATUS}')
    need(ap.get('deadlineType') in DEADLINE_TYPES, f'application.deadlineType must be one of {DEADLINE_TYPES}')
    for k in ('opens', 'deadline'):
        need(ap.get(k) is None or ISO_DATE.match(ap[k]), f'application.{k} must be YYYY-MM-DD or null')
    links = rec.get('links', {})
    for k in ('official', 'apply'):
        need(links.get(k) is None or HTTPS.match(links[k]) or links[k].startswith('http://'), f'links.{k} must be a URL or null')
    fields = rec.get('verification', {}).get('fields', {})
    need(set(fields) == set(VERIFIED_FIELDS), 'verification.fields must list every verified field')
    for name, f in fields.items():
        need(f.get('status') in FIELD_STATUS, f'verification.{name}.status invalid')
        if f.get('status') in ('verified', 'previously-verified'):
            need(f.get('checked') and ISO_DATE.match(f['checked']), f'verification.{name} needs a checked date')
    # Publication rules: no unchecked amounts, dates or "fully funded" claims.
    if not is_verified(rec, 'funding') and field_status(rec, 'funding') != 'previously-verified':
        need(fu.get('classes') == ['unverified'], 'funding classes need verified funding (otherwise ["unverified"])')
        need(fu.get('amount') is None and fu.get('amountText') is None, 'amounts need verified funding')
    if 'fully-funded' in (fu.get('classes') or []):
        c = fu.get('covers', {})
        need(c.get('tuition') is True and (c.get('accommodation') is True or c.get('stipend') is True),
             'fully-funded needs tuition and living costs (accommodation or stipend) confirmed')
    if ap.get('deadline'):
        need(field_status(rec, 'deadline') in ('verified', 'previously-verified'), 'a deadline date needs a verified deadline')
    if ap.get('status') in ('open', 'opening-soon'):
        need(is_verified(rec, 'status'), 'open or opening-soon needs a verified status')
    need(bool(rec.get('sources', {}).get('discovery') or rec.get('sources', {}).get('telegram')), 'record needs at least one source')
    for k in ('created', 'modified'):
        need(isinstance(rec.get(k), str) and ISO_DATE.match(rec[k]), f'{k} must be YYYY-MM-DD')
    return e


def today_iso(d=None):
    return (d or date.today()).isoformat()
