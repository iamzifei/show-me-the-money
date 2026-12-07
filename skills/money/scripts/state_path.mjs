#!/usr/bin/env node
// Prints where money-* state lives for the current project, as JSON:
//   { home, slug, sessions, project, analytics, reports }
// Skills call this instead of expanding $SMTM_HOME or re-implementing the slug
// rule in shell, which some agent sandboxes refuse (variable expansion) and
// which drifted between skills. One implementation = one answer.
//
// Usage: node state_path.mjs [--slug <name>]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "default";
}

/** Resolve state paths. $SMTM_HOME overrides ~/.smtm; slug = --slug, else cwd basename, else "default" in $HOME. */
export function resolveState({ env, cwd, home, slug }) {
  const root = env.SMTM_HOME || path.join(home, ".smtm");
  const s = slug ? slugify(slug) : path.resolve(cwd) === path.resolve(home) ? "default" : slugify(path.basename(cwd));
  return {
    home: root,
    slug: s,
    sessions: path.join(root, "sessions", s),
    project: path.join(root, "projects", s),
    analytics: path.join(root, "analytics"),
    reports: path.join(root, "reports", s),
  };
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
  const slug = argv.includes("--slug") ? argv[argv.indexOf("--slug") + 1] : undefined;
  process.stdout.write(JSON.stringify(resolveState({ env: process.env, cwd: process.cwd(), home: os.homedir(), slug }), null, 2) + "\n");
}
