"""Files the pipeline reads and writes. Every write is atomic: write a temp file, validate, then rename,
so a failed run can never leave a half-written or invalid dataset behind."""
import json
import os
import tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PUBLISHED = os.path.join(ROOT, 'data', 'scholarships.json')
BASE = os.path.join(ROOT, 'scholarships')
SOURCES = os.path.join(BASE, 'sources.json')
CANDIDATES = os.path.join(BASE, 'candidates')
REVIEW = os.path.join(BASE, 'review', 'queue.json')
VERIFICATIONS = os.path.join(BASE, 'verifications')
STATE = os.path.join(BASE, 'state.json')
REPORTS = os.path.join(BASE, 'reports')
CACHE = os.path.join(BASE, '.cache')


def read_json(path, default=None):
    if not os.path.exists(path): return default
    with open(path, encoding='utf-8') as f: return json.load(f)


def write_json(path, data, check=None):
    """Atomic JSON write. `check(data)` may raise to abort; the old file then stays untouched."""
    if check: check(data)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path), prefix='.tmp-', suffix='.json')
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
            f.write('\n')
        with open(tmp, encoding='utf-8') as f: json.load(f)  # round-trip check
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp): os.remove(tmp)
        raise


def sources():
    return read_json(SOURCES)['sources']


def published():
    return read_json(PUBLISHED, {'schema': 2, 'updated': None, 'items': []})


def candidates(source_id):
    return read_json(os.path.join(CANDIDATES, f'{source_id}.json'), {'source': source_id, 'lastRun': None, 'items': []})


def state():
    return read_json(STATE, {'sources': {}})
