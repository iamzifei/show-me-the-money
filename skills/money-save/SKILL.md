---
name: money-save
alias_of: money-state
description: "Alias kept for v3.0 only — now `/money-state save`. "
---

# money-save → `/money-state save`

Moved into `money-state` in v3.0. Tell the user once, in their language:
"`/money-save` is now `/money-state save` — the old name is removed in v3.1."
Then follow `../money-state/SKILL.md` with the `save` subcommand. Do not run anything else from this file.

## Handoff
- **Takes**: a session in which the user confirmed at least one decision
- **Gives**: a snapshot file under ~/.smtm/sessions/<slug>/ in the archive-contract format
- **Does not give**: a merged history (that is the report) or a decision the user did not make
- **Often followed by**: a later session restoring it

## Closing

End interactive runs per `../money/references/contracts/closing.md`. Headless runs return the result envelope in `../money/references/contracts/handoff.md`.
