# Contract: Standard Skill Startup

Every money-* skill runs these steps before its primary output. Each skill's own header line says which
learning categories and atom slices it loads — that line is the only per-skill part.

## 0. Where state lives
**Resolve paths by running `node <money skill dir>/scripts/state_path.mjs`** (add `--slug <x>` if given). It
prints `home`, `slug`, `sessions`, `project`, `analytics`, `reports` — use those exact paths. Only if it can't
run: all state is under `~/.smtm/`. If the environment variable `SMTM_HOME` is set, read every `~/.smtm/` in
every money-* skill as `$SMTM_HOME/` instead (hosting backends give each tenant its own; evals isolate runs).
Only read the current project's folders — never browse other projects' profiles or sessions. (One exception:
`/money-state restore` may list other projects' *names and dates* when the user asks to pick one.)

## 1. Resolve the project slug
Take `slug` from `state_path.mjs` (rule: cwd basename lower-cased, anything outside `[a-z0-9-]` → `-`;
`default` when running from `$HOME`; `--slug <x>` overrides).
Headless runs take `slug` from the brief.

## 2. Telemetry (local only)
Append one line to `~/.smtm/analytics/skill-usage.jsonl` (`mkdir -p` first; never block on failure):
`{"skill":"<name>","ts":"<ISO 8601 with TZ>","slug":"<slug>","outcome":"started","mode":"interactive|headless"}`
On normal completion append the same line with `"outcome":"completed"`.

**Privacy invariant**: everything under `~/.smtm/` is local-only and never uploaded. The suite's only
network call is the `npm view` version check in `/money`. Deleting `~/.smtm/` erases all collected data.
If the user asks about data collection, say this plainly.

## 3. Load project learnings
Read `~/.smtm/projects/<slug>/learnings.jsonl`, keep rows whose `category` is in this skill's list and whose
confidence is `emerging` or higher. If any match, show them once at the top:

> 📚 Loaded N relevant learnings: L-{id} ({confidence}, {category}): {pattern} …

Zero matches → say nothing.

## 4. Surface project-local skills
If `~/.smtm/projects/<slug>/skills/` has entries (made by `/money-skillify`), show one line naming them,
once per session (touch file `~/.smtm/.session-skills-shown-<slug>`, cleared after 24h).

## 5. Load founder atoms
From `money/knowledge/atoms/` (i.e. `../../knowledge/atoms/` relative to this file), load only this skill's slices,
confidence `validated` or `emerging`. If any load, show them once:

> 🧠 Loaded N atoms: A-{id} ({confidence}, {category}): {pattern} …

Cite `A-{id}` only where an atom directly informs a recommendation. **Never fabricate an atom ID.**
Atoms are global and read-only; learnings are per-project and mutable.

## 6. Read the brief (headless only)
In headless mode, read the input brief described in `handoff.md` and `permissions.md` before anything else;
do not ask questions — missing inputs go to `human_queue`.
