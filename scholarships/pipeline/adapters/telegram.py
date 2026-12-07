"""The community's own Telegram channel, read from its public web preview (t.me/s/<channel>).
New posts since the last run that look like scholarships become candidates for review."""
import html as _html
import re

from . import hints, official_link, text_of

POST = re.compile(r'<div class="tgme_widget_message_wrap.*?data-post="([^"/]+)/(\d+)"(.*?)(?=<div class="tgme_widget_message_wrap|\Z)', re.S)
TEXT = re.compile(r'<div class="tgme_widget_message_text[^"]*"[^>]*>(.*?)</div>', re.S)
WHEN = re.compile(r'<time datetime="([^"]+)"')
LOOKS_LIKE = re.compile(r'scholar|fellowship|fully[- ]funded|full[- ]ride|tuition|financial aid|grant', re.I)


def parse_page(html, today):
    out = []
    for channel, pid, body in POST.findall(html):
        t = TEXT.search(body)
        raw = t.group(1) if t else ''
        text = text_of(raw).strip()
        if not LOOKS_LIKE.search(text): continue
        first = next((l.strip() for l in text.splitlines() if l.strip()), '')
        when = WHEN.search(body)
        out.append({'key': f'telegram:{pid}', 'post': int(pid), 'title': re.sub(r'[^\w\s’\'&:,().–-]', '', first)[:140].strip(),
                    'organization': None, 'sourceUrl': f'https://t.me/{channel}/{pid}', 'officialUrl': official_link(raw, 't.me'),
                    'published': when.group(1)[:10] if when else None, 'seen': today, **hints(first, text)})
    return out


def discover(fetcher, source, since_post, today, max_pages=10):
    channel = source['url'].rstrip('/').rsplit('/', 1)[-1]
    items, before = [], None
    for _ in range(max_pages):
        status, html, _ = fetcher.get(f'https://t.me/s/{channel}' + (f'?before={before}' if before else ''))
        if status != 200: raise RuntimeError(f'telegram: HTTP {status}')
        ids = [int(x) for x in re.findall(r'data-post="[^"/]+/(\d+)"', html)]
        items += [c for c in parse_page(html, today) if not since_post or c['post'] > since_post]
        if not ids or (since_post and min(ids) <= since_post): break
        before = min(ids)
    return items
