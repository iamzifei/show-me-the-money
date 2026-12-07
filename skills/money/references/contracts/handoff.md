# Contract: Handoff (what a skill takes, what it hands over)

Every money-* skill has a `## Handoff` section with exactly these four lines:

```markdown
## Handoff
- **Takes**: <the state this skill expects on arrival, e.g. "an idea with a named customer">
- **Gives**: <what is true when it finishes, e.g. "a priced plan in docs/strategy/…">
- **Does not give**: <the nearest thing people expect from it but must get elsewhere>
- **Often followed by**: <the deliverable that usually comes next — a deliverable, not a skill name>
```

`/money` reads these sections (via `money/scripts/route_candidates.mjs`) to work **backwards** from the
user's end goal: find the skill whose *Gives* matches the goal, check whether its *Takes* is already true,
and if not, recurse. Steps the user already has are skipped.

Skills never name another skill in their output to decide what happens next (see `closing.md`).

## Result envelope (headless runs)

A headless run returns one JSON object, valid against `money/references/contracts/result.schema.json` —
copy this shape exactly (`human_queue` items have exactly `what`, `why`, `blocks`; `gives` is an object):

```json
{
  "skill": "money-diagnose",
  "slug": "acme",
  "status": "completed | needs_human | blocked | failed",
  "summary": "one paragraph, plain language",
  "gives": { "...": "skill-specific structured output" },
  "artifacts": ["/abs/path/written/file.md"],
  "human_queue": [
    { "what": "Set the DNS A record for acme.io", "why": "site cannot go live", "blocks": "deploy" }
  ],
  "actions": [
    { "tier": "draft", "what": "wrote landing page PR", "ref": "https://…" }
  ],
  "verification": "V0 | V1 | V2 | V3",
  "todo_placeholders": 0
}
```
