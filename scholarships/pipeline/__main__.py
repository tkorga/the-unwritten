"""Command line for the scholarship pipeline. Run from the repository root:

  python3 -m scholarships.pipeline discover [--source ID] [--due] [--dry-run]   collect candidates (adapters)
  python3 -m scholarships.pipeline queue [--dry-run]                             match candidates, build the review queue
  python3 -m scholarships.pipeline publish [--dry-run]                           apply verification files
  python3 -m scholarships.pipeline expire [--dry-run]                            passed deadlines -> recurring/closed
  python3 -m scholarships.pipeline check-links [--limit N] [--dry-run]           official links and page changes
  python3 -m scholarships.pipeline duplicates                                    possible duplicates among published records
  python3 -m scholarships.pipeline validate                                      check every published record
  python3 -m scholarships.pipeline report                                        write scholarships/reports/latest.md
  python3 -m scholarships.pipeline export --what queue|published --out FILE.csv  spreadsheet export

A failing source is logged and skipped; its earlier candidates and every published record stay as they were.
"""
import argparse
import csv
import importlib
import json
import os
import sys
import traceback
from datetime import date, timedelta

from . import store
from .http import Fetcher, Blocked
from .model import validate
from .dedupe import find_duplicates
from .publish import build_queue, add_attribution, publish
from .checks import expire, check_links, reverify_due

def load_adapter(name):
    return importlib.import_module(f'.adapters.{name}', __package__)


SCHEDULE_DAYS = {'daily': 1, 'weekly': 7, 'monthly': 30}


def is_due(source, st, today):
    days = SCHEDULE_DAYS.get(source.get('schedule'))
    if not days or source.get('access') != 'adapter': return False
    last = st['sources'].get(source['id'], {}).get('lastRun')
    return not last or date.fromisoformat(last) + timedelta(days=days) <= date.fromisoformat(today)


def cmd_discover(args, today):
    st = store.state()
    log = []
    for src in store.sources():
        if args.source and src['id'] != args.source: continue
        if src.get('access') != 'adapter':
            if args.source: log.append(f"{src['id']}: access is '{src.get('access')}', no automatic collection")
            continue
        if args.due and not is_due(src, st, today): continue
        prev = store.candidates(src['id'])
        sst = st['sources'].setdefault(src['id'], {})
        fetcher = Fetcher(store.CACHE, min_interval=src.get('minIntervalSeconds', 2))
        try:
            mod = load_adapter(src['adapter'])
            since = sst.get('lastPost') if src['adapter'] == 'telegram' else (sst.get('lastRun') or src.get('initialSince'))
            found = mod.discover(fetcher, src, since, today)
        except Blocked as err:
            sst.update(lastError=f'blocked: {err}', lastErrorAt=today)
            log.append(f"{src['id']}: BLOCKED ({err}); kept {len(prev['items'])} earlier candidates")
            continue
        except Exception as err:
            sst.update(lastError=f'{type(err).__name__}: {err}', lastErrorAt=today)
            log.append(f"{src['id']}: FAILED ({type(err).__name__}: {err}); kept {len(prev['items'])} earlier candidates")
            if args.verbose: traceback.print_exc()
            continue
        known = {c['key'] for c in prev['items']}
        new = [c for c in found if c['key'] not in known]
        prev['items'] += new
        prev['lastRun'] = today
        sst.update(lastRun=today, lastError=None, found=len(found), new=len(new))
        if src['adapter'] == 'telegram' and found: sst['lastPost'] = max(c['post'] for c in found)
        log.append(f"{src['id']}: {len(found)} found, {len(new)} new (total {len(prev['items'])})")
        if not args.dry_run: store.write_json(os.path.join(store.CANDIDATES, f"{src['id']}.json"), prev)
    if not args.dry_run: store.write_json(store.STATE, st)
    print('\n'.join(log) or 'Nothing due.')


def cmd_queue(args, today):
    data = store.published()
    sets = {s['id']: store.candidates(s['id'])['items'] for s in store.sources()}
    rejected = store.read_json(os.path.join(store.BASE, 'review', 'rejected.json'), [])
    queue, attributions = build_queue(data['items'], sets, rejected, today)
    # Candidates an agent already checked but left for a person: keep them out of the next agent batch.
    held = {}
    if os.path.isdir(store.VERIFICATIONS):
        for name in os.listdir(store.VERIFICATIONS):
            v = store.read_json(os.path.join(store.VERIFICATIONS, name))
            if v.get('decision') == 'review': held[v.get('key')] = v.get('notes')
    for q in queue:
        if q['key'] in held: q.update(reason='needs a person', notes=held[q['key']])
    by_id = {r['id']: r for r in data['items']}
    added = sum(add_attribution(by_id[i], s, u, d) for i, s, u, d in attributions)
    print(f'{len(queue)} candidates to review ({sum(q["reason"] == "possible duplicate" for q in queue)} possible duplicates, '
          f'{sum(q["reason"] == "needs a person" for q in queue)} need a person); '
          f'{len(attributions)} matched published records ({added} new attributions)')
    if not args.dry_run:
        store.write_json(store.REVIEW, {'built': today, 'items': queue})
        if added: store.write_json(store.PUBLISHED, data, check=_valid)


def _valid(data):
    bad = {r['id']: validate(r) for r in data['items']}
    bad = {k: v for k, v in bad.items() if v}
    if bad: raise ValueError(f'invalid records: {bad}')


def cmd_publish(args, today):
    applied, problems = publish(today, dry_run=args.dry_run)
    for name, what in applied: print(f'{what}: {name}')
    for i, errs in problems.items(): print(f'NOT published {i}: ' + '; '.join(errs))
    if problems: sys.exit(1)


def cmd_expire(args, today):
    data = store.published()
    changed = expire(data['items'], today)
    print(f'{len(changed)} deadlines passed: ' + ', '.join(changed) if changed else 'No deadlines passed.')
    if changed and not args.dry_run:
        data['updated'] = today
        store.write_json(store.PUBLISHED, data, check=_valid)


def cmd_check_links(args, today):
    data = store.published()
    res = check_links(data['items'], Fetcher(store.CACHE, min_interval=2), today, limit=args.limit)
    for i, link, changed in res:
        if link != 'ok' or changed: print(f'{i}: {link}{" (page changed)" if changed else ""}')
    print(f'{len(res)} links checked.')
    if not args.dry_run: store.write_json(store.PUBLISHED, data, check=_valid)


def cmd_duplicates(args, today):
    pairs = find_duplicates(store.published()['items'])
    for kind, a, b in pairs: print(f'{kind}: {a} <> {b}')
    print(f'{len(pairs)} possible duplicate pairs.')


def cmd_validate(args, today):
    bad = {r['id']: validate(r) for r in store.published()['items']}
    bad = {k: v for k, v in bad.items() if v}
    for k, v in bad.items(): print(f'{k}: ' + '; '.join(v))
    print('All records valid.' if not bad else f'{len(bad)} invalid records.')
    if bad: sys.exit(1)


BROKEN_LINK = ('http-404', 'http-410')  # the site says the page does not exist


def link_problems(items):
    """Split failed link checks into pages that are gone and pages a person must open in a browser.
    Many sites refuse automated visitors (403, challenge pages, odd codes such as 202/405/406), so those
    are not counted as broken."""
    broken, browser = [], []
    for r in items:
        link = r.get('checks', {}).get('link')
        if link in (None, 'ok'):
            continue
        (broken if link in BROKEN_LINK else browser).append((r['id'], link))
    return broken, browser


def stats(items, today):
    st = lambda k: sum(1 for r in items if r['application']['status'] == k)
    fully = sum(1 for r in items if 'fully-funded' in r['funding']['classes'])
    return {
        'published': len(items),
        'verified (any field)': sum(1 for r in items if r['verification'].get('lastVerified')),
        'international eligibility verified': sum(1 for r in items if r['verification']['fields']['eligibility']['status'] == 'verified'),
        'open': st('open'), 'opening soon': st('opening-soon'), 'recurring, next cycle unannounced': st('recurring'),
        'closed': st('closed'), 'archived': st('archived'), 'status unknown': st('unknown'), 'fully funded (verified)': fully,
        're-verification due': len(reverify_due(items, today)),
        'broken links (page not found)': len(link_problems(items)[0]),
        'links to check in a browser (site refused the checker)': len(link_problems(items)[1]),
    }


def cmd_report(args, today):
    items = store.published()['items']
    st = store.state()
    queue = store.read_json(store.REVIEW, {'items': []})['items']
    rejected = store.read_json(os.path.join(store.BASE, 'review', 'rejected.json'), [])
    lines = [f'# Scholarship pipeline report, {today}', '', '## Published data', '']
    lines += [f'- {k}: {v}' for k, v in stats(items, today).items()]
    broken, browser = link_problems(items)
    if broken or browser:
        lines += ['', '## Links', '']
        if broken:
            lines += ['Broken (fix or archive):', ''] + [f'- {i} ({why})' for i, why in broken] + ['']
        if browser:
            lines += ['Check in a browser (usually fine; the site blocks automated visitors):', '']
            lines += [f'- {i} ({why})' for i, why in browser]
    lines += ['', '## Sources', '', '| Source | Access | Last run | Found | New | Candidates kept | Last error |', '|---|---|---|---|---|---|---|']
    for s in store.sources():
        ss = st['sources'].get(s['id'], {})
        lines.append(f"| {s['name']} | {s['access']} | {ss.get('lastRun') or '—'} | {ss.get('found', '—')} | {ss.get('new', '—')} | "
                     f"{len(store.candidates(s['id'])['items'])} | {ss.get('lastError') or ''} |")
    lines += ['', '## Review', '', f'- In the review queue: {len(queue)}', f'- Possible duplicates in the queue: {sum(q["reason"] != "new" for q in queue)}',
              f'- Rejected so far: {len(rejected)}', f'- Possible duplicate pairs among published records: {len(find_duplicates(items))}']
    os.makedirs(store.REPORTS, exist_ok=True)
    with open(os.path.join(store.REPORTS, 'latest.md'), 'w') as f: f.write('\n'.join(lines) + '\n')
    print('\n'.join(lines))


def cmd_export(args, today):
    if args.what == 'queue':
        rows = [{'key': q['key'], 'source': q['source'], 'reason': q['reason'], 'title': q['candidate']['title'],
                 'officialUrl': q['candidate'].get('officialUrl') or '', 'sourceUrl': q['candidate'].get('sourceUrl') or '',
                 'levels': ' '.join(q['candidate'].get('levels', [])), 'countries': ' '.join(q['candidate'].get('countries', [])),
                 'deadlineHint': q['candidate'].get('deadlineHint') or ''} for q in store.read_json(store.REVIEW, {'items': []})['items']]
    else:
        rows = [{'id': r['id'], 'title': r['title'], 'organization': r['organization'], 'category': r['category'],
                 'countries': ' '.join(r['destination']['countries']), 'levels': ' '.join(r['eligibility']['levels']),
                 'funding': ' '.join(r['funding']['classes']), 'status': r['application']['status'], 'deadline': r['application']['deadline'] or '',
                 'official': r['links']['official'] or '', 'lastVerified': r['verification']['lastVerified'] or ''} for r in store.published()['items']]
    with open(args.out, 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]) if rows else ['empty'])
        w.writeheader(); w.writerows(rows)
    print(f'{len(rows)} rows -> {args.out}')


def main(argv=None):
    p = argparse.ArgumentParser(prog='python3 -m scholarships.pipeline', description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--today', default=date.today().isoformat(), help='run as if today were this date (YYYY-MM-DD)')
    p.add_argument('--verbose', action='store_true')
    sub = p.add_subparsers(dest='cmd', required=True)
    for name in ('discover', 'queue', 'publish', 'expire', 'check-links', 'duplicates', 'validate', 'report', 'export'):
        sp = sub.add_parser(name)
        sp.add_argument('--dry-run', action='store_true', help='show what would change; write nothing')
        if name == 'discover':
            sp.add_argument('--source'); sp.add_argument('--due', action='store_true', help='only sources whose schedule says they are due')
        if name == 'check-links': sp.add_argument('--limit', type=int, default=None)
        if name == 'export':
            sp.add_argument('--what', choices=('queue', 'published'), default='queue'); sp.add_argument('--out', required=True)
    args = p.parse_args(argv)
    args.dry_run = getattr(args, 'dry_run', False)
    globals()['cmd_' + args.cmd.replace('-', '_')](args, args.today)


if __name__ == '__main__':
    main()
