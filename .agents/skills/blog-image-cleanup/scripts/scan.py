"""Read a fresh Hugo build and inventory article images without changing sources."""
import argparse
import csv
from html.parser import HTMLParser
from pathlib import Path
import sys
from urllib.parse import unquote, urljoin, urlsplit

from PIL import Image, UnidentifiedImageError


class Article(HTMLParser):
    def __init__(self):
        super().__init__()
        self.depth = 0
        self.images = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'div' and (self.depth or 'post-content' in attrs.get('class', '').split()):
            self.depth += 1
        if self.depth and tag == 'img':
            self.images.append(attrs)

    def handle_endtag(self, tag):
        if tag == 'div' and self.depth:
            self.depth -= 1


def classify(root, page, src):
    url = urlsplit(urljoin(page, src))
    if (url.scheme or url.netloc) and url.hostname not in {'jshirk.com', 'www.jshirk.com', 'localhost', '127.0.0.1'}:
        return 'external'
    file = (root / unquote(url.path).lstrip('/')).resolve()
    if not file.is_relative_to(root) or not file.is_file():
        return 'unavailable'
    if file.suffix.lower() not in {'.jpeg', '.jpg', '.png', '.webp'}:
        return 'other'
    try:
        with Image.open(file) as im:
            if getattr(im, 'is_animated', False) or min(im.size) < 120:
                return 'other'
            im.thumbnail((128, 128))
            img = im.convert('RGBA')
            if img.getextrema()[3][0] < 255:
                return 'transparent'
            w, h = img.size
            edge = [min(img.getpixel((x, y))[:3]) for x in range(w) for y in range(h)
                    if x < 2 or y < 2 or x >= w-2 or y >= h-2]
            if sum(v >= 245 for v in edge) >= len(edge) * .90:
                return 'review'
            return 'other'
    except (OSError, UnidentifiedImageError, Image.DecompressionBombError):
        return 'unavailable'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('public', type=Path)
    parser.add_argument('--page', help='Exact URL path including trailing slash')
    args = parser.parse_args()
    root = args.public.resolve()
    if not (root / 'index.html').exists():
        parser.error('Pass a Hugo output directory')
    out = csv.writer(sys.stdout)
    out.writerow(['page', 'src', 'status', 'alt'])
    count = 0
    for html in sorted(root.rglob('*.html')):
        page = '/' + html.relative_to(root).as_posix().removesuffix('index.html')
        if args.page and page != args.page:
            continue
        article = Article()
        article.feed(html.read_text(encoding='utf-8'))
        count += 1
        for img in article.images:
            src = img.get('src', '')
            state = img.get('data-product') or classify(root, page, src)
            out.writerow([page, src, state, img.get('alt', '')])
    if not count:
        parser.error('No matching pages')
    print(f'Checked {count} HTML files', file=sys.stderr)


if __name__ == '__main__':
    main()
