---
name: blog-image-cleanup
description: Scan Jordan's Hugo blog for oversized white-background object photos and apply the approved Chemex layout to a page or the full archive. Use for article image cleanup, not general photo editing, alt text or site redesign.
---

Work at the jshirk-hugo root. Read AGENTS.md and CLAUDE.md. Respect any requested page limit. For audit-only requests stop after reporting candidates.

1. Use the Hugo Extended version in netlify.toml and Python 3.10+ with Pillow. Build into a fresh temporary directory to avoid stale pages. Run from the repository root:

   ```sh
   work=$(mktemp -d)
   hugo --gc --minify --destination "$work/public"
   python3 .agents/skills/blog-image-cleanup/scripts/scan.py "$work/public" > "$work/photos.csv"
   ```

   Add `--page /blog/chemex-instructions/` to scan one page. The CSV lists rendered post-content images. Already styled photos show center or wrap. Review is a white-edge heuristic. Also inspect other likely equipment shots since close crops can fail the test. Report unavailable and external images separately. Never fetch arbitrary external images automatically.

2. Inspect candidate photos and their surrounding paragraphs. Keep diagrams, ordinary photos and ambiguous cases unchanged. Only remove duplicate title art with explicit approval. Check small images and links before proposing any change. Never apply styling solely on pixel scores.

3. Add reviewed matches to data/product_images.yaml under each exact page path with trailing slash. Use the image source as emitted by the Markdown image hook before URL canonicalization, usually /images/filename.jpeg. Preserve case, existing entries and source files. Use center for standalone objects, icon for small logos, wide for device lineups and comparisons, and screen for screenshots that need a subtle frame with their colors intact. Use wrap for equipment with enough adjacent prose in the same paragraph. Check that the object starts the paragraph, outside links, and that any adjacent break can be hidden. Do not edit article text, dates, URLs, image files or theme. Report unsupported raw HTML and shortcode images.

4. Rebuild and rescan. Confirm each requested entry is rendered once as intended, with dimensions, loading and alt intact. Compare the inventory with the original. Check links and metadata per repo instructions. Verify the preview in both themes at phone and desktop widths. Check the glass, text flow, next heading, and a framed screenshot and an untouched diagram. Summarize changed pages and skipped items. Use a feature PR and leave it unmerged.
