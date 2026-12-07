// Unit tests for tools/lint.mjs.
// Each test builds a tiny fake "skills/" tree in a temp dir and asserts which
// rule IDs the linter reports. Run with: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { lintRepo } from "../tools/lint.mjs";

// A SKILL.md that satisfies every rule; tests mutate it to trigger one rule at a time.
const GOOD = (name) => `---
name: ${name}
description: "Does one thing."
---

# ${name}

Follow ../money/references/contracts/closing.md.

## Handoff
- **Takes**: an idea
- **Gives**: a plan
- **Does not give**: code
- **Often followed by**: a landing page
`;

function makeRepo(skills, contracts = ["closing.md"]) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "smtm-lint-"));
  const cdir = path.join(root, "skills", "money", "references", "contracts");
  fs.mkdirSync(cdir, { recursive: true });
  for (const c of contracts) fs.writeFileSync(path.join(cdir, c), "# contract\n");
  for (const [name, body] of Object.entries(skills)) {
    fs.mkdirSync(path.join(root, "skills", name), { recursive: true });
    fs.writeFileSync(path.join(root, "skills", name, "SKILL.md"), body);
  }
  return root;
}

const ruleIds = (r) => r.errors.map((e) => e.rule).sort();

test("clean repo has no errors", () => {
  const r = lintRepo(makeRepo({ money: GOOD("money"), "money-x": GOOD("money-x") }));
  assert.deepEqual(r.errors, []);
});

test("frontmatter name must match directory", () => {
  const r = lintRepo(makeRepo({ money: GOOD("money"), "money-x": GOOD("money-y") }));
  assert.deepEqual(ruleIds(r), ["frontmatter-name"]);
});

test("missing description is an error", () => {
  const body = GOOD("money-x").replace('description: "Does one thing."\n', "");
  const r = lintRepo(makeRepo({ money: GOOD("money"), "money-x": body }));
  assert.deepEqual(ruleIds(r), ["frontmatter-description"]);
});

test("per-skill Language Selection section is banned", () => {
  const body = GOOD("money-x") + "\n## Language Selection\nask the user\n";
  const r = lintRepo(makeRepo({ money: GOOD("money"), "money-x": body }));
  assert.deepEqual(ruleIds(r), ["no-local-language-menu"]);
});

test("Value Quantification section and value-estimate phrases are banned", () => {
  const body = GOOD("money-x") + "\n## Value Quantification\n- Time saved: 3 weeks\n- Without this skill you'd fail\n";
  const r = lintRepo(makeRepo({ money: GOOD("money"), "money-x": body }));
  assert.deepEqual(ruleIds(r), ["banned-phrase", "banned-phrase", "no-value-quantification"]);
});

test("reference to a missing contract is an error", () => {
  const body = GOOD("money-x") + "\nSee ../money/references/contracts/nope.md\n";
  const r = lintRepo(makeRepo({ money: GOOD("money"), "money-x": body }));
  assert.deepEqual(ruleIds(r), ["dead-contract-ref"]);
});

test("Handoff section must exist with all four lines", () => {
  const noHandoff = GOOD("money-x").split("## Handoff")[0];
  const partial = GOOD("money-y").replace(/- \*\*Does not give\*\*.*\n/, "");
  const r = lintRepo(makeRepo({ money: GOOD("money"), "money-x": noHandoff, "money-y": partial }));
  assert.deepEqual(ruleIds(r), ["handoff-section", "handoff-section"]);
});

test("over-long SKILL.md is only a warning", () => {
  const body = GOOD("money-x") + "line\n".repeat(300);
  const r = lintRepo(makeRepo({ money: GOOD("money"), "money-x": body }));
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings.map((w) => w.rule), ["line-budget"]);
});

test("invalid JSON under skills/ is an error", () => {
  const root = makeRepo({ money: GOOD("money") });
  fs.writeFileSync(path.join(root, "skills", "money", "bad.json"), "{nope");
  assert.deepEqual(ruleIds(lintRepo(root)), ["json-parse"]);
});

test("skills/money/VERSION must match the root VERSION", () => {
  const root = makeRepo({ money: GOOD("money") });
  fs.writeFileSync(path.join(root, "VERSION"), "3.0.0\n");
  assert.deepEqual(ruleIds(lintRepo(root)), ["version-sync"]); // missing
  fs.writeFileSync(path.join(root, "skills", "money", "VERSION"), "2.8.0\n");
  assert.deepEqual(ruleIds(lintRepo(root)), ["version-sync"]); // different
  fs.writeFileSync(path.join(root, "skills", "money", "VERSION"), "3.0.0\n");
  assert.deepEqual(lintRepo(root).errors, []);
});

test("dead-contract-ref also checks names with dots (result.schema.json)", () => {
  const body = GOOD("money-x") + "\nSee ../money/references/contracts/result.schema.json\n";
  const r = lintRepo(makeRepo({ money: GOOD("money"), "money-x": body }));
  assert.deepEqual(ruleIds(r), ["dead-contract-ref"]);
});

test("Handoff lines must be list items that the router can parse", () => {
  const body = GOOD("money-x").replace("- **Takes**: an idea", "Note **Takes**: an idea");
  const r = lintRepo(makeRepo({ money: GOOD("money"), "money-x": body }));
  assert.deepEqual(ruleIds(r), ["handoff-section"]);
});

test("package.json version must match the root VERSION", () => {
  const root = makeRepo({ money: GOOD("money") });
  fs.writeFileSync(path.join(root, "VERSION"), "3.0.0\n");
  fs.writeFileSync(path.join(root, "skills", "money", "VERSION"), "3.0.0\n");
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ version: "2.8.0" }));
  assert.deepEqual(ruleIds(lintRepo(root)), ["version-sync"]);
});

test("alias_of must point at an existing skill", () => {
  const alias = GOOD("money-old").replace("name: money-old", "name: money-old\nalias_of: money-gone");
  const r = lintRepo(makeRepo({ money: GOOD("money"), "money-old": alias }));
  assert.deepEqual(ruleIds(r), ["alias-target"]);
});

test("every skill directory is listed in .claude-plugin/marketplace.json", () => {
  const root = makeRepo({ money: GOOD("money"), "money-x": GOOD("money-x") });
  fs.mkdirSync(path.join(root, ".claude-plugin"));
  fs.writeFileSync(path.join(root, ".claude-plugin", "marketplace.json"), JSON.stringify({ plugins: [{ skills: ["./skills/money"] }] }));
  assert.deepEqual(ruleIds(lintRepo(root)), ["marketplace-missing"]);
});
