"""Turn the results of an agent verification batch into verification files (scholarships/verifications/).

Input: a JSON list of {candidate, verification, check} as returned by the verify-scholarships workflow:
  - candidate: the queue entry (key, title, officialUrl, sourceUrl, source)
  - verification: one agent's reading of the official page (see the workflow schema)
  - check: an independent second agent's yes/no on the risky claims (fully funded, open, deadline,
    international eligibility), or null when no risky claim was made

A claim the second check does not confirm is downgraded, never published:
  fully funded not confirmed -> class removed; open not confirmed -> status unknown;
  deadline not confirmed -> no date, field marked conflict; eligibility not confirmed -> left for review.

Run: python3 -m scholarships.pipeline.agent_import results.json [--checked YYYY-MM-DD] [--dry-run]
"""
import argparse
import json
import os
import sys

from . import store
from .model import VERIFIED_FIELDS, validate
from .normalize import slugify, parse_date
from .publish import apply_verification, add_attribution


def _iso(s):
    import re
    return bool(re.match(r'^\d{4}-\d{2}-\d{2}$', s or ''))


def to_verification(item, checked, taken):
    c, v, chk = item['candidate'], item['verification'], item.get('check')
    notes = [v.get('notes')] if v.get('notes') else []
    if v.get('duplicateOf'):
        return {'id': v['duplicateOf'], 'key': c['key'], 'checked': checked, 'decision': 'reject', 'duplicateOf': v['duplicateOf'],
                'officialUrl': c.get('officialUrl'), 'source': c.get('source'), 'sourceUrl': c.get('sourceUrl'),
                'notes': f"Duplicate of {v['duplicateOf']}. " + ' '.join(n for n in notes if n)}
    id_ = slugify(v['title'])
    if id_ in taken: id_ = slugify(f"{v['title']} {v['organization']}")
    fields = {k: dict(v['verification'][k]) for k in VERIFIED_FIELDS}
    classes, status, deadline, decision = list(v['fundingClasses']), v['status'], v.get('deadline'), v['decision']
    if chk:
        if 'fully-funded' in classes and chk.get('fullyFundedConfirmed') is not True:
            classes.remove('fully-funded'); notes.append('Second check did not confirm "fully funded"; class removed.')
        if status == 'open' and chk.get('openConfirmed') is False:
            status = 'unknown'; fields['status'] = {'status': 'conflict', 'evidence': fields['status'].get('evidence')}
            notes.append('Second check did not confirm applications are open.')
        if deadline and chk.get('deadlineConfirmed') is False:
            notes.append(f"Deadline {deadline} not confirmed by second check" + (f" (it read {chk.get('correctedDeadline')})" if chk.get('correctedDeadline') else '') + '.')
            deadline = None; fields['deadline'] = {'status': 'conflict', 'evidence': fields['deadline'].get('evidence')}
            if status == 'open': status = 'unknown'; fields['status'] = {'status': 'pending', 'evidence': None}
        if chk.get('internationalConfirmed') is False:
            decision = 'review'; notes.append('Second check did not confirm international eligibility.')
        notes += [f'Check: {p}' for p in chk.get('problems') or []]
    funding_ok = fields['funding']['status'] == 'verified' and classes and classes != ['unverified']
    if not funding_ok:
        classes = ['unverified']
        if fields['funding']['status'] == 'verified': fields['funding'] = {'status': 'pending', 'evidence': None}
    if v.get('fetch') != 'ok' and decision == 'publish':
        decision = 'review'
    if not deadline and fields['deadline']['status'] == 'verified' and not v.get('deadlineNote'):
        fields['deadline'] = {'status': 'pending', 'evidence': None}
    if status in ('open', 'opening-soon') and fields['status']['status'] != 'verified':
        status = 'unknown'
    opens = v.get('opens')
    if opens and not _iso(opens):
        notes.append(f'Opening date given as "{opens}".'); opens = parse_date(opens)
    covers = v['covers'] if funding_ok else {k: None for k in v['covers']}
    record = {
        'title': v['title'], 'organization': v['organization'], 'category': v['category'], 'summary': v.get('summary'),
        'destination': {'countries': [x.upper() for x in v.get('countries') or []], 'label': v.get('destinationLabel')},
        'eligibility': {'international': v.get('international'),
                        'nationalities': {'include': v.get('nationalitiesInclude'), 'exclude': v.get('nationalitiesExclude'), 'regions': v.get('regions')},
                        'levels': v['levels'], 'fields': v.get('fields'), 'academic': v.get('academic'), 'language': v.get('language'),
                        'summary': v.get('eligibilitySummary'), 'exclusions': v.get('exclusions')},
        'funding': {'classes': classes, 'covers': covers, 'summary': v.get('fundingSummary') if funding_ok else None,
                    'amountText': v.get('amountText') if funding_ok else None, 'amount': v.get('amount') if funding_ok else None,
                    'currency': v.get('currency') if funding_ok else None},
        'application': {'status': status, 'recurring': v.get('recurring'), 'opens': opens, 'deadline': deadline, 'timezone': v.get('timezone'),
                        'deadlineType': v['deadlineType'], 'deadlineNote': v.get('deadlineNote'), 'cycle': v.get('cycle'),
                        'duration': v.get('duration'), 'method': v.get('method')},
        'links': {'official': v['officialUrl'], 'apply': v.get('applyUrl')},
        'sources': {'discovery': [{'source': c['source'], 'url': c.get('sourceUrl'), 'seen': checked}], 'telegram': []},
    }
    if c.get('source') == 'telegram':
        record['sources'] = {'discovery': [], 'telegram': [{'post': int(c['key'].split(':')[1]), 'date': c.get('published') or checked}]}
    return {'id': id_, 'key': c['key'], 'checked': checked, 'decision': decision, 'by': 'agent batch, second check on risky claims',
            'officialUrl': v['officialUrl'], 'rejectReason': v.get('rejectReason'),
            'record': record, 'fields': {k: f for k, f in fields.items()}, 'notes': ' '.join(n for n in notes if n) or None}


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument('results'); p.add_argument('--checked', required=True); p.add_argument('--dry-run', action='store_true')
    a = p.parse_args(argv)
    with open(a.results) as f: results = json.load(f)
    data = store.published()
    taken = {r['id'] for r in data['items']}
    by_id = {r['id']: r for r in data['items']}
    counts, attributions = {}, 0
    for item in results:
        if not item or not item.get('verification'): continue
        ver = to_verification(item, a.checked, taken)
        if ver['decision'] == 'publish':
            _, errs = apply_verification(data['items'], ver, a.checked)
            if errs:
                ver['decision'] = 'review'
                ver['notes'] = ((ver['notes'] or '') + ' Validation: ' + '; '.join(errs)).strip()
            else:
                taken.add(ver['id'])
        if ver.get('duplicateOf') and ver['duplicateOf'] in by_id:
            attributions += add_attribution(by_id[ver['duplicateOf']], ver['source'], ver['sourceUrl'], a.checked)
        reason = ver['decision'] if ver['decision'] != 'reject' else f"reject ({'duplicate' if ver.get('duplicateOf') else ver.get('rejectReason') or 'other'})"
        counts[reason] = counts.get(reason, 0) + 1
        if not a.dry_run:
            name = f"{a.checked}-{ver['key'].replace(':', '-')}.json"
            store.write_json(os.path.join(store.VERIFICATIONS, name), ver)
    if attributions and not a.dry_run:
        store.write_json(store.PUBLISHED, data)
    print(json.dumps(counts, indent=1), f'\n{attributions} attributions added to existing listings')


if __name__ == '__main__':
    main()
