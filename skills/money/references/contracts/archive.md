# Contract: Archive (session snapshots)

Used by `/money-state save` (write), `/money-state restore` (read) and `/money-state report` (merge). Location:
`~/.smtm/sessions/<slug>/<YYYYMMDD-HHMMSS>-<title>.md`. Frontmatter is fixed; do not improvise it.

```yaml
---
slug: <slug>
timestamp: <ISO 8601 extended with TZ, e.g. 2026-12-07T14:23:15+11:00>
title: <title verbatim>
source_skill: <money-* skill(s) that produced the conclusions, comma-separated>
status: in-progress | resolved | abandoned
confirmed_next: <a next step the USER explicitly chose in this session, verbatim; otherwise the literal: back to /money>
---
```

## The one rule that matters
`confirmed_next` records only a next step the user explicitly picked. A model recommendation the user did
not accept is **not** a decision: write `back to /money` and, if useful, mention the recommendation under
`## Open hypotheses` as "suggested, not chosen". "You decide" / "你看着改" is not a choice.

Legacy snapshots (v2.x) carry `next_skill:` instead. Treat it as a suggestion, never as a decision.

## On restore
`/money-state restore` shows the state and stops. It never runs `confirmed_next` by itself; it asks the user
whether to continue with it (one yes/no), or hands back to `/money` when the value is `back to /money`.

## Body sections (in this order)
`## Business state` · `## Confirmed conclusions` (prefix `(new)` / `(reaffirmed)`) · `## Ruled out` ·
`## Open hypotheses` · `## Next move` · `## Notes`. Empty sections say `(none yet)`.
