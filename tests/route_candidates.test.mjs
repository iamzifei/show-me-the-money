// Unit tests for skills/money/scripts/route_candidates.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseHandoff, listCandidates } from "../skills/money/scripts/route_candidates.mjs";

const SKILL = `---
name: money-x
description: "Does X."
---
# X
## Handoff
- **Takes**: an idea
- **Gives**: a plan
- **Does not give**: code
- **Often followed by**: a landing page

## Closing
- **Takes**: not this one
`;

test("parseHandoff reads all four fields and stops at the next section", () => {
  assert.deepEqual(parseHandoff(SKILL), {
    takes: "an idea", gives: "a plan", doesNotGive: "code", oftenFollowedBy: "a landing page",
  });
});

test("parseHandoff returns nulls when the section is missing", () => {
  assert.deepEqual(parseHandoff("# nothing"), {
    takes: null, gives: null, doesNotGive: null, oftenFollowedBy: null,
  });
});

test("listCandidates only lists money* dirs that have a SKILL.md", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "smtm-route-"));
  for (const n of ["money-x", "other-skill", "money-empty"]) fs.mkdirSync(path.join(dir, n));
  fs.writeFileSync(path.join(dir, "money-x", "SKILL.md"), SKILL);
  fs.writeFileSync(path.join(dir, "other-skill", "SKILL.md"), SKILL);
  const out = listCandidates(dir);
  assert.equal(out.length, 1);
  assert.equal(out[0].skill, "money-x");
  assert.equal(out[0].description, "Does X.");
});

test("every real skill in this repo has complete handoff fields", () => {
  const skills = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "skills");
  const out = listCandidates(skills);
  const dirs = fs.readdirSync(skills).filter((n) => /^money(-|$)/.test(n) && fs.existsSync(path.join(skills, n, "SKILL.md"))
    && !/^alias_of:/m.test(fs.readFileSync(path.join(skills, n, "SKILL.md"), "utf8")));
  assert.equal(out.length, dirs.length);
  for (const c of out) for (const k of ["takes", "gives", "doesNotGive", "oftenFollowedBy"]) {
    assert.ok(c[k], `${c.skill} missing ${k}`);
  }
});

test("CLI prints candidates when invoked through a symlinked skills dir", async () => {
  const { execFileSync } = await import("node:child_process");
  const repoSkills = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "skills");
  const link = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "smtm-link-")), "money");
  fs.symlinkSync(path.join(repoSkills, "money"), link);
  const out = execFileSync("node", [path.join(link, "scripts", "route_candidates.mjs")], { encoding: "utf8" });
  assert.ok(JSON.parse(out).length >= 20);
});

test("alias skills (alias_of in frontmatter) are not routing candidates", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "smtm-route-"));
  for (const n of ["money-x", "money-old"]) fs.mkdirSync(path.join(dir, n));
  fs.writeFileSync(path.join(dir, "money-x", "SKILL.md"), SKILL);
  fs.writeFileSync(path.join(dir, "money-old", "SKILL.md"), SKILL.replace("name: money-x", "name: money-old\nalias_of: money-x"));
  assert.deepEqual(listCandidates(dir).map((c) => c.skill), ["money-x"]);
});
