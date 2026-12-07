---
name: money-portfolio
description: "Portfolio checkup for founders running more than one product, client or revenue line. Three modes: allocate (where the scarce resource — time, cash, capacity — should go, and which line to cap or cut, with every 'invest more' naming where the resource comes from), concentration (how much revenue hangs on one customer, channel or product, months of runway if the biggest leaves, and a do-not-touch list), dependency (who can change your business without asking — platforms, upstream APIs, payment rails, key people — with switching cost and time for each). Use when the user says 'which product should get my time', 'should I kill this line', 'spread too thin', 'one client is most of my revenue', 'what if my biggest customer leaves', 'what if this platform/API cuts me off', '该投哪个', '大客户风险', '依赖体检', '被卡脖子'."
---

# Money Portfolio — Several Lines, One Scarce Resource

> **Startup**: one call — `node ../money/scripts/startup.mjs money-portfolio` (add `--mode headless` when running headless). It resolves state, writes telemetry and returns the relevant learnings, atoms (cite `A-{id}` only where one directly informs a call), project skills, and when to read each shared contract. **Don't read the contracts up front**; read one only when its trigger in `readWhen` applies. Finish with `node ../money/scripts/startup.mjs money-portfolio --outcome completed`.
>
> **Sell real**: per `../money/references/contracts/sell-real.md` — **never invent a number to fill a table**. Missing = "no data", and the judgement that depends on it is downgraded to an inference.

Looked at one at a time, every line is "doing OK". Put together, the founder is feeding five lines and none gets enough. This skill only answers questions that need **more than one line, customer or dependency on the table at once**. It does not diagnose a single line's growth and does not judge whether an idea is worth starting.

## Pick the mode

| The user is asking… | Mode | Method |
|---|---|---|
| where time / cash / capacity should go; what to grow, cap or cut | `allocate` | `references/allocate.md` |
| how much revenue depends on one customer, channel or product | `concentration` | `references/concentration.md` |
| who can change prices, rules or access without asking them | `dependency` | `references/dependency.md` |

Unclear → ask one question: "Is the worry *where to spend effort*, *who pays you*, or *who you rely on*?"
A platform (marketplace, app store, ad network) is checked in **both** concentration (revenue it brings) and dependency (whether it can cut you off).

## Rules shared by all three modes

0. **Numbers come from the user or from arithmetic on the user's numbers.** Targets you *propose* are labelled
   "proposed"; thresholds from the method (e.g. mismatch > 2) are labelled as the method's rule; anything the
   user didn't give and you can't compute is `unknown` / `unassessed`, never a typical-industry figure.
1. **Ratios over absolutes in the output.** Shares, ratios and months of runway carry the analysis; raw amounts stay in the working, not the report, unless the user asks. Refer to customers and suppliers by role ("largest customer", "upstream API") — never by real name in anything written to a file.
2. **Every claim of "safe" or "fine" needs a number behind it.** "Should be OK" is recorded as *unassessed*.
3. **Stop only when the next phase needs the user.** If a phase needs a number or a confirmation the user hasn't given, stop there with the finding and one question. If the user already supplied what the next phase needs, keep going to the end — don't make them re-confirm data they just gave. Assumptions you had to make (e.g. "time is the constraint") are stated in one line and the analysis continues on them.
4. **Do not act.** No pricing changes, no emails to customers or suppliers, no account changes. Drafts only, and only if asked.
5. **Pre-commitments are the deliverable.** Each mode ends with dated, falsifiable triggers ("by {date}, if {metric} < {x}, do {action}"), written now while calm. Once the user confirms them, they are appended to the commitments ledger per `../money/references/contracts/commitments.md` (same format as decision commitments, including `assumptions`).
6. **One thing this month.** Every report ends with the single change to make first, and why.

## Output skeleton (fill per mode)

```markdown
# Portfolio checkup ({mode}) · {date}
## Data and its limits        ← first: what each number is based on, what can't be measured
## Finding                    ← mode-specific tables
## Calls                      ← per line / customer / dependency, with its trigger
## Pre-commitments            ← dated, falsifiable; written to the ledger after the user confirms
## Do not do                  ← actions this finding rules out
## The one thing this month
```

## Headless
Per `../money/references/contracts/permissions.md`. Inputs live in `brief.inputs` (`lines[]`, `customers[]`, `dependencies[]`, `fixed_costs`, `cash`). Missing required numbers → `human_queue`, `status: "needs_human"`. Never ask, never guess. `gives` = `{ "mode", "constraint", "calls": [...], "proposed_commitments": [...], "one_thing" }` — never write the ledger headless.

## Handoff
- **Takes**: two or more running lines, customers or dependencies, with at least rough numbers (revenue share, resource use, or switching facts)
- **Gives**: the binding constraint and a balanced allocation, or concentration runway and a do-not-touch list, or a dependency register with switching cost/time — plus dated pre-commitments and one action for this month
- **Does not give**: growth tactics for a single line, why revenue moved this month, or a go/no-go on one specific decision
- **Often followed by**: a decision on one specific line or customer, or a review on the pre-commitment due date

## Closing

End interactive runs per `../money/references/contracts/closing.md` (Before → After, no value estimates). Headless runs return the result envelope in `../money/references/contracts/handoff.md`.
