# Contract: Closing a skill run

Replaces the old "Value Quantification" block (removed in v3.0 because it required time-saved estimates and
counterfactual failure stories that could not be verified — a sell-real violation).

## Interactive runs end with exactly this

```markdown
---
**Before → After**
- Before: {the state the user arrived with, in their own words}
- After: {what is now true — decisions made, files written (full paths), things ruled out}
- Not done: {anything promised or expected that did not happen; omit the line if nothing}

💾 `/money-state save` keeps this for next time · 🧭 `/money` picks the next step from what this run handed off
```

## Rules
1. **No estimates of value.** No "time saved", "weeks avoided", no "without this skill you would…".
   If nothing changed between Before and After, say so in one line and stop.
2. Every file mentioned is a full path that exists. Every decision listed is one the user actually made.
3. **Do not invoke or offer another money-* skill by name.** Choosing the next step is `/money`'s job
   (it reads this skill's `## Handoff` section). The one exception is the fixed `/money-state save` and `/money`
   footer above.
4. Skip the `/money-state save` hint if the user already saved this session.
5. Aborted runs ("never mind") and pure Q&A: no closing block at all.
6. Match the session language (`language.md`).

## Headless runs end with a JSON result instead
See `handoff.md` § Result envelope. The markdown report may still be written to a file, but the envelope is
the contract the caller reads.
