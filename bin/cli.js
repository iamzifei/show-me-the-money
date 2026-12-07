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
const { installSkills } = require("../lib/installer.js");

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
  console.log(`\n  show-me-the-money v${VERSION} — Checking for updates...\n`);

  // Step 1: Fetch the latest version from npm using execFileSync (no shell)
  let latest;
  try {
    latest = execFileSync(process.platform === "win32" ? "npm.cmd" : "npm", ["view", "@orrisai/show-me-the-money", "version"], {
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    }).trim();
  } catch {
    console.error("  Could not reach npm registry. Check your network and try again.");
    process.exit(1);
  }

  // Step 2: Compare versions
  if (latest === VERSION) {
    console.log(`  Already on the latest version (v${VERSION}). No update needed.\n`);
    return;
  }

  console.log(`  Current version: v${VERSION}`);
  console.log(`  Latest version:  v${latest}`);
  if (!(await confirm(`\n  Install v${latest} now? Your current version is backed up first. [y/N] `))) {
    console.log("  Cancelled. Nothing changed.\n");
    return;
  }
  console.log(`\n  Downloading and installing...\n`);

  // Step 3: Download the latest package and run its install command.
  //         npx with @latest always fetches the newest published version,
  //         then the "install" sub-command copies skills into ~/.claude/skills/.
  try {
    const args = ["--yes", "@orrisai/show-me-the-money@latest", "install"];
    if (FLAGS.has("--force")) args.push("--force");
    execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", args, {
      stdio: "inherit",
    });
    console.log(`\n  Update complete! v${VERSION} → v${latest}`);
    console.log("  Open Claude Code and type /money to use the new version.\n");
  } catch (e) {
    // The new version's installer already printed why and kept (or rolled back to) the old files.
    process.exit(e.status || 1);
  }
}

function uninstall() {
  console.log(`\n  Removing ${SKILL_NAMES.length} skills from Claude Code...\n`);
  for (const dir of SKILL_NAMES) {
    const dest = path.join(CLAUDE_SKILLS_DIR, dir);
    if (fs.existsSync(dest)) {
      fs.rmSync(dest, { recursive: true, force: true });
      console.log(`  ✗ ${dir}`);
    }
  }
  fs.rmSync(path.join(CLAUDE_SKILLS_DIR, ".smtm-manifest.json"), { force: true });
  console.log("\n  All show-me-the-money skills removed. Your data in ~/.smtm is kept (delete it to erase it).\n");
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
    uninstall   Remove all skills from ~/.claude/skills/
    version     Print current version
    help        Show this help message

  After installing, open Claude Code and type /money to get started.
`);
}
