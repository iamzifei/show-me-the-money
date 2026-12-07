#!/usr/bin/env node
// Commitments ledger helper (contract: money/references/contracts/commitments.md).
// The ledger is append-only; a commitment's current state is all its lines merged
// by id, newest fields winning. Doing that merge in code means "met" items never
// reappear as due and extensions actually move the due date.
//
// Usage:
//   node commitments.mjs due  [--today YYYY-MM-DD] [--file <ledger>]   → JSON list of due items
//   node commitments.mjs list [--file <ledger>]                         → JSON list, merged
//   node commitments.mjs id                                             → a fresh C-YYYYMMDD-xxxx id
// Without --file the ledger path comes from state_path.mjs (honours $SMTM_HOME).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

/** Merge ledger lines by id; later lines overwrite earlier fields. */
export function mergeLedger(lines) {
  const byId = new Map();
  for (const l of lines) {
    if (!l || !l.id) continue;
    byId.set(l.id, { ...(byId.get(l.id) || {}), ...l });
  }
  return [...byId.values()];
}

/** Items whose merged status is open (or extended) and merged due date ≤ today (YYYY-MM-DD). */
export function dueItems(lines, today) {
  return mergeLedger(lines)
    .filter((c) => (c.status === "open" || c.status === "extended") && c.due && c.due <= today)
    .map((c) => ({ ...c, flag: (c.extensions || 0) >= 2 ? "extended twice — the condition may be the wrong one" : undefined }));
}

export function newId(now = new Date()) {
  const d = now.toISOString().slice(0, 10).replace(/-/g, "");
  return `C-${d}-${crypto.randomBytes(2).toString("hex")}`;
}

function readLedger(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split("\n").filter(Boolean).flatMap((l) => {
    try {
      return [JSON.parse(l)];
    } catch {
      return []; // a corrupt line is skipped, not fatal
    }
  });
}

function isMain(metaUrl) {
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}

if (isMain(import.meta.url)) {
  const [cmd = "due", ...argv] = process.argv.slice(2);
  const opt = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
  if (cmd === "id") {
    console.log(newId());
  } else {
    let file = opt("--file");
    if (!file) {
      const here = path.dirname(fileURLToPath(import.meta.url));
      const { resolveState } = await import(path.join(here, "..", "..", "money", "scripts", "state_path.mjs"));
      const os = await import("node:os");
      file = path.join(resolveState({ env: process.env, cwd: process.cwd(), home: os.homedir() }).project, "commitments.jsonl");
    }
    const lines = readLedger(file);
    const today = opt("--today", new Date().toISOString().slice(0, 10));
    const out = cmd === "list" ? mergeLedger(lines) : dueItems(lines, today);
    process.stdout.write(JSON.stringify({ file, today, items: out }, null, 2) + "\n");
  }
}
