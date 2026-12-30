# AGENTS.md

Instructions for coding agents (Codex and others) working on this repo.

1. Read and follow `CLAUDE.md`. Its rules apply to every agent: permanent URLs, never rewrite
   dates, Jordan's writing is his, no edits in `themes/PaperMod/`, never push to `main`.
2. The redesign plan, its status and the decisions already made are in `docs/redesign/PLAN.md`.
   The approved design is `docs/redesign/mockups.html` (open it in a browser; "Combined homepage"
   and "Article page" tabs).
3. Work on one plan PR at a time on its own branch. Open a pull request and verify its
   Netlify deploy preview. By default, stop for Jordan's review. When Jordan explicitly
   instructs you to deploy, merge the requested PR into `main` on GitHub after the checks
   pass, then verify the Netlify production deployment and the change on jshirk.com.
   No additional merge confirmation is needed. A preview request alone does not authorize
   production deployment. Never push directly to `main`.
4. Build and checks: see `README.md` and the "Checks before opening a PR" section of `CLAUDE.md`.
