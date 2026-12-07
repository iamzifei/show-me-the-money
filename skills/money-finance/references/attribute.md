# Mode: attribute — where did the change come from

Adapted from the author's revenue-attribution method. Answers one question: **what moved the money.**
Not "how to grow" and not "is this business viable". First establish what happened; only then what to do.

## The formula (every business, different names)

```
revenue = customers × how much each customer buys × price
```

| Business | Customers | Volume per customer | Price |
|---|---|---|---|
| SaaS / API (seat or usage) | paying accounts | seats / usage units / orders per account | price per unit |
| E-commerce | buyers | items per order, repeat orders | price per item |
| Services / B2B | paying clients | volume or hours per client | rate after discount |
| Courses / info products | buyers | products per buyer, renewals | ticket price |
| Store / restaurant | visitors who bought | items per visit, visits per month | average ticket |
| Live selling | buyers | items per order | price × (1 − return rate) |

The three causes need **opposite** fixes — so nothing is recommended before the split:

| What fell | Means | Do | Doing it wrong |
|---|---|---|---|
| Customers | people left / stopped coming | win back, acquire | you cut price → existing customers pay less too |
| Volume per customer | they stayed, buy less | **ask them what changed on their side** (their slow season? splitting with a competitor?) | you buy acquisition → new customers leave for the same reason |
| Price | you changed price, discounted, FX, fees, a subsidy ended | **often nothing** | you panic about a drop you caused yourself last month |

## Axioms

1. **Totals lie; structure doesn't.** A flat total can hide old customers leaving and new ones replacing them.
2. **Every segment can fall while the total rises** (Simpson's paradox, 1951) — when the mix shifts toward
   high-value customers. **Whenever the total looks better, re-check by segment.**
3. **One month is mostly noise** (regression to the mean). Compare the change with this business's usual
   monthly swing; rank it against the last 6–12 months. Middle of the pack = noise.
4. **The killer is "down a little every month".** −3% looks like noise; six of them is −17%. Always check the
   multi-month trend, not just last month.
5. **Name the people and events.** "Customers −12%" is an observation. "8 of the 12 points are three long-time
   customers in the same industry who stopped in the same week" is an attribution. Can't get there → say so
   and list what to check next. For each attribution say: how it caused the change · what you'd see if true ·
   which alternative explanation it rules out · what action changes if it's believed.
6. **Explain increases too.** Many jumps are one-off (an annual prepayment, a back payment, a deal signed
   early). Treating a one-off as the new baseline makes next month look like a crash.

## Phases (stop after each)

**0 · Get splittable numbers (ask once).** Two periods (this vs last month, or vs same month last year); per
period: total revenue, number of paying customers / orders, any price change, discount or promotion.
Exports from Stripe, the store dashboard or a ledger are fine; order of magnitude is enough.
Line-item data is best (needed for axiom 5); with totals only, say attribution stops at the category level.
Long payment terms → ask: counted at signing, delivery or cash received? Mixing bases makes comparison meaningless.

For Stripe, run the script (read-only):
```bash
STRIPE_SECRET_KEY=sk_... node <this skill's dir>/scripts/stripe_attribute.mjs \
  --a 2026-10-01..2026-10-31 --b 2026-11-01..2026-11-30 --expect-account acct_XXXX
```
It prints the account id and display name first and **refuses to run until `--expect-account` matches** —
local keys are often from another product. Confirm the account with the user before reading numbers.

**1 · Three-factor split (compute, don't ask).** Contributions add up exactly to the total change (the script
uses log-mean weights). Tell it as one sentence, not a formula: "This month is down X. About Y is N fewer
customers, Z is existing customers each buying less, the rest is price." The biggest of the three is the
story; the other two get one line each.

**2 · Re-check by segment (mandatory when the total improved).** New vs existing; large vs small (top
customers individually); by channel / product / plan where available. Look for "total up, every segment
down" — if found, say it with weight: this is not growth, every part is shrinking and the mix hides it.

**3 · Trend (6–12 months).** Three or more months in the same direction = a trend even inside the noise band;
rank this month's change in its history; extrapolate six months at the current pace and **say the number**.

**4 · Down to people and events.** Customers fell → who left, when, warning signs beforehand, what they have in
common (industry, channel, who managed them). Volume fell → who buys less; **this can only be learned by
asking them** — recommend asking. Price moved → **first check whether you changed it** (price, discount,
fees, FX); it's the most forgotten step and the most common false alarm.

**5 · Report.**
```markdown
# Revenue attribution · {period}
## One-line conclusion
## Data and its limits        ← basis (signed / delivered / cash), coverage, line-item or totals
## Split                      ← customers | volume per customer | price: change and share of total change
## Segment re-check           ← mandatory if the total improved
## Trend (6–12 months)        ← same-direction run? rank? six-month extrapolation
## Who / what exactly         ← named (by role or id), or "not attributable yet — check X"
## Now
- Today: {one thing}
- This week: {one thing}
- **Do not do**: {actions this attribution rules out — e.g. no discounting when price wasn't the cause}
```
The **Do not do** line is mandatory: the biggest loss in a down month is often the panicked opposite action.

## Never
- Recommend anything before the split. Call one month a trend, or a multi-month slide noise.
- Stop at percentages when names are available. Treat a one-off as the new baseline.
- Contact customers (drafting the question is fine). Fill missing cells with guesses.
