# Mode: site — a search-ready tool site in about an hour

Design borrowed from web.cafe's site engine (public product page, reviewed 2026-12-07): **the prompt is the
interface, a pre-publish gate blocks bad pages, a checker/fixer loop closes the gap, and only-human steps are
surfaced, not hidden.** This mode is the build half; deploying needs the `publish` tier (see permissions).

Target: from a chosen keyword to a live, indexed-ready site in ≤ 60 minutes of agent time. Record actual
times per step in the run log — the number is evidence, not a promise to the user.

## 0 · Read before building (fixed order — never skip)
1. This project's learnings, commitments and the list of the user's **existing sites** (ask once if unknown).
2. **The keyword and the intent note.** Choose it with the SEO skill's `select` mode
   (`../../money-seo/references/keyword-select.md`: SERP check before volume, one primary keyword, rejects
   listed). Then write one sentence: *"Someone searching `{keyword}` wants to {task} and leaves happy when
   {outcome}."* No intent sentence → stop; this mode never guesses a keyword.
3. **Sameness check.** If the user has other sites, the new one must do a different task or serve a different
   audience. Same task + same audience = don't build; say so.

## 1 · Build (static first)
- Static output (plain HTML, or a framework's static export). One page per task; the tool works client-side
  where possible (no upload = a real differentiator worth stating).
- Every page: unique title (task + differentiator), meta description, one `<h1>`, canonical on the final
  domain, `lang`, Open Graph, JSON-LD (`WebApplication` for the tool; `FAQPage` only for real FAQs).
- Site files: `sitemap.xml` (every page), `robots.txt` (with `Sitemap:`), `llms.txt` (one line on what the
  site does + links to key pages).
- Content: the tool first, then *how to use it* in 3–5 steps, then a short FAQ answering the questions the
  intent note implies. **No invented stats, reviews or user counts** (`../../money/references/contracts/sell-real.md`).
- **Facts about other products or platforms come from their own docs, linked.** Fetch every external link
  yourself before deploy and keep only those that return 200 — a source link written from memory is a guess
  (the cadran.watch launch caught one). `--live` re-checks them after deploy and warns. Product facts about the user's own product come only from their material.
- Building inside an existing site: run the gate on the folder that is actually deployed; it honours a
  `.vercelignore` inside that folder (not one in a parent directory; negation lines disable ignoring, with a warning).
- Multi-language only when the user asks; every language version lists all versions plus `x-default`.

## 2 · Gate (machine-checked)
```bash
node <this skill's dir>/scripts/prepublish_check.mjs <build-dir> --base https://<final-domain> \
  [--compare <build-dir-of-each-other-site>]
```
Exit 1 → fix every `error` using its `fix` field, rebuild, re-run. **At most 3 rounds**; still failing →
stop and report the remaining issues (`status: "blocked"` headless). Warnings are fixed when cheap, otherwise
listed. Never deploy with errors.

## 3 · Deploy (requires `publish`; interactive = the user says go)
Deploy to the user's own host account (their Vercel / Cloudflare / Netlify). Never to an account the user
hasn't named. Each deploy appends one line to the project's `audit.jsonl` (permissions contract, rule 3).
Buying a domain is a `spend`-tier action — without that tier it stays in the human queue. Report the preview URL first; production only after the user (or the `publish` tier) says so.

## 4 · Live check (V3 or it isn't live)
```bash
node <this skill's dir>/scripts/prepublish_check.mjs --live https://<domain>
```
Exit 0 is the only thing that counts as "live" (it rejects SPA hosts that answer every path with HTML,
follows sitemap indexes, honours `X-Robots-Tag`, and warns when only the first 50 pages were checked). A failing domain is reported as not live yet — never smoothed
over (e.g. DNS not propagated).

## 5 · Human queue — what only the user can do (list them, with the exact click path)
| Step | Why | Blocks |
|---|---|---|
| Buy / point the domain (DNS records shown verbatim) | no domain → nothing is live | live check |
| Verify the site in Google Search Console and submit `sitemap.xml` | indexing visibility | measuring results |
| Same in Bing Webmaster Tools (also feeds several AI answer engines) | AI-answer visibility | — |
| Add analytics / consent if the user's market needs it | measurement / compliance | conversion data |
Each item is a `human_queue` entry headless; interactively, one short list at the end.

## 6 · After launch — the checker/fixer loop
The site's issues list (`prepublish_check --live` output, later search-console data from the SEO skill) is the
to-do file. Loop: check → fix → re-check; an item is closed only when the re-check passes. Schedule a weekly
re-check through the ops skill if the user wants it automated.

## Output (interactive)
```markdown
# Site launch · {domain} · {date}
## Keyword and intent           ← the one sentence
## Built                        ← pages, files, full paths; time spent per step
## Gate                         ← rounds run, final result (errors 0), warnings left
## Live                         ← --live result, or "not live yet: {reason}"
## Only you can do              ← the human queue
```
