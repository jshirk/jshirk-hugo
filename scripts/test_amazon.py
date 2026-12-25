"""Offline regression tests for the rendered link checker and the real Hugo partial."""
import csv
import io
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

from check_amazon import Links, TAG

ROOT = Path(__file__).resolve().parents[1]
DISCLOSURE = 'As an Amazon Associate I earn from qualifying purchases.'


class AmazonLinks(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)

    def audit(self, html, expected_code):
        (self.root / 'index.html').write_text(html, encoding='utf-8')
        result = subprocess.run(
            [sys.executable, ROOT / 'scripts/check_amazon.py', self.root],
            text=True, capture_output=True, check=False,
        )
        self.assertEqual(result.returncode, expected_code, result.stderr)
        return [(row['status'], row['href']) for row in csv.DictReader(io.StringIO(result.stdout))]

    def test_duplicate_schemes_fail_even_alongside_good_links(self):
        good = f'https://www.amazon.com/dp/1?tag={TAG}'
        broken = [
            'http://http://www.amazon.com/dp/0310494222?q=1&x=2',
            'HTTPS://http://amzn.to/AbC',
            'http://https://jshirk.com/blog/fix-long-lists',
            'https://https://www.flickr.com/photos/floridamemory/',
            'https://[broken',
        ]
        html = DISCLOSURE + f'<a rel="sponsored" href="{good}">OK</a>'
        html += ''.join(f'<a href="{url}">broken</a>' for url in broken)
        html += '<a href="https://example.org/?next=http://https://amazon.com/">nested</a>'
        html += '<code>http://http://amazon.com</code>'
        self.assertEqual(self.audit(html, 1),
                         [('ok', good)] + [('malformed', url) for url in broken])

    def test_existing_affiliate_checks(self):
        tagged = f'https://www.amazon.com/dp/1?tag={TAG}'
        html = (f'<a href="{tagged}&TAG=other">duplicate</a>'
                f'<a href="{tagged}">missing disclosure and rel</a>'
                '<a href="https://amazon.co.uk/dp/1">UK</a>'
                '<a href="https://a.co/AbC">short</a>')
        self.assertEqual([status for status, _ in self.audit(html, 1)],
                         ['invalid', 'disclosure-review', 'storefront', 'short'])

    def test_hugo_repairs_only_known_amazon_hosts(self):
        partial = Path('layouts/partials/amazon-links.html')
        (self.root / partial).parent.mkdir(parents=True)
        shutil.copyfile(ROOT / partial, self.root / partial)
        (self.root / 'hugo.toml').write_text('baseURL = "https://example.org/"\ndisableKinds = ["taxonomy"]\n')
        (self.root / 'data').mkdir()
        settings = {'tag': TAG, 'destinations': {'amzn.to/Book': 'https://amazon.com/dp/2'}}
        (self.root / 'data/amazon.json').write_text(json.dumps(settings))
        html = """
        <a rel="nofollow" href="http://http://www.amazon.com/dp/0310494222?x=a%2Bb&amp;tag=old&amp;TAG=other#part">book</a>
        <a href="https://http://amzn.to/Book">mapped</a>
        <a href="http://https://a.co/AbC">unresolved</a>
        <a href="https://example.org/?next=https://amazon.com/dp/1">redirect</a>
        <a href="http://http://amazon.com.example.org/dp/1">lookalike</a>
        <a href="http://http://amazon.de/dp/1">foreign</a>
        """
        (self.root / 'layouts/index.html').write_text(
            '{{ partial "amazon-links.html" `' + html + '` }}')
        build = subprocess.run(['hugo', '--minify'], cwd=self.root, text=True, capture_output=True)
        self.assertEqual(build.returncode, 0, build.stdout + build.stderr)
        self.assertIn('Repeated URL scheme', build.stdout + build.stderr)
        output = (self.root / 'public/index.html').read_text()
        self.assertEqual(output.count(DISCLOSURE), 1)
        links = Links()
        links.feed(output)
        self.assertEqual([url for url, _ in links.links], [
            f'https://www.amazon.com/dp/0310494222?x=a%2Bb&tag={TAG}#part',
            f'https://www.amazon.com/dp/2?tag={TAG}',
            'https://a.co/AbC',
            'https://example.org/?next=https://amazon.com/dp/1',
            'http://http://amazon.com.example.org/dp/1',
            'http://http://amazon.de/dp/1',
        ])
        self.assertCountEqual(links.links[0][1], ['nofollow', 'sponsored'])
        self.assertEqual([rel for _, rel in links.links[1:]], [['sponsored'], ['sponsored'], [], [], []])


if __name__ == '__main__':
    unittest.main()
