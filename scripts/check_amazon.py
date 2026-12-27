"""Audit Amazon links and repeated HTTP(S) schemes in all rendered anchors."""
import argparse
from collections import Counter
import csv
from html.parser import HTMLParser
import http.client
import json
from pathlib import Path
import re
import sys
from urllib.parse import parse_qsl, urlsplit

US = {'amazon.com', 'www.amazon.com', 'smile.amazon.com', 'm.amazon.com'}
SHORT = {'amzn.to', 'a.co'}
REPEATED_SCHEME = re.compile(r'^https?://https?://', re.I)
TAG = json.loads((Path(__file__).resolve().parents[1] / 'data/amazon.json').read_text())['tag']


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, name, attrs):
        if name == 'a':
            attrs = dict(attrs)
            self.links.append((attrs.get('href') or '', (attrs.get('rel') or '').split()))


def destination(href):
    # urlsplit sees "http" as the host in http://http://example.org.
    # Only check the prefix. Nested URLs in paths and queries are legitimate.
    if REPEATED_SCHEME.match(href.lstrip()):
        return None
    try:
        return urlsplit(href)
    except ValueError:
        return None


def preview(url):
    # Only contact the shortener. Do not visit the affiliate destination.
    if url.hostname not in SHORT or not re.fullmatch(r'/[A-Za-z0-9/_-]+', url.path):
        return ''
    conn = http.client.HTTPSConnection(url.hostname, timeout=6)
    try:
        conn.request('HEAD', url.path)
        response = conn.getresponse()
        location = response.getheader('Location', '')
        if 300 <= response.status < 400 and urlsplit(location).hostname in US:
            return location
    except (OSError, ValueError, http.client.HTTPException):
        pass
    finally:
        conn.close()
    return ''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('public', type=Path)
    parser.add_argument('--inspect-short', action='store_true', help='Request one HTTPS HEAD per short path')
    args = parser.parse_args()
    if not (args.public / 'index.html').exists():
        parser.error('Pass a Hugo output directory')
    rows = csv.writer(sys.stdout)
    rows.writerow(['page', 'status', 'href', 'possible_destination'])
    counts, redirects = Counter(), {}
    for page in sorted(args.public.rglob('*.html')):
        html = page.read_text(encoding='utf-8')
        links = Links()
        links.feed(html)
        for href, rel in links.links:
            url = destination(href)
            host = (url.hostname or '') if url else ''
            candidate = ''
            if url is None:
                state = 'malformed'
            elif host in SHORT:
                state = 'short'
                key = host + url.path
                if key not in redirects:
                    redirects[key] = preview(url) if args.inspect_short else ''
                candidate = redirects[key]
            elif host in US:
                tags = [v for k, v in parse_qsl(url.query, keep_blank_values=True) if k.lower() == 'tag']
                state = 'ok' if tags == [TAG] and url.scheme == 'https' else 'invalid'
            elif re.search(r'(^|\.)amazon\.[a-z.]{2,6}$', host) or host == 'amzn.eu':
                state = 'storefront'
            else:
                continue
            if state == 'ok' and ('sponsored' not in rel or 'As an Amazon Associate I earn from qualifying purchases' not in html):
                state = 'disclosure-review'
            counts[state] += 1
            rows.writerow([page.relative_to(args.public), state, href, candidate])
    print(dict(counts), 'unique short paths:', len(redirects), file=sys.stderr)
    return int(not counts or any(counts[key] for key in ('malformed', 'invalid', 'disclosure-review')))


if __name__ == '__main__':
    sys.exit(main())
