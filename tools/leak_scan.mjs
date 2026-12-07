#!/usr/bin/env node
// Scan what is about to be published for things that must never ship:
// local paths, e-mail addresses, Stripe ids/keys, private product names.
// Every hit is printed with file:line; allowed exceptions are listed explicitly
// below with the decision that allowed them.
//
// Usage: node tools/leak_scan.mjs <file-or-dir> ...   |   node tools/leak_scan.mjs --npm-pack   (exit 1 on any hit)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

export const PATTERNS = [
  ["local-path", /\/Users\/[a-z]+\//i],
  ["email", /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/],
  ["stripe-account", /\bacct_[A-Za-z0-9]{10,}/],
  ["secret-key", /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{8,}|\bsk-[A-Za-z0-9]{20,}/],
  ["legal-entity", /\borris\b/i],
];

// Owner-specific patterns (private product names, customer names) live in a local,
// git-ignored file so the list itself is never published:
//   tools/leak_patterns.private.json   {"private-product": "\\b(?:name1|name2)\\b", ...}
// CI runs without it and checks only the generic patterns above.
export function privatePatterns(file = path.join(path.dirname(fileURLToPath(import.meta.url)), "leak_patterns.private.json")) {
  if (!fs.existsSync(file)) return [];
  return Object.entries(JSON.parse(fs.readFileSync(file, "utf8"))).map(([kind, src]) => [kind, new RegExp(src, "i")]);
}

// Allowed, with the reason. Matching is per line.
export const ALLOW = [
  [/@orrisai\/show-me-the-money/, "public npm package name (James 2026-12-07: keep)"],
  [/james@orris\.ai/, "commercial-license contact (James 2026-12-07: keep)"],
  [/noreply@anthropic\.com/, "commit attribution"],
  [/acct_X{4}/, "documentation placeholder"],
  [/[a-z0-9.+-]+@(?:example\.(?:com|org)|x\.com|person\.com|company\.com)/i, "example address"],
  [/support@<product-domain>|support@\{/, "template placeholder"],
];

const TEXT = /\.(md|mjs|js|cjs|json|jsonl|txt|py|sh|yml|yaml|html|svg|xml)$/i;

function files(p) {
  const st = fs.statSync(p);
  if (st.isFile()) return [p];
  return fs.readdirSync(p, { withFileTypes: true }).flatMap((e) => (e.name === "node_modules" ? [] : files(path.join(p, e.name))));
}

export function scan(paths, extra = privatePatterns()) {
  const patterns = [...PATTERNS, ...extra];
  const hits = [];
  for (const f of paths.flatMap(files).filter((f) => TEXT.test(f))) {
    fs.readFileSync(f, "utf8").split("\n").forEach((line, i) => {
      let rest = line;
      for (const [re] of ALLOW) rest = rest.replace(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"), "");
      for (const [kind, re] of patterns) if (re.test(rest)) hits.push({ kind, file: f, line: i + 1, text: line.trim().slice(0, 140) });
    });
  }
  return hits;
}

function isMain(metaUrl) {
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}

// The exact file list npm would publish (respects package.json "files" and .npmignore).
function npmPackFiles() {
  const out = execFileSync(process.platform === "win32" ? "npm.cmd" : "npm", ["pack", "--dry-run", "--json"], { encoding: "utf8", shell: process.platform === "win32" });
  return JSON.parse(out)[0].files.map((f) => f.path);
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  const targets = args[0] === "--npm-pack" ? npmPackFiles() : args;
  const hits = scan(targets);
  for (const h of hits) console.log(`${h.kind.padEnd(16)} ${h.file}:${h.line}  ${h.text}`);
  console.log(`\n${hits.length} hit(s)`);
  process.exit(hits.length ? 1 : 0);
}
