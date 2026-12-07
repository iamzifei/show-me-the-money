// Unit tests for lib/installer.js — the safe, rollback-capable skill installer.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { installSkills, MANIFEST } = require("../lib/installer.js");

// Build a source package with the given {skill: {file: content}} map.
function pkg(skills) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "smtm-src-"));
  for (const [s, files] of Object.entries(skills)) {
    for (const [f, c] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, s, f)), { recursive: true });
      fs.writeFileSync(path.join(dir, s, f), c);
    }
  }
  return dir;
}
const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), p));
const read = (...p) => fs.readFileSync(path.join(...p), "utf8");

test("fresh install copies skills and writes a manifest", () => {
  const src = pkg({ money: { "SKILL.md": "v1" }, "money-x": { "SKILL.md": "x1", "references/a.md": "a" } });
  const dest = tmp("smtm-dest-");
  const r = installSkills({ srcDir: src, destDir: dest, version: "1.0.0", backupRoot: tmp("smtm-bak-") });
  assert.equal(r.status, "installed");
  assert.equal(read(dest, "money-x", "references", "a.md"), "a");
  const m = JSON.parse(read(dest, MANIFEST));
  assert.equal(m.version, "1.0.0");
  assert.ok(m.files["money-x/references/a.md"]);
});

test("upgrade replaces files, removes files no longer shipped, and backs up the old version", () => {
  const dest = tmp("smtm-dest-");
  const bak = tmp("smtm-bak-");
  installSkills({ srcDir: pkg({ money: { "SKILL.md": "v1", "old.md": "gone" } }), destDir: dest, version: "1", backupRoot: bak });
  const r = installSkills({ srcDir: pkg({ money: { "SKILL.md": "v2" } }), destDir: dest, version: "2", backupRoot: bak });
  assert.equal(r.status, "installed");
  assert.equal(read(dest, "money", "SKILL.md"), "v2");
  assert.equal(fs.existsSync(path.join(dest, "money", "old.md")), false);
  assert.equal(read(r.backupDir, "money", "SKILL.md"), "v1");
});

test("a locally edited file blocks the upgrade and nothing changes", () => {
  const dest = tmp("smtm-dest-");
  const bak = tmp("smtm-bak-");
  installSkills({ srcDir: pkg({ money: { "SKILL.md": "v1" } }), destDir: dest, version: "1", backupRoot: bak });
  fs.writeFileSync(path.join(dest, "money", "SKILL.md"), "my edits");
  const r = installSkills({ srcDir: pkg({ money: { "SKILL.md": "v2" } }), destDir: dest, version: "2", backupRoot: bak });
  assert.equal(r.status, "conflict");
  assert.deepEqual(r.modified, ["money/SKILL.md"]);
  assert.equal(read(dest, "money", "SKILL.md"), "my edits");
});

test("force overrides the conflict but still keeps a backup of the edits", () => {
  const dest = tmp("smtm-dest-");
  const bak = tmp("smtm-bak-");
  installSkills({ srcDir: pkg({ money: { "SKILL.md": "v1" } }), destDir: dest, version: "1", backupRoot: bak });
  fs.writeFileSync(path.join(dest, "money", "SKILL.md"), "my edits");
  const r = installSkills({ srcDir: pkg({ money: { "SKILL.md": "v2" } }), destDir: dest, version: "2", backupRoot: bak, force: true });
  assert.equal(r.status, "installed");
  assert.equal(read(r.backupDir, "money", "SKILL.md"), "my edits");
});

test("failure midway rolls every skill back to the old version", () => {
  const dest = tmp("smtm-dest-");
  const bak = tmp("smtm-bak-");
  installSkills({ srcDir: pkg({ money: { "SKILL.md": "v1" }, "money-x": { "SKILL.md": "x1" } }), destDir: dest, version: "1", backupRoot: bak });
  const src2 = pkg({ money: { "SKILL.md": "v2" }, "money-x": { "SKILL.md": "x2" } });
  const r = installSkills({ srcDir: src2, destDir: dest, version: "2", backupRoot: bak, _failAfterSwaps: 1 });
  assert.equal(r.status, "rolled_back");
  assert.equal(read(dest, "money", "SKILL.md"), "v1");
  assert.equal(read(dest, "money-x", "SKILL.md"), "x1");
  assert.equal(JSON.parse(read(dest, MANIFEST)).version, "1");
  assert.deepEqual(fs.readdirSync(dest).filter((n) => n.startsWith(".smtm-staging")), []);
});

test("symlinked skill dirs (developer installs) are left alone", () => {
  const dest = tmp("smtm-dest-");
  const repo = pkg({ money: { "SKILL.md": "dev" } });
  fs.symlinkSync(path.join(repo, "money"), path.join(dest, "money"));
  const r = installSkills({ srcDir: pkg({ money: { "SKILL.md": "v2" } }), destDir: dest, version: "2", backupRoot: tmp("smtm-bak-") });
  assert.deepEqual(r.skippedSymlinks, ["money"]);
  assert.equal(read(repo, "money", "SKILL.md"), "dev");
  assert.ok(fs.lstatSync(path.join(dest, "money")).isSymbolicLink());
});

test("a second installer running at the same time is refused", () => {
  const dest = tmp("smtm-dest-");
  fs.writeFileSync(path.join(dest, ".smtm-install.lock"), String(Date.now()));
  const r = installSkills({ srcDir: pkg({ money: { "SKILL.md": "v1" } }), destDir: dest, version: "1", backupRoot: tmp("smtm-bak-") });
  assert.equal(r.status, "locked");
  assert.equal(fs.existsSync(path.join(dest, "money")), false);
});

test("skills that are not money* are never touched", () => {
  const dest = tmp("smtm-dest-");
  fs.mkdirSync(path.join(dest, "other-skill"));
  fs.writeFileSync(path.join(dest, "other-skill", "SKILL.md"), "mine");
  installSkills({ srcDir: pkg({ money: { "SKILL.md": "v1" } }), destDir: dest, version: "1", backupRoot: tmp("smtm-bak-") });
  assert.equal(read(dest, "other-skill", "SKILL.md"), "mine");
});

// ---- regressions from the 2026-12-07 independent review ----
const { uninstallSkills } = require("../lib/installer.js");

test("failure while removing the old dir still restores that skill", () => {
  const dest = tmp("smtm-dest-");
  const bak = tmp("smtm-bak-");
  installSkills({ srcDir: pkg({ money: { "SKILL.md": "v1", "b.md": "b1" } }), destDir: dest, version: "1", backupRoot: bak });
  const r = installSkills({ srcDir: pkg({ money: { "SKILL.md": "v2" } }), destDir: dest, version: "2", backupRoot: bak, _failDuringRemove: true });
  assert.equal(r.status, "rolled_back");
  assert.equal(read(dest, "money", "SKILL.md"), "v1");
  assert.equal(read(dest, "money", "b.md"), "b1");
});

test("manifest write failure rolls the whole install back", () => {
  const dest = tmp("smtm-dest-");
  const bak = tmp("smtm-bak-");
  installSkills({ srcDir: pkg({ money: { "SKILL.md": "v1" } }), destDir: dest, version: "1", backupRoot: bak });
  const r = installSkills({ srcDir: pkg({ money: { "SKILL.md": "v2" } }), destDir: dest, version: "2", backupRoot: bak, _failManifest: true });
  assert.equal(r.status, "rolled_back");
  assert.equal(read(dest, "money", "SKILL.md"), "v1");
  const again = installSkills({ srcDir: pkg({ money: { "SKILL.md": "v2" } }), destDir: dest, version: "2", backupRoot: bak });
  assert.equal(again.status, "installed"); // no false conflict afterwards
});

test("skills dropped from the new version are backed up and removed", () => {
  const dest = tmp("smtm-dest-");
  const bak = tmp("smtm-bak-");
  installSkills({ srcDir: pkg({ money: { "SKILL.md": "v1" }, "money-old": { "SKILL.md": "o" } }), destDir: dest, version: "1", backupRoot: bak });
  const r = installSkills({ srcDir: pkg({ money: { "SKILL.md": "v2" } }), destDir: dest, version: "2", backupRoot: bak });
  assert.equal(r.status, "installed");
  assert.deepEqual(r.removed, ["money-old"]);
  assert.equal(fs.existsSync(path.join(dest, "money-old")), false);
  assert.equal(read(r.backupDir, "money-old", "SKILL.md"), "o");
});

test("files the user added inside a skill count as edits", () => {
  const dest = tmp("smtm-dest-");
  const bak = tmp("smtm-bak-");
  installSkills({ srcDir: pkg({ money: { "SKILL.md": "v1" } }), destDir: dest, version: "1", backupRoot: bak });
  fs.writeFileSync(path.join(dest, "money", "my-notes.md"), "mine");
  const r = installSkills({ srcDir: pkg({ money: { "SKILL.md": "v2" } }), destDir: dest, version: "2", backupRoot: bak });
  assert.equal(r.status, "conflict");
  assert.deepEqual(r.modified, ["money/my-notes.md"]);
});

test("uninstall refuses edited files, backs up, and keeps developer symlinks", () => {
  const dest = tmp("smtm-dest-");
  const bak = tmp("smtm-bak-");
  installSkills({ srcDir: pkg({ money: { "SKILL.md": "v1" }, "money-x": { "SKILL.md": "x" } }), destDir: dest, version: "1", backupRoot: bak });
  const repo = pkg({ "money-dev": { "SKILL.md": "dev" } });
  fs.symlinkSync(path.join(repo, "money-dev"), path.join(dest, "money-dev"));
  fs.writeFileSync(path.join(dest, "money", "SKILL.md"), "edited");
  assert.equal(uninstallSkills({ destDir: dest, backupRoot: bak }).status, "conflict");
  assert.equal(read(dest, "money", "SKILL.md"), "edited");
  const r = uninstallSkills({ destDir: dest, backupRoot: bak, force: true });
  assert.equal(r.status, "removed");
  assert.deepEqual(r.removed, ["money", "money-x"]);
  assert.equal(read(r.backupDir, "money", "SKILL.md"), "edited");
  assert.ok(fs.lstatSync(path.join(dest, "money-dev")).isSymbolicLink());
  assert.equal(fs.existsSync(path.join(dest, MANIFEST)), false);
});

test("semverGt orders versions and treats pre-releases as lower", () => {
  const { semverGt } = require("../lib/installer.js");
  assert.equal(semverGt("3.0.0", "2.8.0"), true);
  assert.equal(semverGt("2.8.0", "3.0.0"), false);
  assert.equal(semverGt("3.0.0", "3.0.0"), false);
  assert.equal(semverGt("3.0.0", "3.0.0-beta.1"), true);
  assert.equal(semverGt("2.10.0", "2.9.9"), true);
});
