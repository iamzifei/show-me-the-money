---
name: money-review-operator
alias_of: money-panel
description: "Alias kept for v3.0 only — this review is now `/money-panel --lens operator`. Triggered by: 'operator review', 'can I actually do this solo', 'execution reality check', '操盘视角', '我能不能干得动'."
---

# money-review-operator → `/money-panel --lens operator`

This review moved into the panel in v3.0. Tell the user once, in their language:
"`/money-review-operator` is now `/money-panel --lens operator` — the old name is removed in v3.1."
Then follow `../money-panel/SKILL.md` with `--lens operator` (the method is in
`../money-panel/references/lenses/operator.md`). Do not run anything else from this file.

## Handoff
- **Takes**: a plan the user intends to run solo
- **Gives**: an execution verdict (SHIPPABLE NOW / WITH DESCOPE / NEEDS HIRE / WRONG STACK) with the descope list
- **Does not give**: market or pricing judgment
- **Often followed by**: a descoped plan, or the build

## Closing

End interactive runs per `../money/references/contracts/closing.md`. Headless runs return the result envelope in `../money/references/contracts/handoff.md`.
