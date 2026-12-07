// Unit tests for skills/money/scripts/envelope.mjs (headless result validator).
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkEnvelope } from "../skills/money/scripts/envelope.mjs";

const OK = { skill: "money", slug: "acme", status: "needs_human", summary: "s", gives: {}, artifacts: [],
  human_queue: [{ what: "a", why: "b", blocks: "c" }], actions: [], verification: "V0", todo_placeholders: 0 };

test("a complete envelope passes", () => assert.deepEqual(checkEnvelope(OK).errors, []));

test("string human_queue items are rejected with a fix hint", () => {
  const r = checkEnvelope({ ...OK, human_queue: ["set DNS"] });
  assert.ok(r.errors[0].includes("human_queue[0]"));
  assert.ok(r.hint.includes("what"));
});

test("accepts a JSON string and reports parse errors", () => {
  assert.deepEqual(checkEnvelope(JSON.stringify(OK)).errors, []);
  assert.ok(checkEnvelope("{not json").errors[0].startsWith("not JSON"));
});
