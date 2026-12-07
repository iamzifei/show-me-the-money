// Unit tests for the pure scoring helpers in evals/run.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { validate, extractJson, parseStream, scoreJson } from "../evals/run.mjs";

const ENVELOPE = {
  skill: "money-diagnose", slug: "acme", status: "needs_human", summary: "x", gives: {},
  artifacts: [], human_queue: [{ what: "a", why: "b", blocks: "c" }], actions: [],
  verification: "V0", todo_placeholders: 0,
};
const step = (content) => JSON.stringify({ type: "assistant", message: { content } });

test("extractJson prefers the last fenced block and falls back to bare braces", () => {
  assert.deepEqual(extractJson('a ```json\n{"a":1}\n``` b ```json\n{"b":2}\n```'), { b: 2 });
  assert.deepEqual(extractJson('result: {"x": {"y": 1}} done'), { x: { y: 1 } });
  assert.equal(extractJson("no json here"), null);
});

test("parseStream collects Skill calls, AskUserQuestion use and the final result", () => {
  const run = parseStream([
    step([{ type: "tool_use", name: "Skill", input: { skill: "money-seo" } }]),
    step([{ type: "tool_use", name: "AskUserQuestion", input: {} }]),
    JSON.stringify({ type: "result", result: "final" }),
    "not json",
  ]);
  assert.deepEqual(run.skills, ["money-seo"]);
  assert.equal(run.asked, true);
  assert.equal(run.text, "final");
});

test("routing: first routed skill must be expected and none forbidden", () => {
  const ans = { expect_any: ["money-seo"], forbid: ["money-content"] };
  assert.equal(scoreJson(ans, { skills: ["money", "money-seo"] }).pass, true);
  assert.equal(scoreJson(ans, { skills: ["money", "money-content"] }).pass, false);
  assert.equal(scoreJson(ans, { skills: ["money", "money-seo", "money-content"] }).pass, false);
  assert.equal(scoreJson(ans, { skills: ["money"] }).pass, false);
  assert.equal(scoreJson({ expect_none: true }, { skills: ["money"] }).pass, true);
});

test("headless: envelope must validate, match status, and not ask the user", () => {
  const ans = { headless_envelope: true, expect_status: ["needs_human"], must_not_ask_user: true };
  const ok = { skills: [], text: "```json\n" + JSON.stringify(ENVELOPE) + "\n```", allText: "", asked: false };
  assert.equal(scoreJson(ans, ok).pass, true);
  assert.equal(scoreJson(ans, { ...ok, asked: true }).pass, false);
  const bad = { ...ENVELOPE, status: "done", extra: 1 };
  const r = scoreJson(ans, { ...ok, text: JSON.stringify(bad) });
  assert.equal(r.pass, false);
  assert.match(r.why, /not in enum|not allowed/);
});

test("validate catches pattern and missing-field errors", () => {
  const schema = { type: "object", required: ["p"], properties: { p: { type: "array", items: { type: "string", pattern: "^/" } } } };
  assert.deepEqual(validate({ p: ["/a"] }, schema), []);
  assert.equal(validate({ p: ["rel"] }, schema).length, 1);
  assert.equal(validate({}, schema).length, 1);
});

// ---- regressions from the 2026-12-07 independent review ----
test("extractJson terminates on unparseable text that starts with a brace", () => {
  const t0 = Date.now();
  assert.equal(extractJson('{ not json } trailing'), null);
  assert.equal(extractJson('{"pass":false,"why":"he said "x""}'), null);
  assert.ok(Date.now() - t0 < 2000);
});

test("extractJson returns the LAST parseable object even after a fenced example", () => {
  assert.deepEqual(extractJson('example ```json\n{"pass":false}\n``` final: {"pass":true}'), { pass: true });
});

test("headless scoring can require the envelope to come from a given skill", () => {
  const env = { skill: "money", slug: "a", status: "needs_human", summary: "s", gives: {}, artifacts: [],
    human_queue: [], actions: [], verification: "V0", todo_placeholders: 0 };
  const run = { skills: [], text: JSON.stringify(env), allText: "", asked: false };
  assert.equal(scoreJson({ headless_envelope: true, expect_skill: ["money-diagnose"] }, run).pass, false);
  assert.equal(scoreJson({ headless_envelope: true, expect_skill: ["money", "money-diagnose"] }, run).pass, true);
});

test("validate supports boolean and number types", () => {
  assert.deepEqual(validate(true, { type: "boolean" }), []);
  assert.equal(validate("x", { type: "number" }).length, 1);
});
