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
  const r = checkSite(site(bad), { base: BASE });
  const c = codes(r);
  for (const k of ["broken-link", "img-alt", "jsonld-invalid"]) assert.ok(c.includes(k), k);
  // llms.txt is an unofficial convention: a warning, not a blocker (P2 review)
  assert.ok(r.issues.some((i) => i.code === "llms-missing" && i.severity === "warn"));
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
  assert.deepEqual(c, ["noindex"]); // llms.txt missing is a warning since the P2 review
  assert.ok(r.issues.some((i) => i.code === "llms.txt-unreachable" && i.severity === "warn"));
});

// ---- regressions from the P2 independent review ----
test("sitemap URL forms: /about vs about.html, root without slash, index files", () => {
  const files = { ...GOOD };
  delete files["about/index.html"];
  files["about.html"] = page({ title: "About JSON to CSV — Who Builds It and Why", desc: "Why we built a private, in-browser JSON to CSV converter and how it handles your data without uploading it anywhere.", canonical: `${BASE}/about`, h1: "<h1>About</h1>" });
  files["index.html"] = page({ extra: '<a href="/about">About</a>' });
  files["sitemap.xml"] = `<urlset><url><loc>${BASE}</loc></url><url><loc>${BASE}/about</loc></url></urlset>`;
  assert.deepEqual(codes(checkSite(site(files), { base: BASE })), []);
});

test("sitemap index is followed into child sitemaps", () => {
  const files = { ...GOOD, "sitemap-index.xml": `<sitemapindex><sitemap><loc>${BASE}/sitemap-0.xml</loc></sitemap></sitemapindex>`,
    "sitemap-0.xml": GOOD["sitemap.xml"], "robots.txt": `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap-index.xml\n` };
  delete files["sitemap.xml"];
  assert.deepEqual(codes(checkSite(site(files), { base: BASE })), []);
});

test("404/redirect/verification/noindex pages are not treated as indexable pages", () => {
  const files = { ...GOOD, "404/index.html": "<html><body>Not found</body></html>",
    "google1234abcd.html": "google-site-verification: google1234abcd.html",
    "old/index.html": '<html><head><meta http-equiv="refresh" content="0;url=/"></head></html>',
    "draft/index.html": page({ title: "Draft page title for testing only", canonical: `${BASE}/draft/` }).replace("<head>", '<head><meta name="robots" content="noindex">') };
  const r = checkSite(site(files), { base: BASE });
  assert.deepEqual(codes(r), []);
  assert.ok(r.issues.some((i) => i.code === "noindex-page"));
});

test("malformed hrefs don't crash; data-href is not href; '>' inside attributes is fine", () => {
  const files = { ...GOOD, "index.html": page({ desc: "Use A > B ordering to convert JSON to CSV quickly in your browser without uploads or signups at all.", extra: '<a href="/100%/">x</a><a data-href="/zzz" href="/about/">a</a><a href="http://">y</a>' }) };
  const r = checkSite(site(files), { base: BASE });
  assert.ok(!r.issues.some((i) => i.code === "description-length"));
  assert.ok(!r.issues.some((i) => i.msg.includes("/zzz")));
  assert.ok(r.issues.some((i) => i.code === "broken-link"));
});

test("robots: Disallow / only counts in the * group; multiple canonicals are an error", () => {
  const files = { ...GOOD, "robots.txt": `User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`,
    "index.html": page({ extra: '<a href="/about/">About</a>' }).replace("</head>", `<link rel="canonical" href="${BASE}/x"></head>`) };
  const c = codes(checkSite(site(files), { base: BASE }));
  assert.ok(!c.includes("robots-blocks-all"));
  assert.ok(c.includes("canonical-multiple"));
});

test("missing compare dir is reported, not thrown; review markup is flagged for verification", () => {
  const files = { ...GOOD, "index.html": page({ extra: '<a href="/about/">About</a>' }).replace('"name":"JSON to CSV"}', '"name":"JSON to CSV","aggregateRating":{"@type":"AggregateRating","ratingValue":"4.9"}}') };
  const r = checkSite(site(files), { base: BASE, compare: ["/no/such/dir"] });
  assert.ok(r.issues.some((i) => i.code === "compare-missing"));
  assert.ok(r.issues.some((i) => i.code === "jsonld-review-claims"));
});

test("live: timeouts, SPA fallback (HTML for robots/sitemap), index sitemaps, X-Robots-Tag, cap warning", async () => {
  const { checkLive } = await import("../skills/money-product/scripts/prepublish_check.mjs");
  const html = (b) => ({ status: 200, headers: { "content-type": "text/html" }, body: b });
  const spa = async (u) => { const r = html("<html>app</html>"); return { status: r.status, url: u, headers: new Map(Object.entries(r.headers)), text: async () => r.body }; };
  const r1 = await checkLive("https://x.app/", spa);
  assert.ok(r1.issues.some((i) => i.code === "sitemap.xml-not-xml" || i.code === "sitemap-empty"));
  const many = Array.from({ length: 60 }, (_, i) => `<url><loc>https://x.app/p${i}</loc></url>`).join("");
  const site2 = {
    "https://x.app/": [200, "text/html", "<html></html>"],
    "https://x.app/robots.txt": [200, "text/plain", "User-agent: *\nAllow: /\nSitemap: https://x.app/sitemap.xml"],
    "https://x.app/llms.txt": [200, "text/plain", "# x"],
    "https://x.app/sitemap.xml": [200, "application/xml", "<sitemapindex><sitemap><loc>https://x.app/s0.xml</loc></sitemap></sitemapindex>"],
    "https://x.app/s0.xml": [200, "application/xml", `<urlset>${many}</urlset>`],
  };
  const fake = async (u, opts) => {
    if (u === "https://x.app/p1") return new Promise((_, rej) => opts.signal.addEventListener("abort", () => rej(new Error("timeout"))));
    const [status, ct, body] = site2[u] || [200, "text/html", "<html></html>"];
    const headers = new Map([["content-type", ct]]);
    if (u === "https://x.app/p2") headers.set("x-robots-tag", "noindex");
    return { status, url: u, headers, text: async () => body };
  };
  const r2 = await checkLive("https://x.app/", fake, { timeoutMs: 50 });
  const c = r2.issues.map((i) => i.code);
  assert.ok(c.includes("noindex"), "x-robots-tag");
  assert.ok(c.includes("page-status"), "timeout counted");
  assert.ok(c.includes("pages-capped"));
});

test(".vercelignore'd files are not checked (they are never deployed)", () => {
  const files = { ...GOOD, "src/index.html": "<html><body>template</body></html>", "media/x-night.webp": "x", ".vercelignore": "src\nmedia/*-night.webp\n" };
  const r = checkSite(site(files), { base: BASE });
  assert.deepEqual(codes(r), []);
  assert.equal(r.pages, 2);
});

// ---- AI crawler rules (OpenSEO borrowing, crawler names per OpenAI/Anthropic docs, 2026-12-07) ----
test("blocking an AI *search* crawler is a warning; blocking a training crawler is not reported", async () => {
  const { aiCrawlerIssues } = await import("../skills/money-product/scripts/prepublish_check.mjs");
  const codesOf = (robots) => aiCrawlerIssues(robots).map((i) => `${i.code}:${i.msg.split(" ")[0]}`);
  assert.deepEqual(codesOf("User-agent: GPTBot\nDisallow: /\nUser-agent: ClaudeBot\nDisallow: /\nUser-agent: *\nAllow: /\n"), []);
  assert.deepEqual(codesOf("User-agent: OAI-SearchBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n"), ["ai-search-blocked:OAI-SearchBot"]);
  // a * block applies to search crawlers without their own group
  const all = codesOf("User-agent: *\nDisallow: /\n");
  assert.ok(all.includes("ai-search-blocked:Claude-SearchBot") && all.includes("ai-search-blocked:PerplexityBot"));
  // a specific Allow group overrides the * block for that crawler
  assert.ok(!codesOf("User-agent: *\nDisallow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n").includes("ai-search-blocked:OAI-SearchBot"));
});

test("offline gate surfaces AI search crawler blocks as warnings", () => {
  const files = { ...GOOD, "robots.txt": `User-agent: PerplexityBot\nDisallow: /\n\nUser-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n` };
  const r = checkSite(site(files), { base: BASE });
  assert.equal(r.ok, true);
  assert.ok(r.issues.some((i) => i.code === "ai-search-blocked" && i.severity === "warn"));
});

test("live: broken outbound links are warned (the real-launch lesson)", async () => {
  const { checkLive } = await import("../skills/money-product/scripts/prepublish_check.mjs");
  const pages = {
    "https://x.app/": [200, "text/html", "<html></html>"],
    "https://x.app/robots.txt": [200, "text/plain", "User-agent: *\nAllow: /\nSitemap: https://x.app/sitemap.xml"],
    "https://x.app/llms.txt": [200, "text/plain", "# x"],
    "https://x.app/sitemap.xml": [200, "application/xml", "<urlset><url><loc>https://x.app/a</loc></url></urlset>"],
    "https://x.app/a": [200, "text/html", '<a href="https://good.example/">ok</a><a href="https://dead.example/x">dead</a><a href="/local">l</a>'],
    "https://good.example/": [200, "text/html", "ok"],
    "https://dead.example/x": [404, "text/html", ""],
  };
  const fake = async (u) => { const [s, ct, b] = pages[u] || [200, "text/html", "<html></html>"]; return { status: s, url: u, headers: new Map([["content-type", ct]]), text: async () => b }; };
  const r = await checkLive("https://x.app/", fake);
  const ext = r.issues.filter((i) => i.code === "external-link-broken");
  assert.equal(ext.length, 1);
  assert.equal(ext[0].severity, "warn");
  assert.ok(ext[0].msg.includes("dead.example"));
});

// ---- regressions from the v3-seo independent review ----
test("robots: Disallow: /* counts as a full block; Sitemap lines don't split groups; no AI noise when * blocks all", async () => {
  const { aiCrawlerIssues } = await import("../skills/money-product/scripts/prepublish_check.mjs");
  assert.equal(aiCrawlerIssues("User-agent: OAI-SearchBot\nDisallow: /*\n").length, 1);
  assert.equal(aiCrawlerIssues("User-agent: OAI-SearchBot\nSitemap: https://x/s.xml\nUser-agent: PerplexityBot\nDisallow: /\n").length, 2);
  const files = { ...GOOD, "robots.txt": `User-agent: *\nDisallow: /\nSitemap: ${BASE}/sitemap.xml\n` };
  const r = checkSite(site(files), { base: BASE });
  assert.ok(r.issues.some((i) => i.code === "robots-blocks-all"));
  assert.ok(!r.issues.some((i) => i.code === "ai-search-blocked"));
});

test("ignore files: negation disables ignoring (with a warning); ** matches zero segments; dir/ only matches dirs", async () => {
  const { readIgnore } = await import("../skills/money-product/scripts/prepublish_check.mjs");
  const mk = (txt) => { const d = site({ ".vercelignore": txt }); return readIgnore(d); };
  const neg = mk("*\n!index.html\n");
  assert.equal(neg.patterns.length, 0);
  assert.ok(neg.warning);
  const globs = mk("docs/**/x.html\ndrafts/\n").patterns;
  assert.ok(globs.some((re) => re.test("docs/x.html")));
  assert.ok(globs.some((re) => re.test("drafts/a.html")));
  assert.ok(!globs.some((re) => re.test("drafts")));
});

test("live outbound: fragments deduped, www/trailing-dot is own host, private hosts skipped, cap warned", async () => {
  const { checkLive } = await import("../skills/money-product/scripts/prepublish_check.mjs");
  const links = ['https://ext.com/a#x', 'https://ext.com/a#y', 'https://ext.com/a', 'https://www.x.app/p', 'http://169.254.169.254/', 'http://localhost/x']
    .concat(Array.from({ length: 55 }, (_, i) => `https://e${i}.com/`)).map((h) => `<a href="${h}">l</a>`).join("");
  const pages = {
    "https://x.app/": [200, "text/html", "<html></html>"],
    "https://x.app/robots.txt": [200, "text/plain", "User-agent: *\nAllow: /\nSitemap: https://x.app/sitemap.xml"],
    "https://x.app/llms.txt": [200, "text/plain", "# x"],
    "https://x.app/sitemap.xml": [200, "application/xml", "<urlset><url><loc>https://x.app/a</loc></url></urlset>"],
    "https://x.app/a": [200, "text/html", links],
  };
  const calls = [];
  const fake = async (u, o) => { calls.push([u, o && o.method]); const [s, ct, b] = pages[u] || [200, "text/html", ""]; return { status: s, url: u, headers: new Map([["content-type", ct]]), text: async () => b }; };
  const r = await checkLive("https://x.app/", fake);
  assert.equal(calls.filter(([u]) => u.startsWith("https://ext.com/a")).length, 1);
  assert.ok(!calls.some(([u]) => u.includes("www.x.app") || u.includes("169.254") || u.includes("localhost")));
  assert.ok(calls.filter(([u]) => /^https:\/\/e\d+\.com/.test(u)).every(([, m]) => m === "HEAD"));
  assert.ok(r.issues.some((i) => i.code === "external-links-capped"));
});
