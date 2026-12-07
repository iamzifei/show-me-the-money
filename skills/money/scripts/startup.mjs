#!/usr/bin/env node
// One-call startup for every money-* skill.
//
// Replaces a sequence the agent used to do by hand — read 4–7 contract files,
// resolve the state path, append telemetry, scan learnings, read atom files —
// which took 10–12 tool calls per run (measured on headless evals) and could
// exhaust a headless turn budget before any real work. This prints one JSON:
//   { state, learnings[], projectSkills[], atoms[], readWhen{}, headless? }
//
// Usage:
//   node startup.mjs <skill> [--mode headless] [--slug x]
//   node startup.mjs <skill> --outcome completed      (append the completion line only)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveState } from "./state_path.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ALL = ["pricing", "icp", "channel", "positioning", "competition", "conversion", "retention", "tech", "ops"];
const ALL_ATOMS = ["solopreneur_psychology", "market_observation", "agent_infra", "growth_tactics", "content_meta"];

// Which learning categories and atom slices each skill uses.
export const PROFILE = {
  money: { learnings: [], atoms: [] },
  "money-discover": { learnings: ["icp", "positioning", "channel", "competition"], atoms: ["market_observation", "growth_tactics"] },
  "money-strategy": { learnings: ["pricing", "icp", "channel", "positioning", "competition"], atoms: ["market_observation", "growth_tactics", "content_meta"] },
  "money-content": { learnings: ["positioning", "conversion", "channel"], atoms: ["content_meta", "growth_tactics"] },
  "money-outreach": { learnings: ["channel", "icp", "positioning", "conversion"], atoms: ["growth_tactics", "content_meta"] },
  "money-social": { learnings: ["channel", "icp", "positioning"], atoms: ["content_meta", "growth_tactics"] },
  "money-seo": { learnings: ["channel", "conversion", "positioning"], atoms: ["content_meta", "growth_tactics"] },
  "money-ads": { learnings: ["channel", "conversion", "pricing"], atoms: ["growth_tactics", "content_meta"] },
  "money-product": { learnings: ["tech", "ops", "conversion"], atoms: ["agent_infra"] },
  "money-quality": { learnings: ["tech", "ops"], atoms: ["agent_infra"] },
  "money-ops": { learnings: ["ops", "tech"], atoms: ["agent_infra"] },
  "money-finance": { learnings: ["pricing", "retention", "ops"], atoms: ["growth_tactics"] },
  "money-portfolio": { learnings: ["pricing", "retention", "ops", "channel"], atoms: ["solopreneur_psychology", "growth_tactics"] },
  "money-decide": { learnings: ALL, atoms: ["solopreneur_psychology"] },
  "money-diagnose": { learnings: ALL, atoms: ALL_ATOMS },
  "money-panel": { learnings: ALL, atoms: ALL_ATOMS },
  "money-retro": { learnings: [], atoms: ALL_ATOMS },
  "money-state": { learnings: [], atoms: [] },
  "money-learn": { learnings: [], atoms: [] },
  "money-skillify": { learnings: [], atoms: [] },
  "money-upgrade": { learnings: [], atoms: [] },
};

// Read a contract only when its trigger happens — never all of them up front.
export const READ_WHEN = {
  "sell-real.md": "before writing anything a third party will read (copy, emails, pages, reports)",
  "verification.md": "before reporting that something was built, deployed, sent or checked",
  "closing.md": "when finishing an interactive run",
  "archive.md": "when saving or restoring a session",
  "commitments.md": "when writing or reviewing a dated commitment",
  "handoff.md": "only if the headless block below isn't enough",
  "permissions.md": "only if an action's permission tier is unclear",
  "language.md": "only if the language to answer in is unclear",
};

const RANK = { validated: 0, emerging: 1, hypothesis: 2 };
const ATOM_LIMIT = 8;

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split("\n").filter(Boolean).flatMap((l) => {
    try {
      return [JSON.parse(l)];
    } catch {
      return [];
    }
  });
}

function headlessBlock(skill, slug) {
  return {
    rules: [
      "Ask nothing. Missing inputs become human_queue items {what, why, blocks}; stop at the last safe point with status needs_human.",
      "Tiers are cumulative: draft (files, PRs, drafts) < publish (deploy, post, send) < spend (ads, domains, paid APIs, within budget) < charge (prices, payment links). Default draft. Check before each action; above the granted tier → human_queue.",
      "Append one line per outward-facing action to <project>/audit.jsonl: {ts, skill, tier, action, target, input_ref}.",
      "Stop with status blocked on hitting the budget or after 3 consecutive failures of the same step.",
      "Return the envelope below as the last ```json block, all ten fields, and validate it first: node <money dir>/scripts/envelope.mjs '<json>' until it prints {\"ok\": true}.",
    ],
    envelope: { skill, slug, status: "completed | needs_human | blocked | failed", summary: "", gives: {}, artifacts: [], human_queue: [], actions: [], verification: "V0 | V1 | V2 | V3", todo_placeholders: 0 },
  };
}

export function startup({ skill, env = process.env, cwd = process.cwd(), homeDir = os.homedir(), atomsDir = path.join(HERE, "..", "knowledge", "atoms"), mode = "interactive", slug, outcome }) {
  const state = resolveState({ env, cwd, home: homeDir, slug });
  // Telemetry (local only; never block on failure).
  try {
    fs.mkdirSync(state.analytics, { recursive: true });
    fs.appendFileSync(path.join(state.analytics, "skill-usage.jsonl"), JSON.stringify({ skill, ts: new Date().toISOString(), slug: state.slug, outcome: outcome || "started", mode }) + "\n");
  } catch {}
  if (outcome) return { state, outcome };

  const prof = PROFILE[skill] || { learnings: [], atoms: [] };
  const learnings = readJsonl(path.join(state.project, "learnings.jsonl"))
    .filter((l) => prof.learnings.includes(l.category) && (RANK[l.confidence] ?? 2) <= 1)
    .map(({ id, category, confidence, pattern }) => ({ id, category, confidence, pattern }));
  const skillsDir = path.join(state.project, "skills");
  const projectSkills = fs.existsSync(skillsDir) ? fs.readdirSync(skillsDir).filter((n) => !n.startsWith(".")).sort() : [];
  const atoms = prof.atoms
    .flatMap((c) => readJsonl(path.join(atomsDir, `atoms_${c}.jsonl`)))
    .filter((a) => (RANK[a.confidence] ?? 2) <= 1)
    .sort((a, b) => (RANK[a.confidence] ?? 2) - (RANK[b.confidence] ?? 2))
    .slice(0, ATOM_LIMIT)
    .map(({ id, category, confidence, pattern }) => ({ id, category, confidence, pattern }));

  const out = { state, learnings, projectSkills, atoms, readWhen: READ_WHEN };
  if (mode === "headless") out.headless = headlessBlock(skill, state.slug);
  return out;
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
  const opt = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined);
  const skill = argv[0];
  if (!skill || skill.startsWith("--")) {
    console.error("usage: node startup.mjs <skill> [--mode headless] [--slug x] [--outcome completed]");
    process.exit(2);
  }
  process.stdout.write(JSON.stringify(startup({ skill, mode: opt("--mode") || "interactive", slug: opt("--slug"), outcome: opt("--outcome") }), null, 2) + "\n");
}
