"""Duplicate detection. One canonical record per scholarship; discovery sources are merged onto it.

Rules (strongest first):
  1. same official URL (normalized)                      -> same scholarship
  2. same normalized title and same organization          -> same scholarship
  3. similar title (token overlap >= 0.75) and same host  -> probably the same: sent to review, never merged automatically
Similar names alone never merge: "Mastercard Foundation Scholars at McGill" and "... at UCT" are different scholarships.
"""
from .normalize import norm_url, norm_text, name_tokens, host


def _jaccard(a, b):
    return len(a & b) / len(a | b) if a and b else 0.0


def compare(a, b):
    """'same', 'review' or None for two records or candidates (dicts with title, organization, links.official)."""
    ua, ub = norm_url(_official(a)), norm_url(_official(b))
    if ua and ub and ua == ub:
        return 'same'
    if norm_text(a.get('title')) == norm_text(b.get('title')) and norm_text(a.get('organization')) == norm_text(b.get('organization')):
        return 'same'
    ha, hb = host(_official(a)), host(_official(b))
    if ha and ha == hb and _jaccard(name_tokens(a.get('title')), name_tokens(b.get('title'))) >= 0.75:
        return 'review'
    return None


def _official(r):
    return (r.get('links') or {}).get('official') or r.get('officialUrl')


def match(candidate, records):
    """Return ('same', record) for the first certain match, ('review', [records]) for possible ones, or (None, None)."""
    maybe = []
    for r in records:
        c = compare(candidate, r)
        if c == 'same': return 'same', r
        if c == 'review': maybe.append(r)
    return ('review', maybe) if maybe else (None, None)


def find_duplicates(records):
    """Pairs of published records that look like duplicates: (kind, id_a, id_b)."""
    out = []
    for i, a in enumerate(records):
        for b in records[i + 1:]:
            c = compare(a, b)
            if c: out.append((c, a['id'], b['id']))
    return out
