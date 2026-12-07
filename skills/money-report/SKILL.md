---
name: money-report
alias_of: money-state
description: "Alias kept for v3.0 only — now `/money-state report`. Triggered by: 'package this up', 'make me a report', 'export for partner', 'give me the deliverable', '出报告', '打包', '整理一份', '给合伙人看的'."
---

# money-report → `/money-state report`

Moved into `money-state` in v3.0. Tell the user once, in their language:
"`/money-report` is now `/money-state report` — the old name is removed in v3.1."
Then follow `../money-state/SKILL.md` with the `report` subcommand. Do not run anything else from this file.

## Handoff
- **Takes**: a project with one or more saved snapshots
- **Gives**: one merged, dated markdown report under ~/.smtm/reports/<slug>/
- **Does not give**: new analysis or decisions
- **Often followed by**: sharing with a partner or a periodic review

## Closing

End interactive runs per `../money/references/contracts/closing.md`. Headless runs return the result envelope in `../money/references/contracts/handoff.md`.
