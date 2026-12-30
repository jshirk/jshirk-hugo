# The Useful Life — jshirk.com

Source for [jshirk.com](https://jshirk.com), Jordan Shirkman's publication, built with
[Hugo](https://gohugo.io) and the [PaperMod](https://github.com/adityatelange/hugo-PaperMod) theme
and deployed by Netlify.

## Requirements

- **Hugo extended 0.143.1.** This is the version production builds with. Check with `hugo version`.
  - macOS: `brew install hugo` installs the latest version. To match production exactly, download
    `hugo_extended_0.143.1_darwin-universal.tar.gz` from the
    [Hugo releases page](https://github.com/gohugoio/hugo/releases/tag/v0.143.1).
- Git.

## Everyday commands

Preview the site locally, with drafts, at <http://localhost:1313>:

```bash
hugo server -D
```

Production build into `public/` (the same command CI runs):

```bash
hugo --gc --minify
```

Start a new post:

```bash
hugo new content blog/YYYY-MM-DD-short-slug.md
```

## Writing a post

Front matter used by this site:

```yaml
---
title: "Post title"
author: "Jordan Shirkman"
date: 2026-01-07T00:00:01+00:00   # original publish date — never change it later
slug: /short-slug/                # becomes https://jshirk.com/blog/short-slug/
categories:
  - Methodology                   # one of: Theology, Technology, Methodology
description: "One sentence shown in search results and social previews."
draft: false
---
```

### Helping readers find and use it

- **Read next:** run `python3 scripts/build_related.py` and commit `data/related.yaml`. It picks the
  three closest articles for every post. A post that isn't in the file falls back to recent posts in
  its category.
- **Topic pages:** add the post's slug under a topic's `more:` list in `data/collections.yaml`.
- **Put it into practice:** if the article asks the reader to do something, copy that sentence word
  for word into `data/practice.yaml`. The build fails if the sentence isn't in the article.
- **What I'd say now:** to put a short note at the top of an older article, add its slug and your text
  to `data/now.yaml`. The date and the article stay as they are.
- **Calculators:** `{{< calculator "coffee" >}}`, `"subscription"` or `"seed"` puts one in a post.
- **Referral links:** list the link under the post's slug in `data/article_actions.yaml`. It then gets
  the ✳ mark and the disclosure line.

### Search

The search icon, or Cmd+K (Ctrl+K on Windows), opens search inside the top bar. `assets/js/navigation.js`
opens it and loads the search script the first time; `assets/js/fastsearch.js` finds and shows the
results. `/search/` still works for links, the 404 page, and readers without JavaScript.

### The bookshelf

`/books/` shows the books in `data/books.yaml`. To add your Goodreads books, ratings and reviews,
export your library (My Books → Import and export → Export Library) and run:

```bash
python3 scripts/build_books.py goodreads_library_export.csv   # writes data/goodreads.json
```

Keep the CSV outside the repository. The importer takes finished, four- or five-star
books with a written review and no spoiler flag. It only writes the rating and review
under the Goodreads book ID. For new titles, add title and author under that ID in
`data/bookshelves.json` and add `gr-ID` to a shelf. For an existing book, set its
`edition` to the original Amazon ID and keep that ID in the shelf. This preserves the
blog excerpt and permalink. The importer reports unassigned titles and stops if a
previously included review no longer qualifies. Cover motifs in `assets/js/book-art.js`
use the same shelf keys. Unillustrated books use the author’s initials.

## Deploying

Netlify builds and publishes automatically when `main` changes on GitHub. Its build settings
(command, Hugo version, and how previews are built) live in `netlify.toml` and override the
Netlify dashboard.

1. Work on a branch and open a pull request. Netlify posts a **deploy preview** link on the PR.
2. Check the preview, then merge the PR on GitHub. Netlify publishes the new version within a minute or two.

### Rolling back

- **Instantly:** in Netlify, open **Deploys**, choose the last good deploy, and click **Publish deploy**.
- **Permanently:** open the merged PR on GitHub and click **Revert**, then merge the revert PR.
- The tag `pre-redesign` marks the site as it was before the 2026 redesign.

## Repository layout

| Path | What lives there |
| --- | --- |
| `content/` | Posts (`content/blog/`) and pages (About, Contact, Tools, Search) |
| `layouts/` | Site-specific templates. These override files of the same name in the theme. |
| `assets/css/extended/` | Site-specific CSS, loaded after the theme's CSS |
| `static/` | Files served as-is: images, favicons |
| `themes/PaperMod/` | The theme. **Do not edit files here**; override them in `layouts/` or `assets/` instead. |

See `CLAUDE.md` for the rules that keep URLs, dates, and performance safe.
