# Contract: Headless mode and permission tiers

A money-* skill runs **interactive** (a person in a chat) by default. It runs **headless** when the request
carries `mode: headless` and a brief (inline JSON or a path), e.g. from a scheduler or a hosting backend.

## Headless rules
1. Ask nothing. Read every input from the brief. A missing input is written to `human_queue` and the run
   stops at the last safe point with `status: "needs_human"`. Never guess a missing fact (`sell-real.md`).
2. Return the result envelope from `handoff.md` — **all ten fields every time** (`skill, slug, status, summary, gives,
   artifacts, human_queue, actions, verification, todo_placeholders`), using `[]`, `{}` or `0` when empty — as the
   last fenced ```json block of the reply. **Before returning, validate it**:
   `node <money skill dir>/scripts/envelope.mjs '<the json>'` → fix every reported error and re-run until it prints
   `{"ok": true}`. Write markdown reports to files and list them in `artifacts`.
3. Append one line per outward-facing action to `~/.smtm/projects/<slug>/audit.jsonl`:
   `{"ts":…,"skill":…,"tier":…,"action":…,"target":…,"input_ref":…}`.
4. Respect the brief's `budget` (model spend, ad spend, messages sent). On hitting a limit, or after 3
   consecutive failures of the same step, stop with `status: "blocked"` and say which limit tripped.

## Permission tiers (granted by the caller in `brief.permissions`; default `draft`)

| Tier | Allows | Never allows without a higher tier |
|---|---|---|
| `draft` | Write files, open PRs, create drafts | Anything a third party can see |
| `publish` | Deploy pages, publish posts, send messages | Spending money |
| `spend` | Ad spend, domain purchase, paid APIs — within `budget` | Creating prices or taking payment |
| `charge` | Create products/prices, payment links, enable checkout | — |

Tiers are cumulative. Check the tier **before each action**, not once per run. An action above the granted
tier becomes a `human_queue` item instead.

Interactive runs: the person in the chat is the permission. The confirmation rules in `verification.md` apply.

## Brief (minimum fields)
```json
{ "mode": "headless", "slug": "acme", "language": "en", "goal": "…",
  "permissions": "draft", "budget": { "usd": 5, "messages": 0 }, "inputs": { } }
```
