---
name: money-upgrade
description: "Auto-update the show-me-the-money skill suite to the latest version. One command checks npm for a new version, downloads it, replaces the installed skills, and shows what changed. Use when the user wants to update skills, check for new versions, or says 'upgrade money', 'update skills', 'latest version', 'auto-update', or 'check for updates'."
disable-model-invocation: true
---

# Money Upgrade — Auto-Updater

> **Startup**: one call — `node ../money/scripts/startup.mjs money-upgrade` (add `--mode headless` when running headless). It resolves state, writes telemetry and returns the relevant learnings, atoms (cite `A-{id}` only where one directly informs a call), project skills, and when to read each shared contract. **Don't read the contracts up front**; read one only when its trigger in `readWhen` applies. Finish with `node ../money/scripts/startup.mjs money-upgrade --outcome completed`.

One command updates every money-* skill to the latest published version. No manual file copying, no version comparison by hand, no risk of partial installs.

## What this skill does

When the user invokes `/money-upgrade`, run the three steps in order:

1. **Read the installed version** — `cat ~/.claude/skills/money/VERSION` (v3+; older installs: `version` in `~/.claude/skills/.smtm-manifest.json`, else unknown)
2. **Check npm for the latest version** — `npm view @orrisai/show-me-the-money version`
3. **If outdated, run the auto-updater** — `npx @orrisai/show-me-the-money@latest update`

The CLI (`bin/cli.js` → `lib/installer.js`) does the actual work: it refuses to overwrite files the user edited, backs up the old version to `~/.smtm/backups/<time>/`, swaps every skill in atomically and rolls everything back if any step fails. Symlinked skill folders (developer checkouts) are left alone. This skill is the user-facing wrapper that decides when to call it.

## The full auto-update command

This is the single command that does everything — version check, download, replace, verify:

```bash
npx @orrisai/show-me-the-money@latest update --yes
```

Run it for the user after they confirmed (see below) — `--yes` because the confirmation already happened in chat. It prints the before/after versions, lists which skills were re-installed, and exits cleanly.

## Workflow

### Step 1 — Print current state

```
Current installation:
  Version: v{current}
  Location: ~/.claude/skills/
  Skills installed: {count}

Checking npm for updates...
```

### Step 2 — Check for updates

Run `npm view @orrisai/show-me-the-money version` (no arguments needed). Capture stdout. Compare to the local VERSION.

If equal, exit with:

```
✅ You're on the latest version (v{version}). Nothing to update.
```

If different (local < remote), proceed to Step 3.

### Step 3 — Run the updater

```bash
npx @orrisai/show-me-the-money@latest update --yes
```

The CLI prints its own progress. Exit code 2 = the user edited installed files and nothing changed: show the list, and only re-run with `--force` if the user agrees (their edits are backed up either way). Exit code 1 = failed and rolled back; the old version is intact. After it returns, verify success:

- Check that `~/.claude/skills/money/VERSION` now matches the latest npm version (report V3 only after reading it back)
- Confirm all skill directories are present in `~/.claude/skills/`

### Step 4 — Show what changed

After update succeeds, fetch the release notes for the new version and summarize:

```bash
curl -s https://raw.githubusercontent.com/iamzifei/show-me-the-money/v{version}/CHANGELOG.md | head -80
```

If CHANGELOG.md isn't available, fall back to the README's "What's new" section. Present the highlights in 5-10 bullets — not the full diff.

### Step 5 — Remind to restart

```
✅ Updated to v{new}.

To pick up the new skills, restart Claude Code (or run /reload-plugins if available).

What's new in this version:
- [bullet 1]
- [bullet 2]
- ...

Run /money to start using the updated suite.
```

## Manual fallback

If the auto-updater fails (npm offline, registry issue, permission error), fall back to the manual path. Read the error message and surface ONE specific reason it failed — not a wall of generic recovery options.

Common failures and the response:

| Failure | Diagnostic | Response |
|---|---|---|
| `npm: command not found` | Node/npm not installed | "Install Node.js from nodejs.org first, then re-run `/money-upgrade`." |
| Network unreachable | No internet or npm registry down | "Can't reach npm registry. Check your network — registry status: https://status.npmjs.org." |
| EACCES on `~/.claude/skills/` | Permission denied on the skills dir | "Permission denied writing to `~/.claude/skills/`. Run `sudo chown -R $(whoami) ~/.claude/` then re-run." |
| Tag exists but install fails | Likely a publish race or a broken release | "Latest release has an install issue. Run `npx @orrisai/show-me-the-money@{previous-stable}` to pin to the prior version." |

## Rollback

If the new version breaks something, roll back to the previous version explicitly:

```bash
# 1. Find the previous stable version on npm
npm view @orrisai/show-me-the-money versions --json | tail -20

# 2. Install that specific version
npx @orrisai/show-me-the-money@{previous-version} install
```

A failed upgrade rolls itself back automatically. To undo a *successful* upgrade, either install the previous version as above, or copy the folders back from the backup path the installer printed (`~/.smtm/backups/<time>/`).

## When to auto-update vs ask first

Default: ask before updating. The user invoked `/money-upgrade`, so they want to update — but show the version delta first and let them confirm. Example:

```
Current: v2.3.1
Latest:  v2.4.0  ← 1 minor version behind

New in v2.4.0:
- Tech-triage mode for technical debugging
- DESIGN.md design system contract in money-product
- Ship lifecycle: VERSION + CHANGELOG + release notes flow
- Cross-project portfolio learnings via /money-learn promote
- STRIDE threat model in money-quality
- Operating modes + edit perimeter + panic stop in money-ops

Proceed with update? [y/n]
```

**Skip the confirmation** only if the user explicitly said `--yes`, `--auto`, or "just update it" in their message.

## Principles

- **One command, one outcome** — Don't ask the user to copy multiple shell snippets
- **Show the delta before changing anything** — Version numbers + headline changes, not full diffs
- **Don't auto-rollback** — Failed installs surface as failures; rollback is an explicit user action
- **Restart prompt at the end** — Skills don't always reload mid-session; remind the user
- **Read the CHANGELOG, not the commit log** — Users care about behavior changes, not implementation churn

---

## Handoff
- **Takes**: an installed suite that may be out of date
- **Gives**: the latest version installed, or a clear statement that nothing changed
- **Does not give**: rollback of user edits — use git or the backup it reports
- **Often followed by**: the changelog of what changed

## Closing

End interactive runs per `../money/references/contracts/closing.md` (Before → After, no value estimates). Headless runs return the result envelope in `../money/references/contracts/handoff.md`.
