#!/usr/bin/env node
/**
 * npm postinstall hook: install the skills into ~/.claude/skills/ using the
 * same safe installer as `show-me-the-money install` (lib/installer.js).
 *
 * A postinstall must never break `npm install`, so every outcome exits 0;
 * when files were not installed it says why and how to finish by hand.
 */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { installSkills } = require("./lib/installer.js");

const version = fs.readFileSync(path.join(__dirname, "VERSION"), "utf8").trim();
const r = installSkills({
  srcDir: path.join(__dirname, "skills"),
  destDir: path.join(os.homedir(), ".claude", "skills"),
  version,
  backupRoot: path.join(os.homedir(), ".smtm", "backups"),
});

const tag = "[show-me-the-money]";
if (r.status === "installed") {
  console.log(`${tag} v${version}: installed ${r.installed.length} skills. Type /money in Claude Code.`);
  if (r.backupDir) console.log(`${tag} previous version backed up to ${r.backupDir}`);
} else if (r.status === "conflict") {
  console.log(`${tag} skipped: you edited ${r.modified.length} installed file(s). Run: npx @orrisai/show-me-the-money install --force`);
} else if (r.status === "locked") {
  console.log(`${tag} skipped: another install is running. Run: npx @orrisai/show-me-the-money install`);
} else {
  console.log(`${tag} install failed and was rolled back (${r.error}). Your previous version is untouched.`);
}
