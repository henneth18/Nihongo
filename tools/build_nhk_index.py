"""Build a small public link index for static Pages; never copy article bodies."""
import json, sys, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

FEEDS = ('https://news.web.nhk/n-data/conf/na/rss/cat0.xml',
         'https://www.nhk.or.jp/rss/news/cat0.xml',
         'https://www3.nhk.or.jp/rss/news/cat0.xml')
HOSTS = {'news.web.nhk', 'www.nhk.or.jp', 'www3.nhk.or.jp', 'www.nhk.jp'}

def safe_url(value):
    try:
        u = urlsplit((value or '').strip())
        if u.scheme != 'https' or u.hostname not in HOSTS or u.username or u.password or u.port:
            return ''
        if not (u.path in ('/news', '/newsweb') or u.path.startswith(('/news/', '/newsweb/'))):
            return ''
        return urlunsplit((u.scheme, u.netloc, u.path, u.query, ''))
    except ValueError:
        return ''

def parse_feed(data):
    root = ET.fromstring(data)
    items, seen = [], set()
    for e in root.findall('.//item'):
        url = safe_url(e.findtext('link'))
        title = (e.findtext('title') or '').strip()[:300]
        if not url or not title or url in seen:
            continue
        seen.add(url)
        items.append({'url': url, 'title': title, 'published': (e.findtext('pubDate') or '').strip()[:100]})
    return items[:100]

def build(dest):
    items = []
    for feed in FEEDS:
        try:
            request = urllib.request.Request(feed, headers={'User-Agent': 'NihongoLoop-RSS-link-index/1.0', 'Accept': 'application/rss+xml, application/xml, text/xml'})
            with urllib.request.urlopen(request, timeout=15) as response:
                # Only accept the documented NHK domains on HTTPS after redirects.
                final = urlsplit(response.geturl())
                if final.scheme != 'https' or final.hostname not in HOSTS:
                    raise ValueError('Unexpected RSS redirect')
                raw = response.read(2_000_001)
                if len(raw) > 2_000_000:
                    raise ValueError('RSS too large')
            items = parse_feed(raw)
            if items:
                break
        except Exception as exc:
            print(f'RSS unavailable: {type(exc).__name__}: {exc}', file=sys.stderr)
    # An unavailable feed must never prevent the learning application from deploying.
    dest.write_text(json.dumps({'updated': datetime.now(timezone.utc).isoformat(), 'items': items}, ensure_ascii=False), encoding='utf-8')
    print(f'{len(items)} NHK links; no article content stored.')

if __name__ == '__main__':
    build(Path(sys.argv[1]))
