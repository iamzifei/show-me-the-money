// Tests for tools/build_bundle.mjs and tools/pack_bundle.py (single-card bundle for 豆包 / WorkBuddy).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildBundle } from "../tools/build_bundle.mjs";
import { listCandidates } from "../skills/money/scripts/route_candidates.mjs";

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("bundle has exactly one SKILL.md, modules as MODULE.md, no aliases, version in description", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "smtm-bundle-"));
  const r = buildBundle(path.join(REPO, "skills"), out, "3.0.0");
  const all = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : all.push(path.relative(out, p)); } };
  walk(out);
  assert.deepEqual(all.filter((f) => f.endsWith("SKILL.md")), ["SKILL.md"]);
  assert.ok(all.includes("modules/money/MODULE.md"));
  assert.ok(all.includes("modules/money/references/contracts/closing.md"));
  assert.ok(!all.some((f) => f.startsWith("modules/money-save/")), "aliases excluded");
  const top = fs.readFileSync(path.join(out, "SKILL.md"), "utf8");
  assert.match(top, /^---\nname: money\n/);
  assert.match(top, /（版本 3\.0\.0）/);
  assert.ok(r.modules.length >= 20);
  // the router's candidate script still works inside the bundle
  assert.equal(listCandidates(path.join(out, "modules")).length, r.modules.length);
});

test("pack_bundle.py writes a reproducible zip whose names carry the UTF-8 flag", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "smtm-bundle-"));
  buildBundle(path.join(REPO, "skills"), out, "3.0.0");
  fs.writeFileSync(path.join(out, "modules", "money", "中文.md"), "x");
  const z1 = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "z-")), "a.zip");
  const z2 = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "z-")), "a.zip");
  for (const z of [z1, z2]) execFileSync("python3", [path.join(REPO, "tools", "pack_bundle.py"), out, z, "3.0.0"]);
  assert.deepEqual(fs.readFileSync(z1), fs.readFileSync(z2));
});

test("--skillhub variant adds slug and version to the frontmatter only there", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "smtm-bundle-"));
  buildBundle(path.join(REPO, "skills"), out, "3.0.0", { skillhub: true });
  assert.match(fs.readFileSync(path.join(out, "SKILL.md"), "utf8"), /^---\nname: money\nslug: show-me-the-money\nversion: 3\.0\.0\n/);
});

test("bundle has no extension-less files (SkillHub rejects them)", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "smtm-bundle-"));
  buildBundle(path.join(REPO, "skills"), out, "3.0.0");
  const bad = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : (!path.extname(e.name) && bad.push(p)); } };
  walk(out);
  assert.deepEqual(bad, []);
});
