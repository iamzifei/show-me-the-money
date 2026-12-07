#!/usr/bin/env node
// Build the single-card bundle for platforms that list every SKILL.md as its own
// card (豆包, WorkBuddy, SkillHub). One top-level SKILL.md; every skill becomes
// modules/<name>/ with its SKILL.md renamed to MODULE.md, so the host registers
// one skill. Relative links like ../money/references/contracts/x.md keep
// resolving, because every module sits next to modules/money/.
// Alias skills (alias_of in frontmatter) are left out — new installs don't need them.
//
// Usage: node tools/build_bundle.mjs <skills-dir> <out-dir> <version> [--skillhub]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function copyDir(src, dest, rename = {}) {
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    // Hidden files, caches, and extension-less files (SkillHub rejects them; the bundle's
    // version lives in its SKILL.md description, so modules/money/VERSION isn't needed).
    if (e.name.startsWith(".") || e.name === "__pycache__" || (!e.isDirectory() && !path.extname(e.name))) continue;
    const s = path.join(src, e.name);
    const d = path.join(dest, rename[e.name] || e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

const isAlias = (text) => /^alias_of:/m.test(text.split(/\n---\n/)[0]);

export function buildBundle(skillsDir, outDir, version, { skillhub = false } = {}) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, "modules"), { recursive: true });
  const modules = [];
  for (const name of fs.readdirSync(skillsDir).sort()) {
    const skill = path.join(skillsDir, name, "SKILL.md");
    if (!/^money(-|$)/.test(name) || !fs.existsSync(skill)) continue;
    const text = fs.readFileSync(skill, "utf8");
    if (isAlias(text)) continue;
    copyDir(path.join(skillsDir, name), path.join(outDir, "modules", name), { "SKILL.md": "MODULE.md" });
    const desc = (/^description:\s*"?(.*?)"?\s*$/m.exec(text) || [])[1] || "";
    modules.push({ name, desc: desc.replace(/\s+/g, " ").slice(0, 160) });
  }
  const rows = modules.map((m) => `| \`${m.name}\` | \`modules/${m.name}/MODULE.md\` | ${m.desc.replace(/\|/g, "/")} |`).join("\n");
  // SkillHub needs slug + version in frontmatter; 豆包 rewrites SKILL.md when it sees
  // non-standard fields, so the GitHub/豆包 build keeps only name + description.
  const extra = skillhub
    ? `slug: show-me-the-money\nversion: ${version}\ndisplayName: 来财 · Show Me The Money\ncategory: business\nplatforms:\n  - workbuddy\n  - skillhub\n  - claude-code\n  - codex\nmetadata:\n  openclaw:\n    emoji: 💰\n`
    : "";
  const top = `---
name: money
${extra}description: "来财 Show Me The Money（版本 ${version}）— business skills in one package: find an idea, price and position it, build a site or SaaS, get customers, read the money, decide and keep commitments. Say what you're stuck on in plain words; it routes to the right module. Triggers: /money, 来财, 'what should I build', 'why no customers', 'why did revenue drop', 'build an SEO tool site', '下一步怎么走'."
---

# 来财 · Show Me The Money (bundle ${version})

This package holds ${modules.length} modules in one skill, for platforms that show one card per skill.

**How to run it**
1. Read \`modules/money/MODULE.md\` — the router — and follow it.
2. Wherever any module says \`../money-<x>/SKILL.md\`, read \`modules/money-<x>/MODULE.md\` instead.
   Relative paths such as \`../money/references/contracts/closing.md\` work as written from inside a module.
3. Run a module by reading its \`MODULE.md\` fully and following it. Scripts are called as written
   (\`node modules/<module>/scripts/…\`); if the host cannot run Node, skip the script step and say so.

| Module | File | What it does |
|---|---|---|
${rows}

License: CC BY-NC 4.0 for personal and internal use; selling or embedding it needs a commercial / OEM
license (see the project page). Source: https://github.com/iamzifei/show-me-the-money
`;
  fs.writeFileSync(path.join(outDir, "SKILL.md"), top);
  return { modules: modules.map((m) => m.name) };
}

function isMain(metaUrl) {
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  const skillhub = args.includes("--skillhub");
  const [skillsDir, outDir, version] = args.filter((a) => a !== "--skillhub");
  if (!skillsDir || !outDir || !version) {
    console.error("usage: node tools/build_bundle.mjs <skills-dir> <out-dir> <version>");
    process.exit(2);
  }
  const r = buildBundle(skillsDir, outDir, version, { skillhub });
  console.log(`bundle ${version}: ${r.modules.length} modules → ${outDir}`);
}
