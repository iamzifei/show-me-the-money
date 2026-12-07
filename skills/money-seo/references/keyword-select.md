# Mode: select — the keyword a page can actually win

Adapted from OpenSEO's keyword-research / competitive-landscape skills (installed plugin v1.0.28), plus the
cadran.watch launch (2026-12-07). **Difficulty and volume are inputs; the decision is whether a page like this,
on a site like this, can reach page 1 for searchers it can satisfy.**

## 1 · Seeds
- Existing site with Search Console: start from its own queries ranking **5–20 with ≥ 50 impressions** — the
  cheapest wins. New site: skip.
- 3–5 seeds from the product's own words and the customer's problem moment ("bedside clock", not "Cadran").
- Paid keyword data is `spend` (SKILL.md rule 3): quote the cost first.

## 2 · Expand and cut
Pull related keywords per seed, then delete before ranking: other products' brand names, wrong meaning
(physical "wall clock" for a phone app), wrong country/language, and anything whose intent the product can't
satisfy. Variants sharing one volume bucket count once. Missing values stay `unknown`.

## 3 · Read the SERP (the step that decides)
For each finalist (3–5), read the live first page and record **query · market · date · top 3**:
1. **Format match.** Do the results look like the page you'd build (a tool, a how-to, an app listing)? If page 1
   is all app-store listings or all long reviews and you're building something else, it's the wrong keyword.
2. **Room for a small site.** Are there forums, thin pages, videos, dated posts or small sites in the top 10?
   All big brands and big media → skip for a new or small domain.
3. **Click-eaters.** AI overview, featured snippet, video carousel, local pack, Google's own widget — the more
   of them, the fewer clicks; downgrade.
4. **The pain the SERP shows.** People-also-ask and forum titles reveal what the top results fail to answer
   — that gap is the page's angle.
These thresholds are a starting rule, not validated: recalibrate after 3–5 real launches (log the outcome as a
learning).

## 4 · Decide
| Keyword | Intent sentence | Volume (source, market) | KD | SERP format | Weakest top-10 result | Click-eaters | Page to build / reuse |
|---|---|---|---|---|---|---|---|

Pick **one primary** (plus close variants it can also serve) and list every rejected finalist with its reason.
Write the intent sentence: *"Someone searching `{keyword}` wants to {task} and leaves happy when {outcome}."*
Group keywords by SERP intent, not by a fixed homepage/blog template; each group maps to an existing page,
a new page, or "not now". With several sites, check no two of them target the same query (if Search Console
shows the same query earning impressions on two of your domains, they compete — fix before building).

## Worked example (2026-12-07, US — an illustration of the method; numbers are that day's third-party estimates, not targets)
Record: `docs/runs/2026-12-07-site-mode-real-launch-cadran.md` in the show-me-the-money repo (not shipped).
cadran.watch (iPhone desk-clock app). Seeds: desk clock app · standby clock iphone · analog clock app · watch
face clock · bedside clock app (~270 credits). Finalists and outcome:
- **iphone nightstand mode** — 5,400/mo, KD 4. SERP: Apple support #1, then videos, Reddit, how-to sites; no
  desk-clock app page; Reddit pain "you have to tap the screen to bring up the time again". **Chosen**, with
  **iphone standby mode** (4,400, KD 2) served by the same page.
- clock app for iphone — 1,900, KD 18: page 1 is App Store listings (format mismatch for a web page). Rejected.
- clock widget (2,900, KD 15), always on display iphone (2,400, KD 21): weaker product fit. Rejected for now.
