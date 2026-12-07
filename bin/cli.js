#!/usr/bin/env node

/**
 * CLI entry point for show-me-the-money.
 *
 * Supports:
 *   npx @orrisai/show-me-the-money install   — install skills to ~/.claude/skills/
 *   npx @orrisai/show-me-the-money update    — pull latest version and re-install skills
 *   npx @orrisai/show-me-the-money version   — print current version
 *   npx @orrisai/show-me-the-money uninstall — remove skills from ~/.claude/skills/
 */

const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFileSync } = require("child_process");
const readline = require("readline");
const { installSkills, uninstallSkills, installedVersion, semverGt } = require("../lib/installer.js");
const IS_WIN = process.platform === "win32";

// Run npm/npx. On Windows the .cmd shims need a shell (Node >= 18.20.2 refuses
// to spawn .cmd files without one, CVE-2024-27980).
function run(cmd, args, opts) {
  return execFileSync(IS_WIN ? `${cmd}.cmd` : cmd, args, { shell: IS_WIN, ...opts });
}

const PACKAGE_ROOT = path.join(__dirname, "..");
const SKILLS_SRC = path.join(PACKAGE_ROOT, "skills");
const CLAUDE_SKILLS_DIR = path.join(os.homedir(), ".claude", "skills");
const BACKUP_ROOT = path.join(os.homedir(), ".smtm", "backups");
const FLAGS = new Set(process.argv.slice(3));
const VERSION = fs
  .readFileSync(path.join(PACKAGE_ROOT, "VERSION"), "utf8")
  .trim();

const SKILL_NAMES = fs
  .readdirSync(SKILLS_SRC, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

const command = process.argv[2] || "install";

switch (command) {
  case "install":
    install();
    break;
  case "update":
  case "upgrade":
    update();
    break;
  case "version":
  case "--version":
  case "-v":
    console.log(`show-me-the-money v${VERSION}`);
    break;
  case "uninstall":
    uninstall();
    break;
  case "help":
  case "--help":
  case "-h":
    printHelp();
    break;
  default:
    console.error(`Unknown command: ${command}`);
    printHelp();
    process.exit(1);
}

function install() {
  console.log(`\n  show-me-the-money v${VERSION} — Installing skills\n`);
  const r = installSkills({
    srcDir: SKILLS_SRC,
    destDir: CLAUDE_SKILLS_DIR,
    version: VERSION,
    backupRoot: BACKUP_ROOT,
    force: FLAGS.has("--force"),
  });
  reportInstall(r);
}

// Print the installer result and set the exit code; shared by install and upgrade.
function reportInstall(r) {
  if (r.skippedSymlinks && r.skippedSymlinks.length) {
    console.log(`  ↪ left alone (symlinked to your own checkout): ${r.skippedSymlinks.join(", ")}`);
  }
  if (r.status === "installed") {
    for (const s of r.installed) console.log(`  ✓ ${s}`);
    if (r.removed && r.removed.length) console.log(`  ✗ removed (no longer shipped): ${r.removed.join(", ")}`);
    if (r.backupDir) console.log(`\n  Previous version backed up to ${r.backupDir}`);
    if (r.overwrittenEdits.length) console.log(`  Your edited files were replaced (copies are in the backup): ${r.overwrittenEdits.join(", ")}`);
    console.log("\n  Done! Open Claude Code and type /money to start.\n");
    return;
  }
  if (r.status === "conflict") {
    console.error("  You have edited these installed files, so nothing was changed:\n");
    for (const f of r.modified) console.error(`    • ${f}`);
    console.error("\n  Keep a copy of your edits, then re-run with --force (the old files are also backed up).\n");
    process.exit(2);
  }
  if (r.status === "locked") {
    console.error("  Another install is running. Try again in a minute.\n");
    process.exit(3);
  }
  if (r.status === "rollback_failed") {
    console.error(`  Install failed AND could not fully restore: ${r.problems.join("; ")}`);
    console.error(`  Your previous files are in ${r.backupDir} — copy them back into ${CLAUDE_SKILLS_DIR}.\n`);
    process.exit(4);
  }
  console.error(`  Install failed and was rolled back — your previous version is untouched.\n  Reason: ${r.error}\n`);
  process.exit(1);
}

// Ask a yes/no question on the terminal; resolves true only for "y" / "yes".
function confirm(question) {
  if (FLAGS.has("--yes") || FLAGS.has("-y")) return Promise.resolve(true);
  if (!process.stdin.isTTY) return Promise.resolve(false);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((res) => rl.question(question, (a) => { rl.close(); res(/^y(es)?$/i.test(a.trim())); }));
}

/**
 * Check for the latest version on npm, download it, and re-install all skills.
 *
 * Flow:
 *   1. Query npm registry for the latest published version
 *   2. Compare with the currently installed version
 *   3. If already up-to-date, exit early
 *   4. Ask before installing (skip with --yes)
 *   5. Run `npx @orrisai/show-me-the-money@latest install`; the new package's
 *      installer (lib/installer.js) backs up, swaps atomically, rolls back on failure
 */
async function update() {
  const current = installedVersion(CLAUDE_SKILLS_DIR);
  console.log(`\n  Installed skills: v${current || "unknown"} — checking for updates...\n`);

  let latest;
  try {
    latest = run("npm", ["view", "@orrisai/show-me-the-money", "version"], {
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    }).trim();
  } catch (e) {
    console.error(`  Could not ask npm for the latest version: ${(e.stderr || e.message || "").toString().trim().split("\n")[0]}\n`);
    process.exit(1);
  }

  // Only move forward: never "update" a newer local / pre-release build to an older one.
  if (current && !semverGt(latest, current)) {
    console.log(`  Already up to date (installed v${current}, latest on npm v${latest}).\n`);
    return;
  }
  console.log(`  Installed: v${current || "unknown"}\n  Latest:    v${latest}`);
  if (!(await confirm(`\n  Install v${latest} now? Your current version is backed up first. [y/N] `))) {
    console.log("  Cancelled. Nothing changed.\n");
    return;
  }
  console.log(`\n  Downloading and installing...\n`);

  // The new package's own installer (lib/installer.js) does the work.
  // SMTM_SKIP_POSTINSTALL stops npx's download from also running postinstall,
  // which would install (and back up) a second time.
  const args = ["--yes", `@orrisai/show-me-the-money@${latest}`, "install"];
  if (FLAGS.has("--force")) args.push("--force");
  try {
    run("npx", args, { stdio: "inherit", env: { ...process.env, SMTM_SKIP_POSTINSTALL: "1" } });
  } catch (e) {
    // The installer already printed why and kept (or rolled back to) the old files.
    process.exit(e.status || 1);
  }
}

function uninstall() {
  const r = uninstallSkills({ destDir: CLAUDE_SKILLS_DIR, backupRoot: BACKUP_ROOT, force: FLAGS.has("--force") });
  if (r.status === "conflict") {
    console.error("  You have edited these installed files, so nothing was removed:\n");
    for (const f of r.modified) console.error(`    • ${f}`);
    console.error("\n  Re-run with --force to remove anyway (a backup is kept).\n");
    process.exit(2);
  }
  if (r.status === "locked") {
    console.error("  Another install is running. Try again in a minute.\n");
    process.exit(3);
  }
  if (r.status !== "removed") {
    console.error(`  Uninstall failed: ${r.error}${r.backupDir ? ` (backup: ${r.backupDir})` : ""}\n`);
    process.exit(1);
  }
  for (const s of r.removed) console.log(`  ✗ ${s}`);
  if (r.skippedSymlinks.length) console.log(`  ↪ left alone (symlinks to your own checkout): ${r.skippedSymlinks.join(", ")}`);
  if (r.backupDir) console.log(`  Backup: ${r.backupDir}`);
  console.log("\n  Skills removed. Your data in ~/.smtm is kept (delete it to erase it).\n");
}

function printHelp() {
  console.log(`
  show-me-the-money v${VERSION}

  Usage:
    npx @orrisai/show-me-the-money [command]

  Commands:
    install     Install skills to ~/.claude/skills/ (default)
    update      Check for updates and install the latest version (asks first)
                  --yes    don't ask   --force  replace files you edited (they are backed up)
    uninstall   Remove the skills (backed up first; --force if you edited them)
    version     Print current version
    help        Show this help message

  After installing, open Claude Code and type /money to get started.
`);
}
