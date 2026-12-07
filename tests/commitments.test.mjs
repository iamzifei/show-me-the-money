// Unit tests for skills/money-state/scripts/commitments.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeLedger, dueItems, newId } from "../skills/money-state/scripts/commitments.mjs";

const L = [
  { id: "C-1", created: "2026-12-01", due: "2026-12-05", status: "open", assumptions: [], condition: "x", action: "y" },
  { id: "C-2", created: "2026-12-01", due: "2026-12-05", status: "open", assumptions: [], condition: "x", action: "y" },
  { id: "C-1", updated: "2026-12-05", status: "met", evidence: "done" },
  { id: "C-2", updated: "2026-12-05", status: "extended", due: "2027-01-10", extensions: 1 },
  { id: "C-3", created: "2026-12-01", due: "2026-12-20", status: "open", assumptions: [], condition: "x", action: "y" },
];

test("mergeLedger: newest fields win per id, order of first appearance kept", () => {
  const m = mergeLedger(L);
  assert.deepEqual(m.map((c) => [c.id, c.status, c.due]), [
    ["C-1", "met", "2026-12-05"], ["C-2", "extended", "2027-01-10"], ["C-3", "open", "2026-12-20"],
  ]);
});

test("dueItems: only merged-open items whose merged due date has passed", () => {
  assert.deepEqual(dueItems(L, "2026-12-07").map((c) => c.id), []);
  assert.deepEqual(dueItems(L, "2026-12-20").map((c) => c.id), ["C-3"]);
});

test("extended items are due again on their new date and flagged after two extensions", () => {
  const more = [...L, { id: "C-2", updated: "2027-01-10", status: "extended", due: "2027-02-01", extensions: 2 }];
  // an extended item counts as open again
  const d = dueItems(more, "2027-02-02");
  assert.deepEqual(d.map((c) => [c.id, c.flag]), [["C-2", "extended twice — the condition may be the wrong one"], ["C-3", undefined]]);
});

test("newId has the contract shape", () => {
  assert.match(newId(new Date("2026-12-07T10:00:00Z")), /^C-20261207-[0-9a-f]{4}$/);
});
