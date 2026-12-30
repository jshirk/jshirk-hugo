"""Offline checks for the public bookshelf and private export boundary."""
import csv
import json
from pathlib import Path
import tempfile
import unittest

from build_books import ROOT, read


class BooksTest(unittest.TestCase):
    def test_import_only_reviewed_favorites(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "library.csv"
            with path.open("w", newline="") as stream:
                writer = csv.writer(stream)
                writer.writerow(["Book Id", "Exclusive Shelf", "My Rating", "My Review",
                                 "Spoiler", "Private Notes"])
                for key, shelf, stars, review, spoiler in [
                    (1, "read", 4, "One.<br/>Two.", ""),
                    (2, "read", 5, "Three.", "false"),
                    (3, "read", 3, "Lower rating", ""),
                    (4, "read", 5, " <br/> ", ""),
                    (5, "read", 5, "Spoiler", "true"),
                    (6, "to-read", 5, "Unfinished", ""),
                ]:
                    writer.writerow([key, shelf, stars, review, spoiler, "Private"])
            self.assertEqual(read(path, set("123456")), {
                "1": {"rating": 4, "review": ["One.", "Two."]},
                "2": {"rating": 5, "review": ["Three."]},
            })

    def test_catalog(self):
        catalog = json.loads((ROOT / "data/bookshelves.json").read_text())
        reviews = json.loads((ROOT / "data/goodreads.json").read_text())
        self.assertEqual(reviews.keys(), catalog["titles"].keys())
        keys = [key for shelf in catalog["shelves"] for key in shelf["books"]]
        self.assertEqual(len(keys), len(set(keys)))
        for key, review in reviews.items():
            self.assertEqual(set(review), {"rating", "review"})
            self.assertIn(review["rating"], (4, 5))
            self.assertTrue(any(review["review"]))
            self.assertIn(catalog["titles"][key].get("edition", "gr-" + key), keys)


if __name__ == "__main__":
    unittest.main()
