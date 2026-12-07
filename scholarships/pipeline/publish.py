"""Review queue, verification merge and publication.

Who may change what:
  - discovery (automatic): adds candidates to the review queue and adds attribution to existing records. Nothing else.
  - expire / checks (automatic): move a passed deadline to recurring or closed, record link and page-change checks.
  - verifications (agents or editors): the only way facts, amounts, dates and "open" status reach a published record.
A field marked verified is never overwritten by an automatic job; a newer verification file replaces it.
"""
import copy
import os
from datetime import date

from . import store
from .dedupe import match
from .model import VERIFIED_FIELDS, empty_record, validate, is_verified
from .normalize import slugify, norm_url


def build_queue(records, candidate_sets, rejected, today):
    """Match every candidate against published records. Returns (queue, attributions) where attributions
    are (record_id, source_id, url, seen) to add to existing records."""
    rejected_urls = {norm_url(r.get('officialUrl')) for r in rejected if r.get('officialUrl')}
    rejected_keys = {r.get('key') for r in rejected}
    queue, attributions, seen_keys = [], [], set()
    telegram_posts = {t['post'] for r in records for t in r['sources'].get('telegram', [])}
    for source_id, cands in candidate_sets.items():
        for c in cands:
            if c['key'] in seen_keys or c['key'] in rejected_keys: continue
            seen_keys.add(c['key'])
            if c.get('officialUrl') and norm_url(c['officialUrl']) in rejected_urls: continue
            if c.get('post') and c['post'] in telegram_posts:
                continue  # this Telegram post is already the source of a published record
            kind, hit = match(c, records)
            if kind == 'same':
                attributions.append((hit['id'], source_id, c.get('sourceUrl'), c.get('seen') or today))
                continue
            # candidates found by several sources become one queue entry
            twin = next((q for q in queue if match(c, [q['candidate']])[0] == 'same'), None)
            if twin:
                twin['alsoSeenIn'].append({'source': source_id, 'url': c.get('sourceUrl')})
                continue
            queue.append({'key': c['key'], 'source': source_id, 'candidate': c, 'alsoSeenIn': [],
                          'possibleDuplicates': [r['id'] for r in hit] if kind == 'review' else [],
                          'reason': 'possible duplicate' if kind == 'review' else 'new', 'queued': today})
    return queue, attributions


def add_attribution(rec, source_id, url, seen):
    if source_id == 'telegram': return False
    if any(d['source'] == source_id and d.get('url') == url for d in rec['sources']['discovery']): return False
    rec['sources']['discovery'].append({'source': source_id, 'url': url, 'seen': seen})
    return True


def apply_verification(records, v, today):
    """Merge one verification file into the records. Returns (record, problems)."""
    by_id = {r['id']: r for r in records}
    rec = by_id.get(v['id'])
    if rec is None:
        rec = empty_record(v['id'], v['record'].get('title'), v['record'].get('organization'), today)
        rec['created'] = v.get('checked') or today
    new = copy.deepcopy(rec)
    for section, value in v.get('record', {}).items():
        if isinstance(value, dict) and isinstance(new.get(section), dict):
            _deep_set(new[section], value)
        else:
            new[section] = value
    for name, f in (v.get('fields') or {}).items():
        if name not in VERIFIED_FIELDS: continue
        new['verification']['fields'][name] = {'status': f.get('status', 'verified'), 'checked': f.get('checked') or v['checked'],
                                               'evidence': f.get('evidence')}
    if any(is_verified(new, n) for n in VERIFIED_FIELDS):
        new['verification']['lastVerified'] = max(f['checked'] for f in new['verification']['fields'].values() if f.get('checked'))
    new['modified'] = today
    problems = validate(new)
    return new, problems


def _deep_set(target, value):
    for k, v in value.items():
        if isinstance(v, dict) and isinstance(target.get(k), dict): _deep_set(target[k], v)
        else: target[k] = v


def publish(today=None, dry_run=False):
    """Apply every verification file with decision 'publish'. Invalid results are reported, not published."""
    today = today or date.today().isoformat()
    data = store.published()
    records = data['items']
    applied, problems, rejected = [], {}, store.read_json(os.path.join(store.BASE, 'review', 'rejected.json'), [])
    for name in sorted(os.listdir(store.VERIFICATIONS)) if os.path.isdir(store.VERIFICATIONS) else []:
        if not name.endswith('.json'): continue
        v = store.read_json(os.path.join(store.VERIFICATIONS, name))
        if v.get('applied'): continue
        if v.get('decision') == 'reject':
            rejected.append({'key': v.get('key'), 'id': v['id'], 'officialUrl': v.get('officialUrl'), 'reason': v.get('notes'), 'date': v['checked']})
            applied.append((name, 'rejected'))
            continue
        if v.get('decision') != 'publish': continue
        rec, errs = apply_verification(records, v, today)
        if errs:
            problems[v['id']] = errs
            continue
        records[:] = [r for r in records if r['id'] != rec['id']] + [rec]
        applied.append((name, 'published'))
    records.sort(key=lambda r: r['id'])
    data.update(schema=2, updated=today, items=records)
    if not dry_run:
        store.write_json(store.PUBLISHED, data, check=_check_all)
        store.write_json(os.path.join(store.BASE, 'review', 'rejected.json'), rejected)
        for name, _ in applied:
            p = os.path.join(store.VERIFICATIONS, name)
            v = store.read_json(p); v['applied'] = today
            store.write_json(p, v)
    return applied, problems


def _check_all(data):
    ids = [r['id'] for r in data['items']]
    if len(ids) != len(set(ids)): raise ValueError('duplicate ids in published data')
    bad = {r['id']: validate(r) for r in data['items']}
    bad = {k: v for k, v in bad.items() if v}
    if bad: raise ValueError(f'invalid records, nothing written: {bad}')


def new_id(title, organization, taken):
    base = slugify(title)
    if base in taken: base = slugify(f'{title} {organization or ""}')
    i, out = 2, base
    while out in taken:
        out = f'{base}-{i}'; i += 1
    return out
