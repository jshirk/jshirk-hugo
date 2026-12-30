#!/usr/bin/env python3
"""Choose the "Read next" articles and write data/related.yaml.

Usage: python3 scripts/build_related.py

Run it after publishing a post (or whenever docs/content-inventory.csv changes) and commit the
result. A post that isn't in the file yet falls back to recent posts in its category, so
forgetting is harmless. The site build itself does not need Python.

Each post is compared with the others by the words they share (TF-IDF, cosine similarity).
Only articles worth sending someone to are recommended: evergreen ones, anything from the last
two years of publishing, and the articles on the topic pages. No article is suggested more than
MAX_LINKS times, and every recommendable article is suggested at least once if anything is close.
Uses only the Python standard library.
"""
import collections
import csv
import glob
import html
import math
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PICKS, MAX_LINKS, MIN_RESCUE = 3, 8, 0.05
STOP = set("""a about after again all also am an and any are as at back be because been before being but by can
could day did do does doing don down each even every few first for from get getting give go going good got great had
has have having he help her here him his how i if in into is isn it its just know let like little ll lot made make
makes making many may me mean might more most much must my need never new next no not now of off on once one only or
other our out over own people post re really right s said same say see she should so some someone something start
still such sure t take than that the their them then there these they thing things think this those through time to
too two until up us use used using ve very want was way we well were what when where which while who why will with
without won work would year years yes you your image images photo provided question jshirk com http https www""".split())


def words(text):
    for w in re.findall(r"[a-z][a-z']+", text.lower().replace("’", "'")):
        w = w.split("'")[0]
        if len(w) > 4 and w.endswith("ing"):
            w = w[:-3]
        elif len(w) > 3 and w.endswith("s") and not w.endswith("ss"):
            w = w[:-1]
        if len(w) > 2 and w not in STOP:
            yield w


def field(front, name):
    m = re.search(rf"^{name}:[ \t]*(.*)$", front, re.M)
    return m.group(1).strip().strip("'\"") if m else ""


def load_posts():
    posts = {}
    for path in sorted(glob.glob(os.path.join(ROOT, "content/blog/*.md"))):
        if path.endswith("_index.md"):
            continue
        _, front, body = re.split(r"^---[ \t]*$", open(path, encoding="utf-8").read(), maxsplit=2, flags=re.M)
        if field(front, "draft") == "true":
            continue
        body = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", body)  # alt text describes the picture, not the topic
        body = html.unescape(re.sub(r"<[^>]+>|\]\([^)]*\)|https?://\S+", " ", body))
        lists = " ".join(re.findall(r"^\s+-\s+(.*)$", front, re.M))
        title = field(front, "title")
        counts = collections.Counter(words(body))
        for w in words(" ".join([title, title, title, field(front, "description"), lists])):
            counts[w] += 2
        posts[field(front, "slug").strip("/")] = {
            "counts": counts, "year": int(field(front, "date")[:4]), "retired": field(front, "retired") == "true"}
    return posts


def main():
    posts = load_posts()
    with open(os.path.join(ROOT, "docs/content-inventory.csv"), encoding="utf-8") as f:
        status = {r["article_url"].rstrip("/").rsplit("/", 1)[1]: r["status"] for r in csv.DictReader(f)}
    topics = set(re.findall(r"slug:\s*([\w-]+)", open(os.path.join(ROOT, "data/collections.yaml"), encoding="utf-8").read()))
    newest = max(p["year"] for p in posts.values())
    pool = {s for s, p in posts.items() if not p["retired"] and (
        status.get(s) == "evergreen" or s in topics or p["year"] >= newest - 1)}

    seen_in = collections.Counter(w for p in posts.values() for w in p["counts"])
    for p in posts.values():
        vec = {w: (1 + math.log(n)) * math.log(len(posts) / seen_in[w]) for w, n in p["counts"].items() if seen_in[w] > 1}
        size = math.sqrt(sum(v * v for v in vec.values())) or 1
        p["vec"] = {w: v / size for w, v in vec.items()}

    def score(a, b):
        small, large = sorted((posts[a]["vec"], posts[b]["vec"]), key=len)
        return sum(v * large.get(w, 0) for w, v in small.items())

    sources = sorted(s for s in posts if not posts[s]["retired"])
    pairs = sorted(((score(s, c), s, c) for s in sources for c in pool if s != c), key=lambda x: (-x[0], x[1], x[2]))
    picks, links = collections.defaultdict(list), collections.Counter()
    for value, s, c in pairs:
        if len(picks[s]) < PICKS and links[c] < MAX_LINKS:
            picks[s].append((value, c))
            links[c] += 1
    # Give an overlooked article the last slot of the closest post that can spare it
    for value, s, c in pairs:
        if not links[c] and value >= MIN_RESCUE and links[picks[s][-1][1]] > 1:
            links[picks[s][-1][1]] -= 1
            picks[s][-1] = (value, c)
            links[c] += 1

    out = ["# Written by scripts/build_related.py; run it again rather than editing by hand.",
           "# Each post and the articles to suggest under it, closest first."]
    for s in sources:
        out.append('"%s": [%s]' % (s, ", ".join('"%s"' % c for _, c in picks[s])))
    with open(os.path.join(ROOT, "data/related.yaml"), "w", encoding="utf-8") as f:
        f.write("\n".join(out) + "\n")
    print(f"{len(sources)} posts, {len(links)} of {len(pool)} recommendable articles suggested, "
          f"none more than {max(links.values())} times.")


if __name__ == "__main__":
    main()
