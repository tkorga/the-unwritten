"""One-time migration of data/scholarships.json from schema 1 (Telegram collection, 2026-12-06) to schema 2.
Kept for the record; see docs/scholarships-audit-2026-12.md. Run: python3 -m scholarships.migrate_v1

Funding classes, coverage flags and application status for the 25 records checked on official pages were
classified by hand from the text recorded on 2026-12-06. "fully-funded" means the official page says the award
covers tuition and living costs (housing and meals, or a stipend) and does not state other costs the student
must still pay. Unchecked records keep every fact unknown; what the Telegram post claimed goes to review notes.
"""
import json
import os
import sys

from .pipeline import store
from .pipeline.model import empty_record, validate, VERIFIED_FIELDS

CHECKED = '2026-12-06'
CC = {'United States': 'US', 'United Kingdom': 'GB', 'South Africa': 'ZA', 'Kenya': 'KE', 'Canada': 'CA', 'France': 'FR', 'Qatar': 'QA', 'Ethiopia': 'ET'}
LABEL = {'UWC schools worldwide': 'UWC schools worldwide', 'Online': 'Online'}
CATEGORY = {'scholarship': 'named-scholarship', 'aid': 'university-aid'}
CATEGORY_BY_ID = {'uwc-ethiopia': 'foundation', 'ala': 'university-aid', 'aspire-leaders': 'fellowship', 'yali-east-africa': 'fellowship',
                  'new-seasons': 'foundation', 'educationusa-esp-ethiopia': 'government'}
REGION_NOTE = {'africa': 'africa'}

# id: (funding classes, covered items, status, recurring, deadline type)
T, A, S, TR, I = 'tuition', 'accommodation', 'stipend', 'travel', 'insurance'
HAND = {
 'king-morgridge': (['fully-funded'], [T, A, S, TR, I], 'recurring', True, 'fixed'),
 'richmond-scholars': (['fully-funded', 'merit'], [T, A], 'recurring', True, 'fixed'),
 'emory-woodruff': (['merit'], [], 'recurring', True, 'fixed'),
 'wlu-johnson': (['fully-funded', 'merit'], [T, A], 'recurring', True, 'fixed'),
 'rochester-handler': (['fully-funded'], [T, A], 'recurring', True, 'fixed'),
 'wesleyan-african-scholars': (['fully-funded', 'need-based'], [T, A, TR], 'unknown', True, 'varies'),
 'mastercard-uct': (['unverified'], [], 'recurring', True, 'fixed'),
 'mastercard-mcgill': (['unverified'], [], 'recurring', True, 'unknown'),
 'mastercard-usiu': (['fully-funded'], [T, A, S, TR, I], 'recurring', True, 'unknown'),
 'mastercard-cambridge': (['fully-funded'], [T, S, TR, I], 'open', True, 'varies'),
 'mastercard-sciencespo': (['need-based'], [], 'open', True, 'fixed'),
 'ala': (['need-based'], [], 'open', True, 'fixed'),
 'aspire-leaders': (['unverified'], [], 'open', True, 'fixed'),
 'centre-lincoln': (['fully-funded', 'merit'], [T, A], 'recurring', True, 'fixed'),
 'clark-presidential': (['full-tuition', 'merit'], [T, A], 'unknown', True, 'varies'),
 'siu-assistantships': (['full-tuition', 'stipend'], [T, S], 'unknown', True, 'varies'),
 'uindy-merit': (['merit', 'partial-tuition'], [], 'unknown', True, 'none'),
 'indiana-tech-aid': (['merit', 'partial-tuition', 'full-tuition'], [], 'open', True, 'fixed'),
 'anderson-merit': (['merit', 'partial-tuition'], [], 'unknown', True, 'none'),
 'georgetown-qatar': (['need-based'], [], 'open', True, 'fixed'),
 'berea': (['fully-funded'], [T, A], 'recurring', True, 'fixed'),
 'deep-springs': (['fully-funded'], [T, A], 'unknown', True, 'none'),
 'curtis': (['full-tuition', 'need-based'], [T], 'unknown', True, 'none'),
 'miami-stamps': (['fully-funded', 'merit'], [T, A, I], 'recurring', True, 'fixed'),
 'reed-intl': (['need-based'], [], 'unknown', True, 'none'),
}
# Free programs with no money attached: described in our own words, not as funding.
SUMMARY = {'aspire-leaders': 'A free online leadership program for university students and recent graduates.'}
CYCLE = {'wlu-johnson': 'Fall 2027 entry', 'mastercard-uct': '2027 intake', 'mastercard-cambridge': '2027–28', 'mastercard-sciencespo': '2027 entry',
         'ala': '2027 intake', 'aspire-leaders': '2027 cohort', 'indiana-tech-aid': 'Fall 2027 entry', 'georgetown-qatar': 'Fall 2027 entry'}


def convert(old):
    r = empty_record(old['id'], old['name'], old['provider'], CHECKED)
    r['created'] = min(t['date'] for t in old['telegram'])
    r['category'] = CATEGORY_BY_ID.get(old['id']) or ('foundation' if old['id'].startswith('mastercard-') else CATEGORY[old['kind']])
    code = CC.get(old['studyCountry'])
    r['destination'] = {'countries': [code] if code else [], 'label': None if code else LABEL.get(old['studyCountry'], old['studyCountry'])}
    r['eligibility']['levels'] = old['levels'] or ['short-program']
    r['links']['official'] = old['officialUrl']
    r['sources']['telegram'] = old['telegram']
    if 'women' in old['openTo']['groups']: r['tags'] = ['womens-college']
    ver = old['verification']['status'] == 'verified'
    if not ver:
        r['review']['notes'] = f"As shared on Telegram: {old['coverage']['text']}. Not yet checked on the official page."
        if r['links']['official']:
            r['verification']['fields']['officialUrl'] = {'status': 'pending', 'checked': None, 'evidence': None}
        return r
    classes, covers, status, recurring, dtype = HAND[old['id']]
    ev = {'url': old['officialUrl'], 'quote': old['verification'].get('quote')}
    r['eligibility'].update(international=True, summary=old['openTo']['text'])
    if 'africa' in old['openTo']['groups']: r['eligibility']['nationalities']['regions'] = ['africa']
    r['funding'].update(classes=classes, summary=old['coverage']['text'], amountText=old['coverage'].get('amounts'))
    for c in covers: r['funding']['covers'][c] = True
    r['summary'] = SUMMARY.get(old['id'])
    ap = r['application']
    ap.update(status=status, recurring=recurring, deadlineType=dtype, deadline=old['deadline']['date'], deadlineNote=old['deadline']['note'], cycle=CYCLE.get(old['id']))
    if ap['deadline'] and ap['deadline'] < CHECKED and status == 'open': ap['status'] = 'recurring'
    f = r['verification']['fields']
    for name in ('officialUrl', 'eligibility', 'levels'):
        f[name] = {'status': 'verified', 'checked': CHECKED, 'evidence': ev}
    if r['eligibility']['nationalities']['regions']:
        f['nationalities'] = {'status': 'verified', 'checked': CHECKED, 'evidence': ev}
    if classes != ['unverified']:
        f['funding'] = {'status': 'verified', 'checked': CHECKED, 'evidence': {'url': old['officialUrl'], 'quote': None}}
    if ap['deadline'] or ap['deadlineNote']:
        past = ap['deadline'] and ap['deadline'] < CHECKED
        f['deadline'] = {'status': 'previously-verified' if past else 'verified', 'checked': CHECKED, 'evidence': {'url': old['officialUrl'], 'quote': None}}
    if status != 'unknown':
        f['status'] = {'status': 'verified', 'checked': CHECKED, 'evidence': {'url': old['officialUrl'], 'quote': None}}
    r['verification']['lastVerified'] = CHECKED
    r['review']['notes'] = old['verification'].get('notes')
    return r


def main():
    old = store.read_json(store.PUBLISHED)
    if old.get('schema') != 1: sys.exit('data/scholarships.json is not schema 1; nothing to migrate')
    items = [convert(o) for o in old['items']]
    bad = {r['id']: validate(r) for r in items}
    bad = {k: v for k, v in bad.items() if v}
    if bad:
        for k, v in bad.items(): print(k, v)
        sys.exit('migration produced invalid records; nothing written')
    data = {'schema': 2, 'updated': CHECKED, 'about': old['about'] + ' Schema 2: see docs/data-schema.md.', 'items': sorted(items, key=lambda r: r['id'])}
    store.write_json(store.PUBLISHED, data)
    print(f'Migrated {len(items)} records ({sum(1 for r in items if r["verification"]["lastVerified"])} with verified fields).')


if __name__ == '__main__':
    main()
