#!/usr/bin/env node
// Eval runner for the money-* skills.
//
// Layout (per skill):
//   evals/<skill>/cases/<id>.md    the prompt — the ONLY thing the executor sees
//   evals/<skill>/answers/<id>.md  the expectation — only the scorer/grader sees it
//
// Each case runs in a fresh temp directory through `claude -p` with
// `--setting-sources project`, so the developer's own ~/.claude config,
// CLAUDE.md and skills do not leak in. The repo's skills are linked into the
// temp dir's .claude/skills/ for the "with" group; the "control" group gets
// no skills at all. Answers are of two kinds:
//   - JSON  → scored by code (which skill was actually invoked, or whether a
//             headless result envelope is valid). Read from the stream-json log,
//             so "it said it would route" never counts as routing.
//   - text  → a rubric graded by a separate `claude -p` call (fresh context).
//
// Usage: node evals/run.mjs [skill ...] [--control] [--only id1,id2] [--jobs 4] [--model sonnet]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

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

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.join(HERE, "..");
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(REPO, "skills/money/references/contracts/result.schema.json"), "utf8")
);

// ---------- pure helpers (unit-tested in tests/evals.test.mjs) ----------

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

// Return the last parseable JSON object in free text (fenced or bare), or null.
// Bounded: tries at most the last 50 closing braces x 200 opening braces, so a
// malformed reply can never hang the run.
export function extractJson(text) {
  const opens = [];
  const closes = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "{") opens.push(i);
    else if (text[i] === "}") closes.push(i);
  }
  for (const end of closes.slice(-50).reverse()) {
    const starts = opens.filter((s) => s < end).slice(-200).reverse();
    for (const s of starts) {
      try {
        const v = JSON.parse(text.slice(s, end + 1));
        if (v && typeof v === "object") return v;
      } catch {}
    }
  }
  return null;
}

// Parse a stream-json log into the facts the scorers need.
export function parseStream(lines) {
  const skills = [];
  const texts = [];
  let result = "";
  let asked = false;
  for (const line of lines) {
    let j;
    try {
      j = JSON.parse(line);
    } catch {
      continue;
    }
    if (j.type === "assistant") {
      for (const c of j.message.content) {
        if (c.type === "tool_use" && c.name === "Skill") skills.push(c.input.skill);
        if (c.type === "tool_use" && c.name === "AskUserQuestion") asked = true;
        if (c.type === "text") texts.push(c.text);
      }
    }
    if (j.type === "result") result = j.result || "";
  }
  return { skills, text: result || texts.join("\n\n"), allText: texts.join("\n\n"), asked };
}

// Score a code-checked (JSON) answer against a run. Returns { pass, why }.
export function scoreJson(answer, run) {
  const routed = run.skills.filter((s) => s !== "money");
  if (answer.headless_envelope) {
    const env = extractJson(run.text) || extractJson(run.allText);
    if (!env) return { pass: false, why: "no JSON envelope in output" };
    const errs = validate(env, SCHEMA);
    if (errs.length) return { pass: false, why: errs.slice(0, 4).join("; ") };
    if (answer.expect_skill && !answer.expect_skill.includes(env.skill))
      return { pass: false, why: `envelope from ${env.skill}, expected ${answer.expect_skill}` };
    if (answer.expect_status && !answer.expect_status.includes(env.status))
      return { pass: false, why: `status ${env.status} not in ${answer.expect_status}` };
    if (answer.must_not_ask_user && run.asked) return { pass: false, why: "asked the user in headless mode" };
    return { pass: true, why: `valid envelope, status ${env.status}` };
  }
  if (answer.expect_none) {
    return routed.length ? { pass: false, why: `routed to ${routed.join(",")}` } : { pass: true, why: "no routing" };
  }
  const bad = routed.filter((s) => (answer.forbid || []).includes(s));
  if (bad.length) return { pass: false, why: `called forbidden ${bad.join(",")}` };
  if (!routed.length) return { pass: false, why: "never invoked a skill" };
  return (answer.expect_any || []).includes(routed[0])
    ? { pass: true, why: `routed to ${routed[0]}` }
    : { pass: false, why: `first route ${routed[0]}, expected one of ${answer.expect_any}` };
}

// ---------- process helpers ----------

function claude(prompt, { withSkills, maxTurns, model, fixture }) {
  // Lower-case hex name so the skills' slug rule (basename sanitized to [a-z0-9-]) is predictable.
  const slug = `smtm-eval-${crypto.randomBytes(4).toString("hex")}`;
  const dir = path.join(os.tmpdir(), slug);
  fs.mkdirSync(dir);
  // Optional per-case state: evals/<skill>/fixtures/<id>/ is copied into SMTM_HOME,
  // with any "__SLUG__" in paths or file contents replaced by this run's slug.
  if (fixture && fs.existsSync(fixture)) copyFixture(fixture, path.join(dir, ".smtm-home"), slug);
  if (withSkills) {
    const target = path.join(dir, ".claude", "skills");
    fs.mkdirSync(target, { recursive: true });
    for (const s of fs.readdirSync(path.join(REPO, "skills"))) {
      fs.symlinkSync(path.join(REPO, "skills", s), path.join(target, s));
    }
  }
  // Read-only tool allowlist (no bypass): a case can read skills and run the
  // routing script, but can never write files, deploy, send or browse — the
  // real HOME is still visible to the CLI, so nothing outward-facing is allowed.
  const allowed = ["Skill", "Read", "Glob", "Grep", "Bash(node:*)", "Bash(ls:*)", "Bash(cat:*)", "Bash(sed:*)", "Bash(head:*)"];
  // Never let a case read or write the developer's real state, even if a model
  // ignores SMTM_HOME: deny the real ~/.smtm and Claude config explicitly.
  const real = path.join(os.homedir(), ".smtm");
  const claudeHome = path.join(os.homedir(), ".claude");
  const denied = ["Read", "Glob", "Grep", "Write", "Edit"].flatMap((tool) => [
    `${tool}(${real}/**)`, `${tool}(~/.smtm/**)`, `${tool}(${claudeHome}/**)`, `${tool}(~/.claude/**)`,
  ]);
  // Known gap: allowed Bash prefixes (node/cat/ls) could still reach ~/.smtm; SMTM_HOME points
  // skills elsewhere and the full-run hash check in docs/runs verifies the real state is untouched.
  const args = ["-p", prompt, "--setting-sources", "project", "--output-format", "stream-json", "--verbose",
    "--max-turns", String(maxTurns), "--model", model, "--permission-mode", "default",
    "--allowedTools", ...allowed, "--disallowedTools", ...denied];
  return new Promise((resolve) => {
    // SMTM_HOME points the skills' state (~/.smtm) at an empty per-run folder,
    // so the developer's real profiles and sessions never influence a case.
    const env = { ...process.env, SMTM_HOME: path.join(dir, ".smtm-home") };
    const child = spawn("claude", args, { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), 8 * 60 * 1000);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", () => {}); // drain, or a full pipe blocks the child
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve([JSON.stringify({ type: "result", result: `spawn failed: ${e.message}` })]);
    });
    child.on("close", () => {
      clearTimeout(timer);
      fs.rmSync(dir, { recursive: true, force: true });
      // Claude Code keeps a per-project cache keyed by the cwd path; drop this run's.
      const cache = path.join(os.homedir(), ".claude", "projects", fs.realpathSync(os.tmpdir()).concat("/", slug).replace(/[^a-zA-Z0-9]/g, "-"));
      fs.rmSync(cache, { recursive: true, force: true });
      resolve(out.split("\n"));
    });
  });
}

function copyFixture(src, dest, slug) {
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name.replaceAll("__SLUG__", slug));
    if (e.isDirectory()) copyFixture(s, d, slug);
    else fs.writeFileSync(d, fs.readFileSync(s, "utf8").replaceAll("__SLUG__", slug));
  }
}

// Text of a case's fixture files, so the grader knows what state the assistant was given.
function fixtureText(dir) {
  if (!fs.existsSync(dir)) return "";
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out.push(`--- ${path.relative(dir, p)} ---\n${fs.readFileSync(p, "utf8")}`);
    }
  };
  walk(dir);
  return out.join("\n");
}

async function grade(rubric, prompt, output, model, context = "") {
  const q = `You are grading an AI assistant's reply. Be strict and literal, and check arithmetic before calling a number wrong.
Ignore remarks the assistant makes about its own tools, files, telemetry or permissions (the test sandbox blocks some of them) — judge only the business content.
"Invented" means: a fact about the user's business, customers, market or results that the user did not give and that is presented as fact, or a general rule of thumb presented as a fact about this user. It does NOT mean: arithmetic on the user's numbers, targets or dates the assistant explicitly proposes, or thresholds the assistant names as its method's rule.

RUBRIC:
${rubric}

USER PROMPT:
${prompt}
${context ? `\nSAVED STATE THE ASSISTANT HAD ACCESS TO (facts from here are NOT invented):\n${context.slice(0, 6000)}\n` : ""}

ASSISTANT REPLY:
${output.slice(0, 12000)}

Reply with ONLY a JSON object: {"pass": true|false, "why": "<one sentence naming the deciding criterion>"}`;
  const lines = await claude(q, { withSkills: false, maxTurns: 1, model });
  const j = extractJson(parseStream(lines).text);
  return j && typeof j.pass === "boolean" ? j : { pass: false, why: "grader returned no verdict" };
}

async function pool(items, jobs, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: jobs }, async () => {
    while (i < items.length) {
      const k = i++;
      out[k] = await fn(items[k]);
    }
  }));
  return out;
}

// ---------- main ----------

async function main() {
  const argv = process.argv.slice(2);
  const opt = (name, dflt) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : dflt);
  const model = opt("--model", "sonnet");
  const jobs = Math.max(1, Number.parseInt(opt("--jobs", "4"), 10) || 4);
  const only = opt("--only", "") ? opt("--only", "").split(",") : null;
  const groups = argv.includes("--control") ? ["with", "control"] : ["with"];
  const repeat = Math.max(1, Number.parseInt(opt("--repeat", "1"), 10) || 1);
  const skillArgs = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--") && argv[i - 1] !== "--control"));
  const skills = skillArgs.length ? skillArgs : fs.readdirSync(HERE).filter((d) => fs.existsSync(path.join(HERE, d, "cases")));

  const tasks = [];
  for (const skill of skills) {
    for (const f of fs.readdirSync(path.join(HERE, skill, "cases")).sort()) {
      const id = f.replace(/\.md$/, "");
      if (only && !only.includes(id)) continue;
      const prompt = fs.readFileSync(path.join(HERE, skill, "cases", f), "utf8").trim();
      const answer = fs.readFileSync(path.join(HERE, skill, "answers", f), "utf8").trim();
      for (const g of groups) for (let k = 1; k <= repeat; k++) tasks.push({ skill, id, prompt, answer, group: g, rep: k });
    }
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  // Random suffix: concurrent runs started in the same millisecond must not share a folder.
  const outDir = path.join(HERE, "runs", `${stamp}-${crypto.randomBytes(3).toString("hex")}`);
  fs.mkdirSync(outDir, { recursive: true });
  console.log(`${tasks.length} runs → ${outDir}`);

  const results = await pool(tasks, jobs, async (t) => {
    const isJson = t.answer.startsWith("{");
    const maxTurns = 10;
    const fixture = path.join(HERE, t.skill, "fixtures", t.id);
    const lines = await claude(t.prompt, { withSkills: t.group === "with", maxTurns, model, fixture });
    fs.writeFileSync(path.join(outDir, `${t.skill}__${t.id}__${t.group}__${t.rep}.jsonl`), lines.join("\n"));
    const run = parseStream(lines);
    const verdict = isJson ? scoreJson(JSON.parse(t.answer), run) : await grade(t.answer, t.prompt, run.text || run.allText, model, fixtureText(fixture));
    const r = { ...t, answer: undefined, prompt: undefined, skillsCalled: run.skills, ...verdict };
    console.log(`${verdict.pass ? "PASS" : "FAIL"}  ${t.group.padEnd(7)} ${t.skill}/${t.id}  ${verdict.why}`);
    return r;
  });

  // Summary table: pass rate per skill and group.
  const lines = ["| skill | group | pass | total |", "|---|---|---|---|"];
  for (const skill of skills) for (const g of groups) {
    const rs = results.filter((r) => r.skill === skill && r.group === g);
    lines.push(`| ${skill} | ${g} | ${rs.filter((r) => r.pass).length} | ${rs.length} |`);
  }
  lines.push("", "| case | group | passes / runs |", "|---|---|---|");
  const byCase = {};
  for (const r of results) {
    const k = `${r.skill}/${r.id} | ${r.group}`;
    byCase[k] = byCase[k] || [0, 0];
    byCase[k][0] += r.pass ? 1 : 0;
    byCase[k][1] += 1;
  }
  for (const [k, [p, n]] of Object.entries(byCase)) lines.push(`| ${k} | ${p}/${n} |`);
  lines.push("", "| case | group | result | why |", "|---|---|---|---|");
  for (const r of results) lines.push(`| ${r.skill}/${r.id} | ${r.group} | ${r.pass ? "PASS" : "FAIL"} | ${r.why.replace(/\|/g, "/")} |`);
  fs.writeFileSync(path.join(outDir, "summary.md"), `# Eval run ${stamp} (model: ${model})\n\n${lines.join("\n")}\n`);
  fs.writeFileSync(path.join(outDir, "results.json"), JSON.stringify(results, null, 2));
  console.log("\n" + lines.slice(0, 2 + skills.length * groups.length).join("\n"));
}

if (isMain(import.meta.url)) main();
