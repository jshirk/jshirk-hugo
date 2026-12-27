---
name: amazon-link-audit
description: Check for repeated HTTP(S) schemes across jshirk.com and audit Amazon Associates links, short destinations, US tags and disclosures. Use for blog link maintenance, not shopping or Amazon account management.
---

Follow AGENTS.md and CLAUDE.md. Check Git status and work in a separate branch. Keep article text, permalinks and dates intact. The existing US ID is in data/amazon.json. Never infer tags for other storefronts.

1. Check source first. Hugo can repair a repeated scheme in a rendered Amazon anchor and warn while the original still reaches feeds. Review each match in context. No matches gives grep exit status 1.

   ```sh
   git grep -niE 'https?://https?://' -- content layouts data
   ```

2. Build with the Hugo Extended version pinned in netlify.toml and run from the repo root:

   ```sh
   work=$(mktemp -d)
   python3 -B scripts/test_amazon.py
   hugo --gc --minify --destination "$work/public"
   python3 scripts/check_amazon.py "$work/public" > "$work/links.csv"
   ```

3. Review Hugo warnings and the CSV even on failure. Malformed destinations on any host, invalid US links and disclosure-review rows fail the check. Report storefront and short rows separately. Audit-only requests stop at a report. A valid tag does not establish that the account is active, the item is available, or a sale qualifies.
4. For cleanup, repair only unambiguous repeated schemes at the start of actual Markdown or HTML destinations. Preserve host, path, product, query and fragment. Leave examples and nested URLs alone. Flag ambiguous targets for review. Keep US tags and disclosures in layouts/partials/amazon-links.html. Do not add them to unrelated links, international stores, shortener queries or feeds.
5. For short links, optionally rerun the checker with --inspect-short. This contacts only known shorteners via HEAD without visiting Amazon. Inspect the suggested US target against the original product and edition. Only add verified mappings to destinations in data/amazon.json, keyed by host/path without a scheme and valued with the canonical HTTPS Amazon.com product URL. Leave unresolved links intact. Never guess an ASIN or simulate purchases or referral traffic.
6. Repeat the source scan, build and audit. Compare every affected destination. When a link is in a heading, preserve its original HTML ID so existing bookmarks work. Check one tag per direct US URL, sponsored rel, one disclosure per affected page and unchanged unrelated links. Run repository checks and report malformed, direct and unresolved counts separately. Verify a preview only when authorized and leave the patch unmerged.
