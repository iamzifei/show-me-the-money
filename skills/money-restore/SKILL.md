---
name: money-restore
alias_of: money-state
description: "Alias kept for v3.0 only — now `/money-state restore`. Triggered by: 'continue from last time', 'where did we leave off', 'pick up from before', 'resume', '接着上次', '续上', '之前的结论', '上次诊断到哪了'."
---

# money-restore → `/money-state restore`

Moved into `money-state` in v3.0. Tell the user once, in their language:
"`/money-restore` is now `/money-state restore` — the old name is removed in v3.1."
Then follow `../money-state/SKILL.md` with the `restore` subcommand. Do not run anything else from this file.

## Handoff
- **Takes**: a new session in a project with saved snapshots
- **Gives**: the saved state on screen, with the decided next step if — and only if — the user confirmed one
- **Does not give**: any action; it stops after showing the state
- **Often followed by**: the user continuing the decided step, or choosing a new one

## Closing

End interactive runs per `../money/references/contracts/closing.md`. Headless runs return the result envelope in `../money/references/contracts/handoff.md`.
