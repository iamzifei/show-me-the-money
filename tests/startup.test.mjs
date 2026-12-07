// Tests for skills/money/scripts/startup.mjs — the one-call startup.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startup, PROFILE } from "../skills/money/scripts/startup.mjs";

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ATOMS = path.join(REPO, "skills", "money", "knowledge", "atoms");

function home() {
  const h = fs.mkdtempSync(path.join(os.tmpdir(), "smtm-start-"));
  const proj = path.join(h, "projects", "acme");
  fs.mkdirSync(path.join(proj, "skills", "cold-email-v2"), { recursive: true });
  fs.writeFileSync(path.join(proj, "learnings.jsonl"), [
    { id: "L-1", category: "pricing", confidence: "validated", pattern: "annual plans convert" },
    { id: "L-2", category: "tech", confidence: "validated", pattern: "edge cache breaks auth" },
    { id: "L-3", category: "pricing", confidence: "hypothesis", pattern: "maybe raise price" },
  ].map((x) => JSON.stringify(x)).join("\n"));
  return h;
}

test("one call: telemetry written, learnings and atoms filtered for the skill, project skills listed", () => {
  const h = home();
  const r = startup({ skill: "money-finance", env: { SMTM_HOME: h }, cwd: "/w/acme", homeDir: "/u", atomsDir: ATOMS });
  assert.equal(r.state.slug, "acme");
  assert.deepEqual(r.learnings.map((l) => l.id), ["L-1"]); // pricing + not hypothesis; tech filtered out
  assert.deepEqual(r.projectSkills, ["cold-email-v2"]);
  assert.ok(r.atoms.length > 0 && r.atoms.length <= 8);
  assert.ok(r.atoms.every((a) => a.category === "growth_tactics" && a.pattern && !("source_text" in a)));
  const tel = fs.readFileSync(path.join(h, "analytics", "skill-usage.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert.deepEqual([tel[0].skill, tel[0].outcome, tel[0].mode], ["money-finance", "started", "interactive"]);
  assert.ok(r.readWhen["sell-real.md"]);
});

test("headless adds the envelope template and tier rules so no contract file needs reading", () => {
  const r = startup({ skill: "money-decide", env: { SMTM_HOME: home() }, cwd: "/w/acme", homeDir: "/u", atomsDir: ATOMS, mode: "headless" });
  assert.equal(r.headless.envelope.skill, "money-decide");
  assert.deepEqual(Object.keys(r.headless.envelope).sort(), ["actions", "artifacts", "gives", "human_queue", "skill", "slug", "status", "summary", "todo_placeholders", "verification"].sort());
  assert.ok(r.headless.rules.length >= 4);
});

test("completion just appends the completed line; state managers load no atoms", () => {
  const h = home();
  startup({ skill: "money-state", env: { SMTM_HOME: h }, cwd: "/w/acme", homeDir: "/u", atomsDir: ATOMS, outcome: "completed" });
  const tel = fs.readFileSync(path.join(h, "analytics", "skill-usage.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert.equal(tel[0].outcome, "completed");
  assert.deepEqual(PROFILE["money-state"].atoms, []);
});

test("every real skill has a startup profile", () => {
  const skills = fs.readdirSync(path.join(REPO, "skills")).filter((n) => /^money/.test(n) && !/^alias_of:/m.test(fs.readFileSync(path.join(REPO, "skills", n, "SKILL.md"), "utf8")));
  for (const s of skills) assert.ok(PROFILE[s], `missing profile for ${s}`);
});
