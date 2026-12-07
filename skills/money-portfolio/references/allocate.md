# Mode: allocate — where the scarce resource goes

Adapted from the author's portfolio method. Each rule names the public theory it rests on; say it to the
user in plain words ("find the one thing that limits you"), never as jargon.

## Axioms

1. **Find the binding constraint first** (Goldratt, *The Goal*, 1984 — output is set by the narrowest step;
   optimizing anything else changes nothing). Don't assume it is time.

   | Business | Usual constraint | Usual failure |
   |---|---|---|
   | Software / API / SaaS | founder hours | effort spread so no line gets enough |
   | Courses / consulting | deliverable hours (1:1 doesn't scale) | sells well, delivery chokes, no repeat |
   | E-commerce / live selling | cash tied in stock, payback time | stock everywhere, no cash |
   | Retail / restaurant / store | location + cash flow | profitable on paper, cash runs out first |
   | Factory / B2B | capacity + payment terms | profit without cash, receivables kill it |

   **One question settles it:** "If orders doubled tomorrow, what breaks first?"
   Then test the first answer twice — it is usually *the last thing that hurt*, not the constraint:
   - **Can it be bought?** (servers, contractors, rented equipment) → a cost, not the constraint. But flag the
     part money can't buy (bugs that only appear under load turn into firefighting hours).
   - **Is it actually binding now?** Compute its share of the total (a few hours a week of support only binds if volume grows several-fold).
   If the user's answer isn't the real constraint, say so and say what is — every later number is in its unit.
   Mixed businesses (online + store) get a constraint **per segment**.

2. **Two kinds of hours** (Little's law, 1961: work in progress = arrival rate × time in system).
   *Chosen* hours (you decide where they go) vs *forced* hours (support, refunds, firefighting, chasing
   payment — they arrive with volume and you can't refuse them). Ask and record them separately; forced hours
   are what usually stop expansion.

3. **Cash is not profit** (cash conversion cycle, Richards & Laughlin 1980: inventory days + receivable days −
   payable days). For physical lines, ask how long an investment takes to come back as cash — payback beats margin.

4. **The portfolio answer often contradicts the single-line answer.** A low-growth line with steady cash may
   be feeding the others; a great-looking line that eats 60% of attention for 20% of revenue is a liability.
   Compute the portfolio first, then look at lines.

5. **Marginal, not cumulative** (marginal analysis / opportunity cost). "40% of revenue" is not a reason to
   invest; "what did the last extra hours add?" is. Before calling a marginal return zero, check which case:

   | Case | Looks like | Do |
   |---|---|---|
   | **The experiment never ran** | lots of work, but nobody saw it (not indexed, not listed, ads never served) | fix the path first — hours of work; ROI is meaningless until then |
   | **The method doesn't work** | path works, traffic arrives, nobody converts | the return really is negative → set a kill trigger |

6. **Investment-stage lines can't use the revenue ratio** (denominator is zero). Judge them on three things,
   and a missing one means nobody is accountable for the spend:
   **stake** (share of the constraint — a number, not "not much"), **deadline** ("when it's done" = no
   decision), **kill criterion** (a falsifiable number on that date).

7. **Some effort belongs to no line** — sales calls, invoicing, bookkeeping, tooling. List it as its own row
   ("cross-line overhead"), never spread across lines. If it keeps growing, sales is sliding back from
   product to manual work.

8. **Doing nothing is not free.** Every line has a maintenance floor (support, incidents, dependency updates,
   renewals, rent, base salaries). Allocatable = total − all maintenance floors. In the author's experience the first count overestimates it a lot
   (general pattern, not a number for this user) — this is often the "oh" moment.
   (Sunk cost is ignored when deciding; maintenance cost is always counted. Mixing them up is the classic error.)

9. **Killing is always harder than not killing** (sunk-cost fallacy, Arkes & Blumer 1985; commitment devices,
   Schelling 1960; falsifiability, Popper 1934). Write the kill trigger now, as a number and a date; execute
   on the date without re-debating. "Still no traction" is not falsifiable; "by 30 June, MRR < $500" is.

10. **A line that is one customer is a customer, not a line.** Flag high concentration and downgrade that
    line's stability; the full treatment is concentration mode.

## Phases (stop only where the next phase needs the user — see SKILL.md rule 3)

**0 · Constraint, then inventory.** Constraint first (axiom 1). Then per line: name, last full month's revenue
(order of magnitude is fine; zero is allowed — investment stage), and its use of the constraint. Then ask
separately for cross-line overhead and forced hours (axioms 2, 7). Prefer logs, calendars, tickets, ledgers
over self-report; when both exist, show the gap — it is often the most useful finding. Don't ask for margins,
CAC, customer counts yet. If the constraint is cash, Phase 1 also needs inventory / receivable / payable days.

**1 · Numbers (compute, don't ask).** Classify each line: *mature* (has revenue), *investment-stage*, or
*cross-line overhead*. For mature lines:

| Metric | How |
|---|---|
| Revenue share | line revenue ÷ total revenue |
| Constraint share | line's use ÷ **total** constraint (including investment lines and overhead — not just mature lines) |
| Mismatch | constraint share ÷ revenue share — ≈1 matched · **>2 eating disproportionate attention** · <0.5 starved |
| Marginal return | what moved after the last clear increase in input; none → "no history, inference only" |

Plus: allocatable = total − Σ maintenance floors. Show the table and stop — it often answers the question.

**2 · One call per line (one at a time).**

| Mature line | When | Must also give |
|---|---|---|
| Grow | marginal return positive and not flat; mismatch < 1 | **which line the extra resource comes from, and how much** |
| Maintain | steady, flat increments; mismatch ≈ 1 | the maintenance ceiling that triggers a re-review |
| Shrink | mismatch > 2, or flat but still consuming | to what level, which work stops |
| Kill | negative return / no traction / maintenance > revenue | exit plan: existing customers, date |

| Investment line | When | Must also give |
|---|---|---|
| Raise the stake | path works, early signal positive | resource source + next checkpoint metric |
| Continue, capped | still inside the test window | cap (share of constraint) + deadline |
| Diagnose first | big spend, zero return, path may not work (axiom 5) | one ≤ half-day diagnostic; no new spend until it's done |
| Stop | path works, deadline passed, criterion missed | exit plan + what was learned (log it as a learning) |

"Squeeze it in" is never a source: squeezed hours come out of maintenance (sleep, upkeep) and come back next
month as incidents. **If every line ends up Grow or Maintain, the job isn't done — go back.**

**3 · Balance the constraint (the core move).**
```
allocatable N
+ grow needs          a
− shrink releases     b
− kill releases       c   (takes effect after the exit period — exits cost extra effort first)
= balance             N − a + b + c
```
Negative → not feasible; cut more or grow less. Never deliver a plan that doesn't balance. If the constraint
is cash, also lay out inflows/outflows **by month** — a plan that balances in total can still die in week 3.
Balance > 20% of the total → maintenance was probably underestimated; a new line still has to prove the
existing ones are fully fed.

**4 · Report** using the skeleton in SKILL.md, with these tables: constraint verdict (first answer → why it
changed; what can be bought), mature lines (revenue share, constraint share, mismatch, marginal return,
concentration flag), investment lines (share, months in, path working?, deadline, kill criterion), resource
map (mature / investment / content / overhead / tooling — must sum to 100%), calls, the balance, pre-commitments,
the one thing this month.

## Never
- Accept a "grow" with no resource source. Deliver a plan with a negative balance.
- Count kill releases in the current period. Fill a cell with a plausible guess.
- Pretend industry expertise (kitchen workflow, factory scheduling) — ask the user for that number.
