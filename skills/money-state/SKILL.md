---
name: money-state
description: "Keep business decisions across sessions. save: checkpoint the conclusions the user confirmed (and only those) to ~/.smtm/sessions/<project>/. restore: show the last saved state in a new session and stop — never runs anything by itself. report: merge all saved snapshots into one dated, shareable report. due: list commitments whose review date has arrived and ask only whether each condition was met. Triggered by: 'save this', 'checkpoint', 'lock it in', 'continue from last time', 'where did we leave off', 'resume', 'make me a report', 'what's due', '保存', '存档', '接着上次', '续上', '出报告', '到期了吗'."
---

# Money State — Decisions That Survive the Session

> **Startup**: one call — `node ../money/scripts/startup.mjs money-state` (add `--mode headless` when running headless). It resolves state, writes telemetry and returns the relevant learnings, atoms (cite `A-{id}` only where one directly informs a call), project skills, and when to read each shared contract. **Don't read the contracts up front**; read one only when its trigger in `readWhen` applies. Finish with `node ../money/scripts/startup.mjs money-state --outcome completed`.
>
> **Archive format**: every snapshot follows `../money/references/contracts/archive.md`. The one rule: **only a next step the user explicitly chose is recorded as decided** (`confirmed_next`); everything else is a suggestion.

Three layers of memory, each with one home — don't mix them:

| Layer | What | Where | Managed by |
|---|---|---|---|
| Snapshot | this session's confirmed decisions | `~/.smtm/sessions/<slug>/*.md` | `save` / `restore` / `report` |
| Commitment | a dated, falsifiable "on {date}, check {condition}" | `<project>/commitments.jsonl` (contract: `commitments.md`) | written by decision/portfolio work after the user confirms; reviewed by `due` |
| Learning | a reusable pattern, true beyond this session | `~/.smtm/projects/<slug>/learnings.jsonl` | the learnings skill |

## Subcommands

| Command | Does | Method |
|---|---|---|
| `/money-state save [title]` | write a snapshot of confirmed decisions; refuse if nothing was decided | `references/save.md` |
| `/money-state save list` | list this project's snapshots with indices | `references/save.md` |
| `/money-state restore [N]` | show the newest (or N-th) snapshot and stop | `references/restore.md` |
| `/money-state restore list` | list snapshots; if none here, may list other projects' names and dates | `references/restore.md` |
| `/money-state report` | merge all snapshots into `~/.smtm/reports/<slug>/<date>.md` | `references/report.md` |
| `/money-state due` | review commitments that have come due | below |

No subcommand: infer from the request ("save", "continue", "report", "what's due"); if unclear, ask one question.

## `due` — reviewing commitments

1. Run `node <this skill's dir>/scripts/commitments.mjs due` — it reads the ledger (path via `state_path.mjs`),
   merges lines by `id` (newest fields win, per `../money/references/contracts/commitments.md`) and returns
   the due items with their flags. Only if it can't run, do the same merge by hand.
   None → say "Nothing due" and the next due date, and stop.
2. For each due row, show: the commitment, the assumptions written at the time, the condition.
   Ask **one** question: "Was the condition met? (yes / no / can't tell yet — what number would tell?)"
   Do **not** reopen the decision itself — that was the point of writing it down while calm.
3. Record the answer by appending an update line exactly as the commitments contract defines it (extending sets
   a new `due` and increments `extensions`; the second extension is flagged). Never rewrite history.
4. Missed → state the action the commitment named, and ask whether to do it now (yes/no). Assumptions that
   proved wrong are candidates for a learning; offer it, don't write it.

`/money` should offer `due` at the start of a session when any open commitment is past its date.

## Headless
Per `../money/references/contracts/permissions.md`. `save` in headless mode writes only conclusions present in
`brief.inputs.conclusions` (never infers them), with `confirmed_next: back to /money` unless the brief carries
an explicit `confirmed_next`. `restore` returns the snapshot in `gives.snapshot`. `due` returns due items in
`gives.due` and never records an outcome without `brief.inputs.outcomes`.

## Handoff
- **Takes**: a session with confirmed decisions (save), a new session in a project with snapshots (restore), several snapshots (report), or open commitments past their date (due)
- **Gives**: a snapshot file in the archive-contract format; the saved state shown with only user-confirmed next steps; one merged dated report; or each due commitment marked met / missed / extended
- **Does not give**: new analysis, reusable learnings, or any action taken on the user's behalf
- **Often followed by**: the user continuing the step they had decided, or a fresh choice of next step

## Closing

End interactive runs per `../money/references/contracts/closing.md` (Before → After, no value estimates). Headless runs return the result envelope in `../money/references/contracts/handoff.md`.
