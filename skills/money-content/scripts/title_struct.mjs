#!/usr/bin/env node
// Find which title SHAPES over-perform in YOUR OWN data — instead of a generic
// "viral formula" list. Ported from the author's aikey title_struct.py.
//
// Method: rank posts by a metric (saves, CTR, completion…), split TOP 25% vs the rest,
// and compare how often each structure appears in each group (lift = high% / base%).
// Give two CSVs from differently-styled sources to run the replication check: a shape
// only counts as a pattern if it lifts in BOTH. Output is structure only — no titles
// are printed, so nothing copied from a benchmark account leaks into a deliverable.
//
// Usage: node title_struct.mjs a.csv [b.csv] --title title --metric saves
import fs from "node:fs";
import { fileURLToPath } from "node:url";

export const MIN_TOTAL = 100; // below this, no conclusions
export const MIN_HITS = 12; // a structure needs this many hits in the TOP group to count
const UP = 1.35;
const DOWN = 0.74;

// Each structure: [English pattern, Chinese pattern]. A title matches if either does.
const STRUCT = {
  "S1 numbered list": [/^\D{0,15}\d+\s+(?:ways|tips|steps|things|reasons|mistakes|lessons|tools|rules|ideas)\b/i, /^\D{0,10}\d+\s*(?:个|条|种|招|步|点|件|款|类)/],
  "S2 number with unit": [/(?:\$\s?\d|\d+\s*(?:days?|weeks?|months?|years?|minutes?|hours?|k\b|%|x\b))/i, /\d+\s*(?:天|周|月|年|分钟|小时|块|元|万|倍|%)/],
  "S3 audience callout": [/^(?:for |if you|founders?|indie|solo|beginners?|developers?|creators?)\b/i, /^(?:.{0,6})?(?:你|你们|普通人|新手|小白|老板|打工|上班族|宝妈|学生|中年|年轻人)/],
  "S4 question opener": [/^(?:why|how|what|should|is|are|can|do|does)\b/i, /^(?:为什么|怎么|如何|凭什么|是不是|能不能|要不要|该不该)/],
  "S5 negative imperative": [/^(?:don'?t|stop|never|quit)\b/i, /^(?:别|不要|千万别|再也不|停止)/],
  "S6 correcting a belief": [/\b(?:wrong|myth|mistake|backwards|not what you think)\b/i, /(?:错了|搞反|想错|误区|白干|白费|其实不|并不|根本不)/],
  "S7 revealing the hidden": [/\b(?:truth|secret|behind|nobody tells|no one tells|real reason)\b/i, /(?:真相|背后|内幕|秘密|没人告诉|不会告诉|真实原因|底层)/],
  "S8 contrast": [/\b(?:not .{1,30} but|vs\.?|instead of|rather than)\b/i, /(?:不是.{1,12}(?:而是|是)|.{1,8}vs|比.{1,10}还|与其.{1,10}不如)/],
  "S9 first person": [/^(?:i|we|my|our)\b/i, /^(?:我|我们)(?!们?好)/],
  "S10 result first": [/^.{0,25}\b(?:made|hit|reached|grew|got to|went from)\b/i, /^.{0,12}(?:做到|做成|赚到|涨到|拿到|干到|做出)/],
  "S11 condition promise": [/\b(?:without|no[- ]code|zero|even if|free)\b/i, /(?:只要|哪怕|即使|就算|不用|不需要|零基础|不花钱)/],
  "S12 time bound": [/\b(?:today|this year|this week|first time|last time|in \d+ (?:days|weeks))\b/i, /(?:今年|明年|现在|马上|立刻|当天|一天|一周|第一次|最后)/],
};

export function tagTitle(title) {
  return Object.entries(STRUCT).filter(([, res]) => res.some((re) => re.test(title))).map(([name]) => name);
}

/**
 * Parse a platform metric: "1.2万" → 12000, "3w" → 30000, "2.5k" → 2500, "1,234" → 1234.
 * Returns null for empty / unparseable values (the caller reports how many were dropped).
 */
export function parseMetric(v) {
  const s = String(v ?? "").trim().replace(/,/g, "");
  const m = /^(-?\d+(?:\.\d+)?)\s*(万|w|k|千)?$/i.exec(s);
  if (!m) return null;
  const mult = { "万": 1e4, w: 1e4, W: 1e4, k: 1e3, K: 1e3, "千": 1e3 }[m[2]] || 1;
  return Number(m[1]) * mult;
}

/** rows: [{title, metric}] → per-structure hit rates in TOP 25% vs the rest. Zero-metric rows stay in. */
export function analyse(rows) {
  const data = rows.filter((r) => r.title && typeof r.metric === "number" && r.metric >= 0).sort((a, b) => b.metric - a.metric);
  const cut = Math.max(1, Math.floor(data.length * 0.25));
  const hi = data.slice(0, cut);
  const base = data.slice(cut);
  const structures = {};
  for (const name of Object.keys(STRUCT)) {
    const h = hi.filter((r) => tagTitle(r.title).includes(name)).length;
    const b = base.filter((r) => tagTitle(r.title).includes(name)).length;
    const hp = (100 * h) / hi.length;
    const bp = base.length ? (100 * b) / base.length : 0;
    structures[name] = { highPct: hp, basePct: bp, lift: bp ? hp / bp : hp ? Infinity : 1, highHits: h };
  }
  return { n: data.length, nHigh: hi.length, enough: data.length >= MIN_TOTAL, structures };
}

/** Cross-source verdict per structure. */
export function replicate(a, b) {
  const out = {};
  for (const name of Object.keys(a.structures)) {
    const x = a.structures[name];
    const y = b.structures[name];
    const up = x.lift >= UP && y.lift >= UP;
    const down = x.lift <= DOWN && y.lift <= DOWN;
    // Both sources must be large enough overall AND have enough hits in their TOP group.
    const enough = a.enough !== false && b.enough !== false && x.highHits >= MIN_HITS && y.highHits >= MIN_HITS;
    out[name] = up && enough ? "replicated-up" : down && enough ? "replicated-down" : up || down ? "same-direction-low-sample" : "not-replicated";
  }
  return out;
}

/** Minimal RFC-4180 CSV parser (quoted fields, escaped quotes, commas, newlines). */
export function parseCsv(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.replace(/^﻿/, ""), r[i] ?? ""])));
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
  const opt = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
  const tcol = opt("--title", "title");
  const mcol = opt("--metric", "saves");
  const files = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--"))).slice(0, 2);
  if (!files.length) {
    console.error("usage: node title_struct.mjs a.csv [b.csv] --title title --metric saves");
    process.exit(2);
  }
  const dropped = [];
  const results = files.map((f) => {
    const raw = parseCsv(fs.readFileSync(f, "utf8"));
    const rows = raw.map((r) => ({ title: (r[tcol] || "").trim(), metric: parseMetric(r[mcol]) }));
    dropped.push(rows.filter((r) => r.metric === null).length);
    return analyse(rows);
  });
  const out = { sources: results.map((r, i) => ({ file: `source ${"AB"[i]}`, ...r, droppedUnparseableMetric: dropped[i], warning: r.enough ? undefined : `only ${r.n} rows (< ${MIN_TOTAL}): no conclusions` })) };
  if (results.length === 2) out.replication = replicate(results[0], results[1]);
  else out.note = "One source only: lifts describe this source, not a rule. Add a second, differently-styled source to test replication.";
  process.stdout.write(JSON.stringify(out, (k, v) => (v === Infinity ? "inf" : v), 2) + "\n");
}
