---
name: amazon-link-audit
description: Check Amazon Associates links across the rendered jshirk.com Hugo site, review short destinations, and repair missing US tags or disclosures. Use for blog affiliate maintenance, not shopping or Amazon account management.
---

Follow AGENTS.md and CLAUDE.md. Work in a separate branch. Keep article text, URLs and dates intact. The existing US ID is in data/amazon.json. Never infer tags for other storefronts.

1. Build with the Hugo Extended version pinned in netlify.toml and run from the repo root:

   ```sh
   work=$(mktemp -d)
   hugo --gc --minify --destination "$work/public"
   python3 scripts/check_amazon.py "$work/public" > "$work/links.csv"
   ```

2. Check invalid, disclosure-review, storefront and short rows separately. Audit-only requests stop at a report. A valid tag does not establish that the account is active, the item is available, or a sale qualifies.
3. For cleanup, fix the shared layouts/partials/amazon-links.html logic or template bypass. Check the surrounding disclosure, sponsored relationship and link text. Do not change unrelated links, affiliate IDs for other merchants, or RSS. Avoid adding tags to shortener queries.
4. For short links, optionally rerun the checker with --inspect-short. This contacts only known shorteners via HEAD without visiting Amazon. Inspect the suggested US target against the original product and edition. Only add verified mappings to destinations in data/amazon.json, keyed by host/path without a scheme and valued with the canonical HTTPS Amazon.com product URL. Leave unresolved links intact. Never guess an ASIN or simulate purchases or referral traffic.
5. Rebuild and compare every affected destination. Check one tag per direct URL, preserved product, query and fragment, valid disclosure and unchanged unrelated links. Run repository checks, verify the preview and leave the PR unmerged. Report direct and unresolved counts separately.
