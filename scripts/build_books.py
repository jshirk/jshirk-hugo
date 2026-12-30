"""Turn a Goodreads export into the "Lately" shelf on the bookshelf page (data/goodreads.yaml).

On goodreads.com: My Books > Import and export > Export Library. Then:

    python3 scripts/build_books.py goodreads_library_export.csv

Only finished books are kept. Private notes and reviews marked as spoilers are never read out.
Books already in data/books.yaml are left out, unless Goodreads has a review the shelf lacks
(those are listed so you can choose). By default the shelf takes books rated 4 or 5 stars and
books with a review, newest first.
"""
import argparse
import csv
import html
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]


def key(title):
    """The main title without its series or subtitle, for spotting the same book twice."""
    title = re.sub(r'\s*\([^)]*\)\s*$', '', title).split(':')[0]
    return re.sub(r'[^a-z0-9]+', '', re.sub(r'^(the|a|an) ', '', title.lower()))


def text(review):
    """A Goodreads review as plain lines."""
    review = re.sub(r'<br\s*/?>|</p>', '\n', review)
    review = html.unescape(re.sub(r'<[^>]+>', '', review))
    return '\n'.join(' '.join(line.split()) for line in review.splitlines() if line.strip())


def isbn10(value):
    """The ISBN-10 (which is also the book's Amazon page) if its check digit is right."""
    value = re.sub(r'[^0-9X]', '', value.upper())
    if not re.fullmatch(r'\d{9}[\dX]', value):
        return ''
    total = sum((10 - i) * (10 if c == 'X' else int(c)) for i, c in enumerate(value))
    return value if total % 11 == 0 else ''


def read(path, known, least, limit):
    books, extra = [], []
    with open(path, encoding='utf-8-sig', newline='') as f:
        for row in csv.DictReader(f):
            if row['Exclusive Shelf'] != 'read':
                continue
            title = ' '.join(re.sub(r'\s*\([^)]*#[^)]*\)\s*$', '', row['Title']).split())
            review = '' if row.get('Spoiler', '').strip().lower() == 'true' else text(row.get('My Review') or '')
            rating = int(row['My Rating'] or 0)
            if key(title) in known:
                if review:
                    extra.append(title)
                continue
            if rating < least and not review:
                continue
            book = {'title': title, 'author': ' '.join(row['Author'].split()), 'source': 'goodreads'}
            if ':' in title:
                book['spine'] = title.split(':')[0]
            if isbn10(row.get('ISBN') or ''):
                book['amazon'] = isbn10(row['ISBN'])
            if rating:
                book['rating'] = rating
            if review:
                book['line'] = review
            books.append((row.get('Date Read') or row.get('Date Added') or '', book))
    books.sort(key=lambda pair: pair[0], reverse=True)
    books = [book for _, book in books][:limit]
    first = next((book for book in books if book.get('line')), books[0] if books else None)
    if first:
        first['pick'] = True
    return books, extra


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('export')
    parser.add_argument('--least', type=int, default=4, help='lowest rating for books without a review (default 4)')
    parser.add_argument('--limit', type=int, default=40, help='most books on the shelf (default 40)')
    parser.add_argument('--out', default=ROOT / 'data/goodreads.yaml')
    args = parser.parse_args()

    shelf = (ROOT / 'data/books.yaml').read_text(encoding='utf-8')
    known = {key(json.loads(t) if t.startswith('"') else t) for t in re.findall(r'^    - title: (.+)$', shelf, re.M)}
    books, extra = read(args.export, known, args.least, args.limit)
    if not books:
        sys.exit('No finished books found that fit. Is this the Goodreads export?')

    # JSON strings are valid YAML, so no YAML library is needed.
    lines = ['# Written by scripts/build_books.py from a Goodreads export. Rerun it instead of editing this.',
             '- id: lately', '  title: Lately', '  books:']
    for book in books:
        for i, (name, value) in enumerate(book.items()):
            lines.append(f"    {'-' if i == 0 else ' '} {name}: {json.dumps(value, ensure_ascii=False)}")
    Path(args.out).write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(f'{len(books)} books, {sum("line" in b for b in books)} with a review.')
    for title in extra:
        print(f'Already on the shelf, but Goodreads has a review too: {title}')


if __name__ == '__main__':
    main()
