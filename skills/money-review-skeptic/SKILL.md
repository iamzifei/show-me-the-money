---
name: money-review-skeptic
alias_of: money-panel
description: "Alias kept for v3.0 only — this review is now `/money-panel --lens skeptic`. Triggered by: 'skeptic review', 'devil's advocate', 'what would kill this', 'red team this', '泼冷水', '杀手在哪'."
---

# money-review-skeptic → `/money-panel --lens skeptic`

This review moved into the panel in v3.0. Tell the user once, in their language:
"`/money-review-skeptic` is now `/money-panel --lens skeptic` — the old name is removed in v3.1."
Then follow `../money-panel/SKILL.md` with `--lens skeptic` (the method is in
`../money-panel/references/lenses/skeptic.md`). Do not run anything else from this file.

## Handoff
- **Takes**: a plan that has passed the other reviews
- **Gives**: the kill risks (EXISTENTIAL / SOLVABLE / LOW-RISK / WRONG QUESTION) and what everyone avoided saying
- **Does not give**: a balanced or encouraging view
- **Often followed by**: mitigations for the named risks, or a go/no-go

## Closing

End interactive runs per `../money/references/contracts/closing.md`. Headless runs return the result envelope in `../money/references/contracts/handoff.md`.
