// Unit tests for skills/money-product/scripts/prepublish_check.mjs (offline mode).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkSite, similarity } from "../skills/money-product/scripts/prepublish_check.mjs";

const BASE = "https://example.app";
const page = ({ title = "JSON to CSV Converter — Free, In Your Browser", desc = "Convert JSON to CSV instantly in your browser. No upload, no signup, works offline for files up to 50 MB.", canonical = `${BASE}/`, h1 = "<h1>JSON to CSV</h1>", extra = "", lang = "en" } = {}) => `<!doctype html>
<html lang="${lang}"><head><title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${title}"><meta property="og:image" content="${BASE}/og.png">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebApplication","name":"JSON to CSV"}</script>
</head><body>${h1}<p>Paste JSON, get CSV.</p><img src="/a.png" alt="demo">${extra}</body></html>`;

function site(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "smtm-site-"));
  for (const [f, c] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), c);
  }
  return dir;
}
const GOOD = {
  "index.html": page({ extra: '<a href="/about/">About</a>' }),
  "about/index.html": page({ title: "About JSON to CSV — Who Builds It and Why", desc: "Why we built a private, in-browser JSON to CSV converter and how it handles your data without uploading it anywhere.", canonical: `${BASE}/about/`, h1: "<h1>About</h1>" }),
  "sitemap.xml": `<?xml version="1.0"?><urlset><url><loc>${BASE}/</loc></url><url><loc>${BASE}/about/</loc></url></urlset>`,
  "robots.txt": `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`,
  "llms.txt": "# JSON to CSV\n> In-browser converter.\n",
  "a.png": "x",
};
const codes = (r) => r.issues.filter((i) => i.severity === "error").map((i) => i.code).sort();

test("a clean site passes with no errors", () => {
  const r = checkSite(site(GOOD), { base: BASE });
  assert.deepEqual(codes(r), []);
  assert.equal(r.ok, true);
  assert.equal(r.pages, 2);
});

test("missing title/description/h1 and duplicate titles are errors with a fix", () => {
  const r = checkSite(site({ ...GOOD, "about/index.html": page({ canonical: `${BASE}/about/`, h1: "" }) }), { base: BASE });
  assert.ok(codes(r).includes("h1-count"));
  assert.ok(codes(r).includes("title-duplicate"));
  assert.ok(r.issues.every((i) => i.file && i.fix));
});

test("canonical must be absolute and on the base host", () => {
  const r = checkSite(site({ ...GOOD, "index.html": page({ canonical: "/" }) }), { base: BASE });
  assert.ok(codes(r).includes("canonical-invalid"));
});

test("sitemap must list every page; robots must not block and must point to the sitemap", () => {
  const r = checkSite(site({ ...GOOD, "sitemap.xml": `<urlset><url><loc>${BASE}/</loc></url></urlset>`, "robots.txt": "User-agent: *\nDisallow: /\n" }), { base: BASE });
  const c = codes(r);
  assert.ok(c.includes("sitemap-missing-page"));
  assert.ok(c.includes("robots-blocks-all"));
  assert.ok(c.includes("robots-no-sitemap"));
});

test("broken internal links, missing alt, invalid JSON-LD and missing llms.txt are caught", () => {
  const bad = { ...GOOD, "index.html": page({ extra: '<a href="/nope/">x</a><img src="/a.png">' }).replace('"name":"JSON to CSV"}', '"name":}') };
  delete bad["llms.txt"];
  const c = codes(checkSite(site(bad), { base: BASE }));
  for (const k of ["broken-link", "img-alt", "jsonld-invalid", "llms-missing"]) assert.ok(c.includes(k), k);
});

test("hreflang alternates must be reciprocal and include x-default", () => {
  const alt = (self) => `<link rel="alternate" hreflang="en" href="${BASE}/"><link rel="alternate" hreflang="zh" href="${BASE}/zh/">${self}`;
  const files = { ...GOOD,
    "index.html": page({ extra: "" }).replace("</head>", alt("") + "</head>"),
    "zh/index.html": page({ title: "JSON 转 CSV 在线工具 — 浏览器内免费转换", desc: "在浏览器里把 JSON 转成 CSV，不上传文件、不用注册，五十兆以内的文件都能离线处理，适合日常数据整理。", canonical: `${BASE}/zh/`, lang: "zh" }),
    "sitemap.xml": `<urlset><url><loc>${BASE}/</loc></url><url><loc>${BASE}/about/</loc></url><url><loc>${BASE}/zh/</loc></url></urlset>` };
  const c = codes(checkSite(site(files), { base: BASE }));
  assert.ok(c.includes("hreflang-not-reciprocal"));
  assert.ok(c.includes("hreflang-no-x-default"));
});

test("near-duplicate of a sibling site is an error", () => {
  const a = site(GOOD);
  const b = site(GOOD);
  const r = checkSite(a, { base: BASE, compare: [b] });
  assert.ok(codes(r).includes("too-similar"));
  assert.ok(similarity("one two three four five six", "seven eight nine ten eleven twelve") < 0.1);
});

test("live check: status codes, site files, sitemap pages and noindex (mocked fetch)", async () => {
  const { checkLive } = await import("../skills/money-product/scripts/prepublish_check.mjs");
  const pages = {
    "https://x.app/": [200, "<html></html>"],
    "https://x.app/robots.txt": [200, "Sitemap: https://x.app/sitemap.xml"],
    "https://x.app/sitemap.xml": [200, "<urlset><url><loc>https://x.app/</loc></url><url><loc>https://x.app/a</loc></url></urlset>"],
    "https://x.app/a": [200, '<meta name="robots" content="noindex">'],
  };
  const fake = async (u) => {
    const [status, body] = pages[u] || [404, ""];
    return { status, url: u, text: async () => body };
  };
  const r = await checkLive("https://x.app/", fake);
  const c = r.issues.filter((i) => i.severity === "error").map((i) => i.code).sort();
  assert.deepEqual(c, ["llms.txt-unreachable", "noindex"]);
});
