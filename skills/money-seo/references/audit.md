# Mode: audit — the few changes most likely to grow traffic that converts

Adapted from OpenSEO's seo-audit / seo-report skills (installed plugin v1.0.28).

## 1 · Gather (cheapest first)
Search Console (queries, pages, positions, impressions — 3 months), analytics (which pages bring visitors who
convert), a live crawl (`prepublish_check --live <url>` for static sites), and live SERPs for the queries that
matter. Record market and date for each source. Paid tools only per SKILL.md rule 3.

## 2 · Candidates (5–10, from at least 3 kinds)
| Kind | Example |
|---|---|
| Page under-performing its demand | ranks 5–20 for a query with real impressions |
| Demand with no page | queries the site gets impressions for but no page answers |
| Winner to protect | a page already bringing converting visits — don't rewrite it |
| Access / indexing defect | noindex, robots block, broken canonical, pages missing from the sitemap |
| Next step for current visitors | high-traffic page with no path to the product |

For each: query/page · evidence (dated) · expected effect · effort · what would change the ranking if re-checked.
If one more lookup could reorder the list, do it before ranking.

## 3 · Choose 1–3
- **Only a real access or indexing blocker jumps the queue.** Crawler warnings and navigation tweaks with no
  evidence of lost traffic don't make the top three.
- Don't rewrite a page that already ranks in the top 3.
- Estimate impact honestly: search volume is not visits; position 15 → 8 is not "page 1 traffic".
- Every candidate ends somewhere: recommended, rejected (with the real reason), or "needs data: X".
- Before finalizing, have a separate agent argue for the strongest rejected candidate and check every
  diagnosis has a destination. Keep or change the list based on its argument, and say which.

## 4 · Report (markdown file; chat gets the top 3 + the path)
```markdown
# SEO audit · {site} · {market} · {date}
## Next SEO actions          ← 2–3 lines; the last one says what's already working
## Recommendations (1–3)     ← each: **Do this** (concrete change, file/page) / **Why** (evidence + expected effect + uncertainty)
## Evidence                  ← small table, market + date, estimates labelled
## What else we checked      ← candidate | outcome | reason
## How this was made         ← which numbers came from tools, which were checked live, what wasn't available
```
