# Contract: Commitments ledger

One ledger per project: `<project>/commitments.jsonl`, where `<project>` comes from
`money/scripts/state_path.mjs` (so `$SMTM_HOME` is honoured). Written by decision and portfolio work, reviewed
by `money-state due`, surfaced by `/money` at session start.

## Append-only; the newest line per id wins
Never rewrite or delete a line. A commitment's **current state = all its lines merged in file order** (later
fields overwrite earlier ones). Every reader must merge by `id` before filtering — reading only the first line
would show a finished commitment as still open.

## Create line (written only after the user confirms it, interactive mode only)
```json
{"id":"C-20261207-3f9a","created":"2026-12-07T10:00:00+11:00","due":"2027-01-20",
 "assumptions":["…what was believed at the time…"],
 "condition":"<observable, falsifiable criterion>","action":"<what happens if met / not met>",
 "source":"money-decide|money-portfolio","status":"open"}
```
- `id`: `C-<YYYYMMDD>-<4 random hex>` — never sequential numbers (two skills writing the same day would collide).
- `assumptions` is required (`[]` if truly none) — the review compares them with what actually happened.
- `due` is a calendar date, never a placeholder.

## Update line (written by `money-state due`)
```json
{"id":"C-20261207-3f9a","updated":"2027-01-20T09:00:00+11:00","status":"met|missed|extended",
 "evidence":"<what the user said>","due":"<new date, only when extended>","extensions":1}
```
Extending sets a new `due` and increments `extensions`. `extensions >= 2` → flag:
"Extended twice — the condition may be the wrong one."

## Due = merged status "open" (or "extended") and merged `due` ≤ today.
`node money-state/scripts/commitments.mjs due` implements exactly this; `… id` makes a contract-shaped id.

## Headless
No skill writes the ledger in headless mode. Proposed commitments go to `gives.proposed_commitments` (array of
create lines without `status`) for the caller to confirm and write.
