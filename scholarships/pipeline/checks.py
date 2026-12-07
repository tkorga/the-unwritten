"""Scheduled checks on published records: passed deadlines, broken official links and official pages
that changed since they were last verified. These jobs never change a verified fact; they move status
after a deadline passes and flag records for re-verification."""
import hashlib
import re
from datetime import date, timedelta

from .http import Blocked
from .adapters import text_of


def expire(records, today):
    """Deadline passed: open/opening-soon -> recurring (if the scholarship recurs) or closed.
    The deadline and status stay on record as previously verified; they are not shown as current."""
    changed = []
    for r in records:
        ap = r['application']
        if ap.get('deadline') and ap['deadline'] < today and ap['status'] in ('open', 'opening-soon'):
            ap['status'] = 'recurring' if ap.get('recurring') else 'closed'
            for f in ('deadline', 'status'):
                v = r['verification']['fields'][f]
                if v['status'] == 'verified': v['status'] = 'previously-verified'
            r['modified'] = today
            changed.append(r['id'])
        elif ap.get('opens') and ap['status'] == 'opening-soon' and ap['opens'] <= today and r['verification']['fields']['status']['status'] == 'verified':
            ap['status'] = 'open'; r['modified'] = today; changed.append(r['id'])
    return changed


def page_fingerprint(html):
    """Hash of a page's visible text, ignoring whitespace and dates that change on every load."""
    t = re.sub(r'\s+', ' ', text_of(html)).strip().lower()
    t = re.sub(r'\b\d{1,2}:\d{2}(:\d{2})?\b', '', t)
    return hashlib.sha256(t.encode()).hexdigest()[:16]


def check_links(records, fetcher, today, limit=None, older_than_days=7):
    """Fetch official pages (oldest check first). Records the result under record['checks']."""
    cutoff = (date.fromisoformat(today) - timedelta(days=older_than_days)).isoformat()
    due = sorted((r for r in records if r['links'].get('official') and (r.get('checks', {}).get('checked') or '') < cutoff),
                 key=lambda r: r.get('checks', {}).get('checked') or '')
    results = []
    for r in due[:limit]:
        url = r['links']['official']
        chk = r.setdefault('checks', {})
        try:
            status, html, _ = fetcher.get(url, check_robots=True)
            fp = page_fingerprint(html) if status == 200 else None
            changed = bool(fp and chk.get('fingerprint') and fp != chk['fingerprint'])
            chk.update(checked=today, link='ok' if status == 200 else f'http-{status}', fingerprint=fp or chk.get('fingerprint'),
                       changedSince=today if changed else chk.get('changedSince'))
        except Blocked as err:
            chk.update(checked=today, link='blocked')  # not a broken link: a person checks it in a browser
        except Exception as err:
            chk.update(checked=today, link='error')
        results.append((r['id'], chk['link'], chk.get('changedSince') == today))
    return results


def reverify_due(records, today, days=120):
    """Records whose verified facts are older than `days`, or whose page changed after the last verification."""
    cutoff = (date.fromisoformat(today) - timedelta(days=days)).isoformat()
    out = []
    for r in records:
        last = r['verification'].get('lastVerified')
        changed = r.get('checks', {}).get('changedSince')
        if last and (last < cutoff or (changed and changed > last)):
            out.append(r['id'])
    return out
