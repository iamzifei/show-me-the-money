---
name: money-review-customer
alias_of: money-panel
description: "Alias kept for v3.0 only — this review is now `/money-panel --lens customer`. Triggered by: 'customer review', 'would they pay', 'pricing reality check', '客户视角', '会付费吗'."
---

# money-review-customer → `/money-panel --lens customer`

This review moved into the panel in v3.0. Tell the user once, in their language:
"`/money-review-customer` is now `/money-panel --lens customer` — the old name is removed in v3.1."
Then follow `../money-panel/SKILL.md` with `--lens customer` (the method is in
`../money-panel/references/lenses/customer.md`). Do not run anything else from this file.

## Handoff
- **Takes**: a plan with a named ICP and a price
- **Gives**: a would-they-pay verdict (PAY NOW / PAY WITH FRICTION / WOULDN'T PAY / WRONG ICP) with the reasons
- **Does not give**: fundability or execution feasibility
- **Often followed by**: a revised price or ICP, or the other review lenses

## Closing

End interactive runs per `../money/references/contracts/closing.md`. Headless runs return the result envelope in `../money/references/contracts/handoff.md`.
