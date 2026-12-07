#!/usr/bin/env node
// Validate a headless result envelope against references/contracts/result.schema.json.
// Headless runs call this on their own JSON before returning it, so a malformed
// envelope (e.g. human_queue items as strings) is caught and fixed by the agent
// instead of breaking the caller. The eval harness uses the same validator.
//
// Usage: node envelope.mjs '<json>'      or      node envelope.mjs --file result.json
// Prints {"ok":true} or {"ok":false,"errors":[...],"hint":"..."}; exit 1 when not ok.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SCHEMA = JSON.parse(fs.readFileSync(path.join(HERE, "..", "references", "contracts", "result.schema.json"), "utf8"));

// Minimal JSON-schema check covering what result.schema.json uses:
// type, required, additionalProperties:false, enum, pattern, minLength, minimum, items.
export function validate(value, schema, at = "$") {
  const errs = [];
  const t = schema.type;
  const typeOk = {
    object: (v) => v && typeof v === "object" && !Array.isArray(v),
    array: Array.isArray,
    string: (v) => typeof v === "string",
    integer: Number.isInteger,
    number: (v) => typeof v === "number",
    boolean: (v) => typeof v === "boolean",
  };
  if (t && !typeOk[t](value)) return [`${at}: expected ${t}`];
  if (schema.enum && !schema.enum.includes(value)) errs.push(`${at}: ${JSON.stringify(value)} not in enum`);
  if (schema.pattern && !new RegExp(schema.pattern).test(value)) errs.push(`${at}: does not match ${schema.pattern}`);
  if (schema.minLength && value.length < schema.minLength) errs.push(`${at}: too short`);
  if (schema.minimum !== undefined && value < schema.minimum) errs.push(`${at}: below minimum`);
  if (t === "object") {
    for (const k of schema.required || []) if (!(k in value)) errs.push(`${at}.${k}: missing`);
    for (const [k, v] of Object.entries(value)) {
      if (schema.properties && schema.properties[k]) errs.push(...validate(v, schema.properties[k], `${at}.${k}`));
      else if (schema.additionalProperties === false) errs.push(`${at}.${k}: not allowed`);
    }
  }
  if (t === "array" && schema.items) value.forEach((v, i) => errs.push(...validate(v, schema.items, `${at}[${i}]`)));
  return errs;
}

const HINT =
  'Envelope needs exactly: skill, slug, status, summary, gives (object), artifacts (absolute paths), ' +
  'human_queue (objects {"what","why","blocks"}), actions (objects {"tier","what","ref"?}), verification (V0-V3), todo_placeholders (integer).';

/** Validate an envelope object or JSON string. */
export function checkEnvelope(input) {
  let value = input;
  if (typeof input === "string") {
    try {
      value = JSON.parse(input);
    } catch (e) {
      return { ok: false, errors: [`not JSON: ${e.message}`], hint: HINT };
    }
  }
  const errors = validate(value, SCHEMA);
  return errors.length ? { ok: false, errors, hint: HINT } : { ok: true, errors: [] };
}

function isMain(metaUrl) {
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}

if (isMain(import.meta.url)) {
  const argv = process.argv.slice(2);
  let raw;
  if (argv[0] === "--file") {
    if (!argv[1] || !fs.existsSync(argv[1])) {
      process.stdout.write(JSON.stringify({ ok: false, errors: [`file not found: ${argv[1] || "(none)"}`], hint: HINT }, null, 2) + "\n");
      process.exit(1);
    }
    raw = fs.readFileSync(argv[1], "utf8");
  } else raw = argv.join(" ");
  const r = checkEnvelope(raw);
  process.stdout.write(JSON.stringify(r.ok ? { ok: true } : r, null, 2) + "\n");
  process.exit(r.ok ? 0 : 1);
}
