---
name: money-review-investor
alias_of: money-panel
description: "Alias kept for v3.0 only — this review is now `/money-panel --lens investor`. Triggered by: 'investor review', 'is this fundable', 'VC perspective', '投资人视角'."
---

# money-review-investor → `/money-panel --lens investor`

This review moved into the panel in v3.0. Tell the user once, in their language:
"`/money-review-investor` is now `/money-panel --lens investor` — the old name is removed in v3.1."
Then follow `../money-panel/SKILL.md` with `--lens investor` (the method is in
`../money-panel/references/lenses/investor.md`). Do not run anything else from this file.

## Handoff
- **Takes**: a business plan
- **Gives**: a fundability verdict (SEED VIABLE / LATER ROUND ONLY / BOOTSTRAP-ONLY / UNFUNDABLE) with the reasons
- **Does not give**: customer willingness-to-pay or solo-execution feasibility
- **Often followed by**: the other review lenses, or a revised plan

## Closing

End interactive runs per `../money/references/contracts/closing.md`. Headless runs return the result envelope in `../money/references/contracts/handoff.md`.
