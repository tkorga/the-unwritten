"""Source adapters. Each adapter turns one source into candidate dicts and knows nothing about the others,
so a change on one website breaks only its own adapter. Interface:

    discover(fetcher, source, since) -> list of candidates

A candidate holds facts only (never a source's descriptive text):
    key, title, organization, sourceUrl, officialUrl, published, levels, countries, fundingHints, deadlineHint, seen
"""
import html as _html
import re

from ..normalize import COUNTRIES, levels_from_text, funding_hints, deadline_from_text, host


def text_of(fragment):
    t = re.sub(r'<(script|style)[^>]*>.*?</\1>', ' ', fragment or '', flags=re.S | re.I)
    t = re.sub(r'<br\s*/?>|</p>|</li>|</h\d>', '\n', t, flags=re.I)
    return _html.unescape(re.sub(r'<[^>]+>', ' ', t))


def links_of(fragment):
    return [(_html.unescape(u), text_of(t).strip()) for u, t in re.findall(r'<a\s[^>]*href="([^"]+)"[^>]*>(.*?)</a>', fragment or '', re.S | re.I)]


OFFICIAL_WORDS = re.compile(r'official|apply|application|website|more info|scholarship page|programme page|program page|visit', re.I)
NOT_OFFICIAL = re.compile(r'facebook|twitter|x\.com|linkedin|instagram|t\.me|whatsapp|youtube|pinterest|wikipedia|bit\.ly|google\.com/url|mailto:', re.I)


def official_link(fragment, own_host):
    """The link a post labels as the official page, or the first outbound link if none is labelled."""
    outbound = [(u, t) for u, t in links_of(fragment) if u.startswith('http') and host(u) != own_host and not NOT_OFFICIAL.search(u)]
    for u, t in outbound:
        if OFFICIAL_WORDS.search(t): return u
    return outbound[-1][0] if outbound else None


_COUNTRY_RE = re.compile(r'\b(' + '|'.join(sorted((re.escape(k) for k in COUNTRIES if len(k) > 2), key=len, reverse=True)) + r')\b', re.I)


def countries_in(text):
    return sorted({COUNTRIES[m.lower()] for m in _COUNTRY_RE.findall(text or '')})


def hints(title, body=''):
    both = f'{title}\n{body}'
    return {'levels': levels_from_text(both), 'countries': countries_in(title), 'fundingHints': funding_hints(both),
            'deadlineHint': deadline_from_text(body)}
