"""Import public reviews for the curated shelves. The private CSV stays outside the repo."""
import argparse
import csv
import html
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def read(path, titles):
    reviews = {}
    with open(path, encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            if (row["Exclusive Shelf"] != "read" or row["My Rating"] not in ("4", "5")
                    or row["Spoiler"].strip().lower() not in ("", "false", "0")):
                continue
            text = re.sub(r"<br\s*/?>|</p>", "\n", row["My Review"], flags=re.I)
            text = html.unescape(re.sub(r"<[^>]*>", "", text))
            lines = [p.strip() for p in text.splitlines() if p.strip()]
            if not lines:
                continue
            key = row["Book Id"]
            if key not in titles:
                print(f"Needs a shelf in data/bookshelves.json: {key} {row['Title']}")
                continue
            if key in reviews or not key.isdecimal():
                raise ValueError(f"Check Goodreads ID {key}")
            reviews[key] = {"rating": int(row["My Rating"]), "review": lines}
    return reviews


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path)
    parser.add_argument("--out", type=Path, default=ROOT / "data/goodreads.json")
    args = parser.parse_args()
    titles = json.loads((ROOT / "data/bookshelves.json").read_text())["titles"]
    reviews = read(args.export, titles)
    if titles.keys() != reviews.keys():
        raise SystemExit("Check missing or ineligible books before publishing: "
                         + ", ".join(sorted(titles.keys() - reviews.keys())))
    args.out.write_text(json.dumps(reviews, indent=2, ensure_ascii=False, sort_keys=True) + "\n")
    print(f"{len(reviews)} Goodreads reviews")


if __name__ == "__main__":
    main()
