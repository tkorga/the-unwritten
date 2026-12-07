"""Erasmus Mundus Joint Masters catalogue (EACEA, CC BY 4.0). One candidate per degree programme,
with the programme's own website as the official link. Scholarship availability for the current
intake is checked on each programme's site before publication."""
import re

from . import text_of

CARD = re.compile(r'<article\s+class="ecl-card".*?</article>', re.S)
TITLE = re.compile(r'<a\s+href="([^"]+)"[^>]*data-ecl-title-link[^>]*>\s*<span[^>]*>(.*?)</span>', re.S)
OVERVIEW = re.compile(r'(https://erasmus-plus\.ec\.europa\.eu/projects/search/details/\d+)')
TOTAL = re.compile(r'Projects\s*<span>\s*\((\d+)\)')


def parse_page(html, today):
    out = []
    for card in CARD.findall(html):
        t = TITLE.search(card)
        if not t: continue
        ov = OVERVIEW.search(card)
        desc = text_of(card.split('ecl-content-block__description', 1)[-1])
        acronym = re.match(r'\s*([^\n]+?)\s+-\s+Project overview', desc)
        title = text_of(t.group(2)).strip()
        out.append({'key': f"eacea:{ov.group(1).rsplit('/', 1)[-1] if ov else t.group(1)}", 'title': title,
                    'organization': f"Erasmus Mundus consortium{f' ({acronym.group(1).strip()})' if acronym else ''}",
                    'sourceUrl': ov.group(1) if ov else None, 'officialUrl': t.group(1), 'published': None, 'seen': today,
                    'levels': ['masters'], 'countries': [], 'fundingHints': [], 'deadlineHint': None, 'erasmusMundus': True})
    return out


def total(html):
    m = TOTAL.search(html)
    return int(m.group(1)) if m else None


def discover(fetcher, source, since, today, max_pages=30):
    items, seen = [], set()
    for page in range(max_pages):
        status, html, _ = fetcher.get(f"{source['url']}?page={page}")
        if status != 200: raise RuntimeError(f'eacea: HTTP {status} on page {page}')
        got = [c for c in parse_page(html, today) if c['key'] not in seen]
        if not got: break
        seen.update(c['key'] for c in got)
        items += got
        n = total(html)
        if n and len(items) >= n: break
    return items
