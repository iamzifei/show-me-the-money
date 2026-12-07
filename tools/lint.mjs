#!/usr/bin/env node
// Structural linter for the money-* skill suite.
//
// Why this exists: rules written only in markdown ("every skill must have a
// Handoff section", "never estimate time saved") drift silently. This script
// turns the ones that can be checked mechanically into a hard gate.
//
// Usage:  node tools/lint.mjs [repoRoot]      (exit 1 on any error)
// Errors fail the run; warnings (e.g. line budget) are printed but pass.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseHandoff } from "../skills/money/scripts/route_candidates.mjs";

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

// SKILL.md files above this many lines get a warning; details belong in references/.
export const LINE_BUDGET = 250;

// Phrases that only appear in fabricated value claims (see contracts/closing.md).
const BANNED_PHRASES = [/time saved/i, /without this skill/i];


// Recursively list files under dir (skips dot-directories).
function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

// Parse the leading YAML frontmatter just enough to read top-level scalar keys.
function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const fm = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([a-zA-Z_-]+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].trim();
  }
  return fm;
}

export function lintRepo(root) {
  const errors = [];
  const warnings = [];
  const skillsDir = path.join(root, "skills");
  const contractsDir = path.join(skillsDir, "money", "references", "contracts");
  const err = (file, rule, msg) => errors.push({ file: path.relative(root, file), rule, msg });

  // 1. Every JSON file under skills/ must parse.
  const allFiles = walk(skillsDir);
  for (const f of allFiles.filter((f) => f.endsWith(".json"))) {
    try {
      JSON.parse(fs.readFileSync(f, "utf8"));
    } catch (e) {
      err(f, "json-parse", e.message);
    }
  }

  // 2. Markdown-wide rules: banned value-estimate phrases and dead contract refs.
  //    The contracts themselves are exempt from the phrase ban (closing.md names
  //    the banned phrases in order to ban them).
  for (const f of allFiles.filter((f) => f.endsWith(".md"))) {
    const text = fs.readFileSync(f, "utf8");
    const isContract = f.startsWith(contractsDir + path.sep);
    if (!isContract) {
      for (const line of text.split("\n")) {
        for (const re of BANNED_PHRASES) if (re.test(line)) err(f, "banned-phrase", line.trim().slice(0, 80));
      }
    }
    for (const m of text.matchAll(/contracts\/([a-z.-]+\.(?:md|json))/g)) {
      if (!fs.existsSync(path.join(contractsDir, m[1]))) err(f, "dead-contract-ref", m[1]);
    }
  }

  // 2b. The router ships its own copy of VERSION (the installed skills folder
  //     has no package root); it must match the repo's root VERSION.
  const rootVersion = path.join(root, "VERSION");
  if (fs.existsSync(rootVersion)) {
    const v = path.join(skillsDir, "money", "VERSION");
    const want = fs.readFileSync(rootVersion, "utf8").trim();
    const got = fs.existsSync(v) ? fs.readFileSync(v, "utf8").trim() : null;
    if (got !== want) err(v, "version-sync", `skills/money/VERSION=${got} root=${want}`);
    const pkg = path.join(root, "package.json");
    if (fs.existsSync(pkg)) {
      const pv = JSON.parse(fs.readFileSync(pkg, "utf8")).version;
      if (pv !== want) err(pkg, "version-sync", `package.json=${pv} root=${want}`);
    }
  }

  // 2c. The Claude Code plugin manifest must list every skill directory.
  const mkt = path.join(root, ".claude-plugin", "marketplace.json");
  if (fs.existsSync(mkt)) {
    const listed = new Set(JSON.parse(fs.readFileSync(mkt, "utf8")).plugins.flatMap((p) => p.skills || []).map((s) => s.replace(/^\.\/skills\//, "")));
    for (const name of fs.readdirSync(skillsDir)) {
      if (fs.existsSync(path.join(skillsDir, name, "SKILL.md")) && !listed.has(name)) err(mkt, "marketplace-missing", `${name} is not listed`);
    }
  }

  // 3. Per-skill rules on each skills/<name>/SKILL.md.
  for (const name of fs.readdirSync(skillsDir)) {
    const file = path.join(skillsDir, name, "SKILL.md");
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    const fm = frontmatter(text);
    if (fm.name !== name) err(file, "frontmatter-name", `name "${fm.name}" != dir "${name}"`);
    if (!fm.description) err(file, "frontmatter-description", "missing description");
    if (fm.alias_of && !fs.existsSync(path.join(skillsDir, fm.alias_of, "SKILL.md"))) {
      err(file, "alias-target", `alias_of "${fm.alias_of}" does not exist`);
    }
    if (/^## Language Selection/m.test(text)) err(file, "no-local-language-menu", "use contracts/language.md");
    if (/^## Value Quantification/m.test(text)) err(file, "no-value-quantification", "use contracts/closing.md");

    // Handoff: parsed exactly the way the router parses it, so lint and router agree.
    const h = parseHandoff(text);
    const missing = Object.entries(h).filter(([, v]) => !v).map(([k]) => k);
    if (missing.length) err(file, "handoff-section", `missing or unparseable: ${missing.join(", ")}`);

    const lines = text.split("\n").length;
    if (lines > LINE_BUDGET) warnings.push({ file: path.relative(root, file), rule: "line-budget", msg: `${lines} lines` });
  }
  return { errors, warnings };
}

// CLI entry point.
if (isMain(import.meta.url)) {
  const root = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
  const { errors, warnings } = lintRepo(root);
  for (const w of warnings) console.log(`warn  ${w.rule.padEnd(24)} ${w.file}  ${w.msg}`);
  for (const e of errors) console.log(`ERROR ${e.rule.padEnd(24)} ${e.file}  ${e.msg}`);
  console.log(`\n${errors.length} error(s), ${warnings.length} warning(s)`);
  process.exit(errors.length ? 1 : 0);
}
