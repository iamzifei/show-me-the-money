#!/usr/bin/env node
// Lists every installed money-* skill with its Handoff fields, as JSON.
//
// The /money router calls this instead of keeping its own hard-coded skill
// table, so a skill's own "## Handoff" section is the single source of truth
// for what it takes and gives. The router then works backwards from the
// user's end goal: pick the skill whose "gives" matches, check its "takes".
//
// Usage: node route_candidates.mjs [skillsDir]
//   skillsDir defaults to the directory two levels up from this script
//   (i.e. the folder that contains money/, money-content/, ...).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// True when this file is the script node was asked to run. Compares real paths,
// because the skill is often reached through a symlink (~/.claude/skills/money ->
// a checkout); argv[1] keeps the link path while import.meta.url is resolved.
function isMain(metaUrl) {
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}

const FIELDS = {
  Takes: "takes",
  Gives: "gives",
  "Does not give": "doesNotGive",
  "Often followed by": "oftenFollowedBy",
};

// Extract the four Handoff fields from one SKILL.md text; missing fields are null.
export function parseHandoff(text) {
  const after = text.split(/^## Handoff\s*$/m)[1];
  const section = after ? after.split(/^## /m)[0] : "";
  const out = { takes: null, gives: null, doesNotGive: null, oftenFollowedBy: null };
  for (const [label, key] of Object.entries(FIELDS)) {
    const m = section.match(new RegExp(`^- \\*\\*${label}\\*\\*:\\s*(.+)$`, "m"));
    if (m) out[key] = m[1].trim();
  }
  return out;
}

// Read the `description:` value from frontmatter (quotes stripped).
function description(text) {
  const m = text.match(/^---\n[\s\S]*?^description:\s*"?(.*?)"?\s*$/m);
  return m ? m[1] : "";
}

// A skill's instructions: SKILL.md when installed as separate skills, MODULE.md inside the
// single-card bundle (tools/build_bundle.mjs), where only the top-level file may be SKILL.md.
function fileOf(dir, name) {
  for (const f of ["SKILL.md", "MODULE.md"]) {
    const p = path.join(dir, name, f);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

export function listCandidates(skillsDir) {
  return fs
    .readdirSync(skillsDir)
    .filter((n) => /^money(-|$)/.test(n) && fileOf(skillsDir, n))
    .sort()
    .map((name) => ({ name, text: fs.readFileSync(fileOf(skillsDir, name), "utf8") }))
    // Alias skills (renamed in v3, kept one version) only forward to their target; never route to them.
    .filter(({ text }) => !/^---\n[\s\S]*?^alias_of:/m.test(text.split(/\n---\n/)[0] + "\n"))
    .map(({ name, text }) => ({ skill: name, description: description(text), ...parseHandoff(text) }));
}

if (isMain(import.meta.url)) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const dir = path.resolve(process.argv[2] || path.join(here, "..", ".."));
  process.stdout.write(JSON.stringify(listCandidates(dir), null, 2) + "\n");
}
