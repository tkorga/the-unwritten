"""WordPress sites with a public REST API (Scholars4Dev, Opportunity Desk). Incremental: only posts
published after the last run. Reads titles, dates and links; post text is used only to find the official
link and deadline hint and is never stored."""
import json
import re
from urllib.parse import urlencode

from . import hints, official_link, text_of
from ..normalize import host

ROUNDUP = re.compile(r'^(top \d+|\d+\+? |list of|new scholarships in|scholarships in .* for)|\bscholarships (for|in) [a-z ]+$|round-?up', re.I)


def parse_posts(posts, source, today):
    own = host(source['url'])
    out = []
    for p in posts:
        title = text_of(p['title']['rendered']).strip()
        if ROUNDUP.search(title):
            continue  # list articles, not one scholarship
        body = p.get('content', {}).get('rendered', '')
        out.append({'key': f"{source['id']}:{p['id']}", 'title': title, 'organization': None, 'sourceUrl': p['link'],
                    'officialUrl': official_link(body, own), 'published': p['date'][:10], 'seen': today,
                    **hints(title, text_of(body))})
    return out


def discover(fetcher, source, since, today, max_pages=20):
    params = {'per_page': 50, '_fields': 'id,date,modified,link,title,content', 'orderby': 'date', 'order': 'desc'}
    if since: params['after'] = f'{since}T00:00:00'
    if source.get('categories'): params['categories'] = ','.join(map(str, source['categories']))
    items = []
    for page in range(1, max_pages + 1):
        status, body, _ = fetcher.get(f"{source['api']}?{urlencode({**params, 'page': page})}")
        if status == 400 and page > 1: break  # WordPress answers 400 past the last page
        if status != 200: raise RuntimeError(f"{source['id']}: HTTP {status}")
        posts = json.loads(body)
        items += parse_posts(posts, source, today)
        if len(posts) < params['per_page']: break
    return items
