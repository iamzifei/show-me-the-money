#!/usr/bin/env node
// Pre-publish gate for a static site build (the folder you are about to deploy).
//
// Checks every HTML page for the on-page basics search engines and AI answer
// engines need, plus the site-level files, and compares the text with your
// other sites so you don't ship a near-duplicate. Every issue says which file
// to change and how — so an agent can fix it and re-run without asking.
//
// Exit 0 = no errors (warnings allowed), 1 = errors: do not publish.
//
// Usage:
//   node prepublish_check.mjs <build-dir> --base https://example.app [--compare <other-build-dir> ...]
//   node prepublish_check.mjs --live https://example.app        (fetches robots, sitemap, llms.txt and sitemap pages)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ---------- tiny HTML helpers (regex is enough for the <head> tags we check) ----------

const attr = (tag, name) => {
  const m = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return m ? (m[2] ?? m[3] ?? m[4] ?? "") : null;
};
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) || [];
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

function parsePage(html) {
  const title = (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1];
  const metas = tags(html, "meta");
  const meta = (key, val) => metas.find((t) => (attr(t, key) || "").toLowerCase() === val);
  const links = tags(html, "link");
  const rel = (r) => links.filter((t) => (attr(t, "rel") || "").toLowerCase().split(/\s+/).includes(r));
  const htmlTag = tags(html, "html")[0] || "";
  return {
    title: title === undefined ? null : decode(title.replace(/\s+/g, " ").trim()),
    description: meta("name", "description") ? decode(attr(meta("name", "description"), "content") || "") : null,
    canonical: rel("canonical").map((t) => attr(t, "href"))[0] ?? null,
    lang: attr(htmlTag, "lang"),
    h1: (html.match(/<h1\b/gi) || []).length,
    ogTitle: !!meta("property", "og:title"),
    ogImage: !!meta("property", "og:image"),
    alternates: rel("alternate").filter((t) => attr(t, "hreflang")).map((t) => ({ lang: attr(t, "hreflang"), href: attr(t, "href") })),
    jsonld: [...html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]),
    imgsNoAlt: tags(html, "img").filter((t) => attr(t, "alt") === null).length,
    hrefs: tags(html, "a").map((t) => attr(t, "href")).filter(Boolean),
    text: html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
  };
}

// Jaccard similarity of word 4-gram shingles: ~1 = same text, ~0 = unrelated.
export function similarity(a, b) {
  const sh = (s) => {
    const w = s.toLowerCase().split(/\s+/).filter(Boolean);
    const out = new Set();
    for (let i = 0; i + 4 <= w.length; i++) out.add(w.slice(i, i + 4).join(" "));
    if (!out.size && w.length) out.add(w.join(" "));
    return out;
  };
  const A = sh(a), B = sh(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

function listFiles(dir, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".") || e.name === "node_modules") continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listFiles(p, base));
    else out.push(path.relative(base, p).split(path.sep).join("/"));
  }
  return out;
}

// "about/index.html" → "/about/", "pricing.html" → "/pricing.html", "index.html" → "/"
const urlPathOf = (rel) => "/" + rel.replace(/(^|\/)index\.html$/, "$1");

function siteText(dir) {
  return listFiles(dir).filter((f) => f.endsWith(".html")).map((f) => parsePage(fs.readFileSync(path.join(dir, f), "utf8")).text).join(" ");
}

// ---------- the offline check ----------

export function checkSite(dir, { base, compare = [] }) {
  const issues = [];
  const add = (severity, code, file, msg, fix) => issues.push({ severity, code, file, msg, fix });
  const baseUrl = new URL(base);
  const files = listFiles(dir);
  const pages = files.filter((f) => f.endsWith(".html") && !/^(404|500)\.html$/.test(f));
  const parsed = Object.fromEntries(pages.map((f) => [f, parsePage(fs.readFileSync(path.join(dir, f), "utf8"))]));
  const urlOf = (f) => new URL(urlPathOf(f), baseUrl).href;

  const seenTitle = new Map(), seenDesc = new Map();
  for (const [f, p] of Object.entries(parsed)) {
    if (!p.title) add("error", "title-missing", f, "no <title>", "add a <title> of 30–60 characters naming the task the page does");
    else {
      if (p.title.length < 15 || p.title.length > 65) add("warn", "title-length", f, `title is ${p.title.length} chars`, "aim for 30–60 characters: task + differentiator");
      if (seenTitle.has(p.title)) add("error", "title-duplicate", f, `same title as ${seenTitle.get(p.title)}`, "give each page its own title");
      else seenTitle.set(p.title, f);
    }
    if (!p.description) add("error", "description-missing", f, "no meta description", 'add <meta name="description" content="…"> of 70–160 characters');
    else {
      if (p.description.length < 50 || p.description.length > 170) add("warn", "description-length", f, `description is ${p.description.length} chars`, "aim for 70–160 characters");
      if (seenDesc.has(p.description)) add("error", "description-duplicate", f, `same description as ${seenDesc.get(p.description)}`, "write a page-specific description");
      else seenDesc.set(p.description, f);
    }
    if (p.h1 !== 1) add("error", "h1-count", f, `${p.h1} <h1> elements`, "use exactly one <h1> stating the page's main task");
    if (!p.canonical) add("error", "canonical-missing", f, "no canonical", `add <link rel="canonical" href="${urlOf(f)}">`);
    else {
      let ok = false;
      try {
        const c = new URL(p.canonical);
        ok = c.host === baseUrl.host && c.protocol === baseUrl.protocol;
      } catch {}
      if (!ok) add("error", "canonical-invalid", f, `canonical "${p.canonical}" is not an absolute URL on ${baseUrl.origin}`, `use ${urlOf(f)}`);
    }
    if (!p.lang) add("warn", "lang-missing", f, "<html> has no lang", 'add lang="en" (or the page language)');
    if (!p.ogTitle || !p.ogImage) add("warn", "og-missing", f, "og:title / og:image missing", "add Open Graph tags so shared links render");
    if (!p.jsonld.length) add("warn", "jsonld-missing", f, "no JSON-LD", "add schema.org JSON-LD (WebApplication / SoftwareApplication / FAQPage as fits)");
    for (const j of p.jsonld) {
      try {
        JSON.parse(j);
      } catch (e) {
        add("error", "jsonld-invalid", f, `JSON-LD does not parse: ${e.message}`, "fix the JSON inside <script type=\"application/ld+json\">");
      }
    }
    if (p.imgsNoAlt) add("error", "img-alt", f, `${p.imgsNoAlt} <img> without alt`, 'add alt text (alt="" only for purely decorative images)');
    for (const href of p.hrefs) {
      if (/^(https?:|mailto:|tel:|#|javascript:)/i.test(href) && !href.startsWith(baseUrl.origin)) continue;
      const u = new URL(href, urlOf(f));
      if (u.host !== baseUrl.host) continue;
      const rel = decodeURIComponent(u.pathname).replace(/^\//, "");
      const candidates = [rel, rel + "index.html", rel.replace(/\/?$/, "/index.html"), rel + ".html"].map((c) => c.replace(/^\//, ""));
      if (rel && !candidates.some((c) => files.includes(c))) add("error", "broken-link", f, `link to ${u.pathname} has no file in the build`, "fix the href or add the page");
    }
    // hreflang: every alternate must exist, link back, and include x-default.
    if (p.alternates.length) {
      if (!p.alternates.some((a) => a.lang.toLowerCase() === "x-default")) add("error", "hreflang-no-x-default", f, "hreflang set without x-default", 'add <link rel="alternate" hreflang="x-default" href="…">');
      for (const a of p.alternates) {
        const target = Object.keys(parsed).find((g) => urlOf(g) === a.href);
        if (!target) continue;
        if (!parsed[target].alternates.some((b) => b.href === urlOf(f))) {
          add("error", "hreflang-not-reciprocal", target, `${target} does not link back to ${urlOf(f)}`, "every language version must list all versions, including itself");
        }
      }
    }
  }

  // Site-level files.
  const sitemapFile = files.find((f) => f === "sitemap.xml" || f === "sitemap-index.xml");
  if (!sitemapFile) add("error", "sitemap-missing", "sitemap.xml", "no sitemap.xml", "generate sitemap.xml listing every page URL");
  else {
    const locs = [...fs.readFileSync(path.join(dir, sitemapFile), "utf8").matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
    for (const f of pages) if (!locs.includes(urlOf(f))) add("error", "sitemap-missing-page", sitemapFile, `${urlOf(f)} not in sitemap`, "add it to sitemap.xml");
    for (const l of locs) if (!l.startsWith(baseUrl.origin)) add("error", "sitemap-foreign-url", sitemapFile, `${l} is not on ${baseUrl.origin}`, "sitemap may only list this site's URLs");
  }
  if (!files.includes("robots.txt")) add("error", "robots-missing", "robots.txt", "no robots.txt", `add robots.txt with "Sitemap: ${baseUrl.origin}/sitemap.xml"`);
  else {
    const robots = fs.readFileSync(path.join(dir, "robots.txt"), "utf8");
    if (/^\s*disallow\s*:\s*\/\s*$/im.test(robots)) add("error", "robots-blocks-all", "robots.txt", "Disallow: / blocks the whole site", "remove it (a leftover from staging?)");
    if (!/^\s*sitemap\s*:/im.test(robots)) add("error", "robots-no-sitemap", "robots.txt", "no Sitemap: line", `add "Sitemap: ${baseUrl.origin}/sitemap.xml"`);
  }
  if (!files.includes("llms.txt")) add("error", "llms-missing", "llms.txt", "no llms.txt", "add llms.txt: one line on what the site does + links to key pages (for AI answer engines)");

  // Similarity with your other sites (avoid shipping a near-duplicate).
  const mine = siteText(dir);
  for (const other of compare) {
    const s = similarity(mine, siteText(other));
    if (s >= 0.8) add("error", "too-similar", "(site)", `${Math.round(s * 100)}% text overlap with ${other}`, "rewrite with this site's own task, examples and FAQ — near-duplicates get filtered");
    else if (s >= 0.5) add("warn", "similar", "(site)", `${Math.round(s * 100)}% text overlap with ${other}`, "differentiate copy and examples");
  }

  const errors = issues.filter((i) => i.severity === "error").length;
  return { ok: errors === 0, pages: pages.length, errors, warnings: issues.length - errors, issues };
}

// ---------- live check (after deploy) ----------

export async function checkLive(origin, fetchImpl = fetch) {
  const issues = [];
  const add = (severity, code, file, msg, fix) => issues.push({ severity, code, file, msg, fix });
  const get = async (u) => {
    try {
      const r = await fetchImpl(u, { redirect: "follow" });
      return { status: r.status, url: r.url, body: await r.text() };
    } catch (e) {
      return { status: 0, error: e.message, body: "" };
    }
  };
  const base = new URL(origin);
  if (base.protocol !== "https:") add("error", "not-https", origin, "site is not served over https", "enable HTTPS on the host");
  const home = await get(base.href);
  if (home.status !== 200) add("error", "home-status", base.href, `home returned ${home.status || home.error}`, "check DNS / deployment — not live yet");
  for (const f of ["robots.txt", "sitemap.xml", "llms.txt"]) {
    const r = await get(new URL(f, base).href);
    if (r.status !== 200) add("error", `${f}-unreachable`, f, `${f} returned ${r.status || r.error}`, "make sure it is in the deployed output");
  }
  const sm = await get(new URL("sitemap.xml", base).href);
  const locs = [...sm.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]).slice(0, 50);
  for (const l of locs) {
    const r = await get(l);
    if (r.status !== 200) add("error", "page-status", l, `returned ${r.status || r.error}`, "fix or remove from sitemap");
    else {
      const p = parsePage(r.body);
      if (p.canonical && p.canonical !== l) add("warn", "canonical-mismatch", l, `canonical is ${p.canonical}`, "canonical should equal the URL listed in the sitemap");
      if (/noindex/i.test((r.body.match(/<meta[^>]+robots[^>]*>/i) || [""])[0])) add("error", "noindex", l, "page has noindex", "remove noindex before launch");
    }
  }
  const errors = issues.filter((i) => i.severity === "error").length;
  return { ok: errors === 0, checkedPages: locs.length, errors, warnings: issues.length - errors, issues };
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
  let result;
  if (argv[0] === "--live") result = await checkLive(argv[1]);
  else {
    const dir = argv[0];
    const base = opt("--base");
    if (!dir || !base) {
      console.error("usage: node prepublish_check.mjs <build-dir> --base https://example.app [--compare <dir> ...]\n       node prepublish_check.mjs --live https://example.app");
      process.exit(2);
    }
    const compare = argv.flatMap((a, i) => (a === "--compare" ? [argv[i + 1]] : []));
    result = checkSite(dir, { base, compare });
  }
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  process.exit(result.ok ? 0 : 1);
}
