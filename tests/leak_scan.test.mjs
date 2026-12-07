// Tests for tools/leak_scan.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scan } from "../tools/leak_scan.mjs";

test("flags paths, emails, stripe ids, private products; allows the decided exceptions", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "leak-"));
  fs.writeFileSync(path.join(d, "a.md"), [
    "see /Users/someone/x", "mail real@customer.io", "acct_1AbCdEfGhIjKlMnO", "we run secretapp",
    "npm i @orrisai/show-me-the-money", "contact james@orris.ai", "first@company.com", "acct_XXXX",
  ].join("\n"));
  assert.deepEqual(scan([d], [["private-product", /\bsecretapp\b/i]]).map((h) => h.kind), ["local-path", "email", "stripe-account", "private-product"]);
});
