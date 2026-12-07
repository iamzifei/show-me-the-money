// Unit tests for skills/money/scripts/state_path.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveState, slugify } from "../skills/money/scripts/state_path.mjs";

test("slugify lower-cases and replaces anything outside [a-z0-9-]", () => {
  assert.equal(slugify("My App_v2"), "my-app-v2");
  assert.equal(slugify("--x--"), "x");
});

test("SMTM_HOME overrides ~/.smtm; slug comes from the cwd basename", () => {
  const r = resolveState({ env: { SMTM_HOME: "/tmp/h" }, cwd: "/work/Acme Notes", home: "/Users/u" });
  assert.equal(r.home, "/tmp/h");
  assert.equal(r.slug, "acme-notes");
  assert.equal(r.sessions, "/tmp/h/sessions/acme-notes");
  assert.equal(r.project, "/tmp/h/projects/acme-notes");
});

test("running from $HOME gives the 'default' slug; --slug overrides", () => {
  assert.equal(resolveState({ env: {}, cwd: "/Users/u", home: "/Users/u" }).slug, "default");
  assert.equal(resolveState({ env: {}, cwd: "/x/y", home: "/Users/u", slug: "Other" }).slug, "other");
  assert.equal(resolveState({ env: {}, cwd: "/x/y", home: "/Users/u" }).home, "/Users/u/.smtm");
});
