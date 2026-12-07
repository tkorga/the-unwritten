"""Polite HTTP: robots.txt, per-source request spacing, retries with backoff, and an on-disk cache
with ETag / Last-Modified so repeat runs download only what changed. Standard library only."""
import hashlib
import json
import os
import time
import urllib.error
import urllib.request
import urllib.robotparser
from urllib.parse import urlparse

USER_AGENT = 'TheUnwrittenScholarshipBot/1.0 (+https://tkorga.github.io/the-unwritten/about/)'


class Blocked(Exception):
    """robots.txt disallows the URL, or the site answered with a block (403/429 challenge). Never retried around."""


class Fetcher:
    def __init__(self, cache_dir, min_interval=2.0, retries=3, timeout=30, offline=False, opener=None, sleep=time.sleep):
        self.cache_dir = cache_dir
        self.min_interval = min_interval
        self.retries = retries
        self.timeout = timeout
        self.offline = offline  # tests and dry runs: cache only
        self.opener = opener or urllib.request.urlopen
        self.sleep = sleep
        self._last = {}
        self._robots = {}
        os.makedirs(cache_dir, exist_ok=True)

    def _key(self, url):
        return os.path.join(self.cache_dir, hashlib.sha256(url.encode()).hexdigest()[:32])

    def allowed(self, url):
        p = urlparse(url)
        base = f'{p.scheme}://{p.netloc}'
        if base not in self._robots:
            rp = urllib.robotparser.RobotFileParser()
            try:
                raw = self._raw(base + '/robots.txt', {})
                rp.parse(raw[1].decode('utf-8', 'replace').splitlines() if raw[0] == 200 else [])
            except Exception:
                rp.parse([])  # robots.txt unreachable: treat as no rules
            self._robots[base] = rp
        return self._robots[base].can_fetch(USER_AGENT, url)

    def _space(self, url):
        h = urlparse(url).netloc
        wait = self.min_interval - (time.monotonic() - self._last.get(h, 0))
        if wait > 0: self.sleep(wait)
        self._last[h] = time.monotonic()

    def _raw(self, url, headers):
        self._space(url)
        req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT, **headers})
        try:
            with self.opener(req, timeout=self.timeout) as r:
                return r.status, r.read(), dict(r.headers)
        except urllib.error.HTTPError as err:
            return err.code, err.read() if hasattr(err, 'read') else b'', dict(err.headers or {})

    def get(self, url, check_robots=True):
        """Return (status, body_text, from_cache). 304 answers come back from the cache."""
        key = self._key(url)
        meta = {}
        if os.path.exists(key + '.json'):
            with open(key + '.json') as f: meta = json.load(f)
        if self.offline:
            if not meta: raise FileNotFoundError(f'not cached: {url}')
            with open(key + '.body', 'rb') as f: return meta['status'], f.read().decode('utf-8', 'replace'), True
        if check_robots and not self.allowed(url):
            raise Blocked(f'robots.txt disallows {url}')
        headers = {}
        if meta.get('etag'): headers['If-None-Match'] = meta['etag']
        if meta.get('lastModified'): headers['If-Modified-Since'] = meta['lastModified']
        delay = self.min_interval
        for attempt in range(self.retries + 1):
            try:
                status, body, h = self._raw(url, headers)
            except (urllib.error.URLError, TimeoutError, ConnectionError) as err:
                if attempt == self.retries: raise
                self.sleep(delay); delay *= 2
                continue
            if status == 304 and meta:
                with open(key + '.body', 'rb') as f: return meta['status'], f.read().decode('utf-8', 'replace'), True
            if status == 429 and attempt < self.retries:
                # Too many requests: slow down as asked (Retry-After, capped), then try again.
                ra = {k.lower(): v for k, v in h.items()}.get('retry-after', '')
                wait = min(int(ra) if ra.isdigit() else delay * 10, 180)
                self.min_interval = max(self.min_interval * 2, 5)
                self.sleep(wait); delay *= 2
                continue
            if status in (403, 429) or b'cf-error-details' in body[:20000] or b'challenge-platform' in body[:20000]:
                raise Blocked(f'{status} from {url}')
            if status >= 500 and attempt < self.retries:
                self.sleep(delay); delay *= 2
                continue
            lower = {k.lower(): v for k, v in h.items()}
            with open(key + '.body', 'wb') as f: f.write(body)
            with open(key + '.json', 'w') as f:
                json.dump({'url': url, 'status': status, 'etag': lower.get('etag'), 'lastModified': lower.get('last-modified'),
                           'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}, f)
            return status, body.decode('utf-8', 'replace'), False
        raise RuntimeError(f'gave up on {url}')
