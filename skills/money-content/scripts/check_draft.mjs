#!/usr/bin/env node
// Mechanical pre-publish check for a content draft (sell-real contract).
//
// Flags what a model tends to slip past itself:
//   - unresolved [TODO: …] / 【TODO: …】 / 【待补】 placeholders, and whether the draft
//     ends with the "To fill" list the contract requires
//   - value claims ("time saved", "without this tool you'd…") and unsourced
//     superlatives (#1, best, guaranteed, fastest) — blocking
//   - hearsay ("customers tell me…") without the quoted words — blocking
//   - hollow buzzwords (leverage, synergy, 赋能, 闭环 …) — warning only
// A draft with any blocking item is "draft"; otherwise "ready".
//
// Usage: node check_draft.mjs <file>  |  node check_draft.mjs --text "<draft>"   (prints JSON; exit 1 when verdict is "draft")
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const PLACEHOLDER = /\[TODO[^\]]*\]|【(?:TODO|待补)[^】]*】/g;
// English heading needs a word boundary; CJK headings have none, so match them up to end of line.
const TO_FILL = /^#{0,4}\s*(?:to fill\b|待补清单|待补)\s*[:：]?\s*$/im;

// Claims that need a named, current source on the same line to pass.
const SUPERLATIVES = [/#1\b/i, /\bnumber one\b/i, /\bthe best\b/i, /\bfastest\b/i, /\bguarantee(?:d|s)?\b/i, /\bcheapest\b/i, /第一名|最好的|最便宜|保证(?!金)/];
const VALUE_CLAIMS = [/time saved/i, /without this (?:tool|skill|product)/i, /saves? you \d+ (?:hours|weeks|days)/i];
// Only an explicit label or a link counts as a source ("per month" or "根据数据" do not).
// Hearsay ("customers tell me…", "客户常说…") must quote the actual words on the same line,
// otherwise it reads as a testimonial nobody gave.
const HEARSAY = [/\b(?:customers?|clients?|owners?|users?|people|everyone|they)\b[^.!?\n]{0,30}\b(?:tell|told|say|said|ask|asked|keep saying)\b/i,
  /(?:客户|用户|老板|大家|很多人|经常有人)[^。！？\n]{0,10}(?:常说|常跟我说|总说|都说|问我|跟我说)/, /我听到最多/];
const QUOTED = /["“”「」『』]/;
const SOURCE = /https?:\/\/|\bsource\s*:|来源\s*[:：]/i;

const HOLLOW = ["leverage", "synergy", "game-changer", "seamless", "cutting-edge", "unlock", "empower", "revolutionize", "next-level", "world-class", "holistic", "robust",
  "赋能", "闭环", "抓手", "打通", "链路", "颗粒度", "底层逻辑", "降本增效", "沉淀", "心智"];

export function checkDraft(text) {
  const placeholders = text.match(PLACEHOLDER) || [];
  const claims = [];
  for (const line of text.split("\n")) {
    for (const re of VALUE_CLAIMS) if (re.test(line)) claims.push({ kind: "value-claim", line: line.trim().slice(0, 120) });
    if (!QUOTED.test(line)) for (const re of HEARSAY) if (re.test(line)) { claims.push({ kind: "unquoted-hearsay", line: line.trim().slice(0, 120) }); break; }
    if (SOURCE.test(line)) continue; // a superlative with its source on the same line is allowed
    for (const re of SUPERLATIVES) if (re.test(line)) claims.push({ kind: "unsourced-superlative", line: line.trim().slice(0, 120) });
  }
  const lower = text.toLowerCase();
  const hollow = HOLLOW.filter((w) => lower.includes(w.toLowerCase()));
  const toFillList = TO_FILL.test(text);
  const blocking = placeholders.length > 0 || claims.length > 0;
  return { placeholders, toFillList, claims, hollow, verdict: blocking ? "draft" : "ready" };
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
  // --text "<draft>" for agents that can't write a file first; otherwise a file path.
  const text = argv[0] === "--text" ? argv.slice(1).join(" ") : argv[0] ? fs.readFileSync(argv[0], "utf8") : null;
  if (text === null) {
    console.error("usage: node check_draft.mjs <file>   |   node check_draft.mjs --text \"<draft>\"");
    process.exit(2);
  }
  const r = checkDraft(text);
  if (r.placeholders.length && !r.toFillList) r.note = "placeholders present but no 'To fill' list at the end";
  process.stdout.write(JSON.stringify(r, null, 2) + "\n");
  process.exit(r.verdict === "draft" ? 1 : 0);
}
