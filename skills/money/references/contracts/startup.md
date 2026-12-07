# Contract: Standard Skill Startup

**Normal path — one call:**
```bash
node <money skill dir>/scripts/startup.mjs <skill> [--mode headless] [--slug x]
```
It prints one JSON object:
- `state` — `home`, `slug`, `sessions`, `project`, `analytics`, `reports` (honours `$SMTM_HOME`; use these exact paths)
- `learnings` — this project's learnings for the skill's categories, confidence `emerging` or higher
- `atoms` — up to 8 founder atoms for the skill's slices (cite `A-{id}` only where one directly informs a call; never invent an id)
- `projectSkills` — project-local skills made by the skillify skill (mention once if any)
- `readWhen` — which shared contract to read, and when
- `headless` (only with `--mode headless`) — the rules for unattended runs and the result-envelope template

It also appends the `started` telemetry line. At the end of a normal run:
`node <money skill dir>/scripts/startup.mjs <skill> --outcome completed`.

Show loaded learnings/atoms to the user only if there are any (one short list); say nothing otherwise.

**Do not read the other contracts at startup.** Read each when its trigger happens:

| Contract | Read when |
|---|---|
| `sell-real.md` | before writing anything a third party will read |
| `verification.md` | before reporting that something was built, deployed, sent or checked |
| `closing.md` | when finishing an interactive run |
| `archive.md` | when saving or restoring a session |
| `commitments.md` | when writing or reviewing a dated commitment |
| `handoff.md` / `permissions.md` | only if the headless block from startup isn't enough |
| `language.md` | only if the language to answer in is unclear |

**Privacy invariant**: everything under the state home is local-only and never uploaded. The suite's only
automatic network call is the `npm view` version check in `/money`. Deleting `~/.smtm/` erases all collected data.

## Fallback (no Node available)
1. State lives under `~/.smtm/` (or `$SMTM_HOME`); slug = cwd basename lower-cased, anything outside `[a-z0-9-]` → `-`;
   `default` when running from `$HOME`. Only read the current project's folders (exception: `/money-state restore`
   may list other projects' names and dates when asked).
2. Telemetry: append `{"skill","ts","slug","outcome":"started","mode"}` to `analytics/skill-usage.jsonl`; never block on failure.
3. Learnings: `projects/<slug>/learnings.jsonl`, rows in the skill's categories, confidence `emerging`+.
4. Project skills: `projects/<slug>/skills/`.
5. Atoms: `money/knowledge/atoms/atoms_<slice>.jsonl`, confidence `validated`/`emerging`.
