#!/usr/bin/env node
// Pre-publish gate for a static site build (the folder you are about to deploy).
//
// Checks every indexable HTML page for the on-page basics search engines and AI
// answer engines need, plus the site-level files, and compares the text with your
// other sites so you don't ship a near-duplicate. Every issue says which file to
// change and how — so an agent can fix it and re-run without asking.
//
// Exit 0 = no errors (warnings allowed), 1 = errors: do not publish.
//
// Usage:
//   node prepublish_check.mjs <build-dir> --base https://example.app [--compare <other-build-dir> ...]
//   node prepublish_check.mjs --live https://example.app
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ---------- tiny HTML helpers ----------

// Attribute value; the name must start the attribute (so data-href is not href).
const attr = (tag, name) => {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return m ? (m[2] ?? m[3] ?? m[4] ?? "") : null;
};
// Whole tags, tolerating '>' inside quoted attribute values.
const tags = (html, name) => html.match(new RegExp(`<${name}\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, "gi")) || [];
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

function parsePage(html) {
  const head = html.replace(/<svg[\s\S]*?<\/svg>/gi, " "); // <title> inside inline SVG is not the page title
  const title = (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(head) || [])[1];
  const metas = tags(html, "meta");
  const meta = (key, val) => metas.find((t) => (attr(t, key) || "").toLowerCase() === val);
  const links = tags(html, "link");
  const rel = (r) => links.filter((t) => (attr(t, "rel") || "").toLowerCase().split(/\s+/).includes(r));
  const htmlTag = tags(html, "html")[0] || "";
  const robotsMeta = meta("name", "robots");
  return {
    title: title === undefined ? null : decode(title.replace(/\s+/g, " ").trim()),
    description: meta("name", "description") ? decode(attr(meta("name", "description"), "content") || "") : null,
    canonicals: rel("canonical").map((t) => attr(t, "href")),
    lang: attr(htmlTag, "lang"),
    h1: (html.match(/<h1\b/gi) || []).length,
    ogTitle: !!meta("property", "og:title"),
    ogImage: !!meta("property", "og:image"),
    noindex: !!robotsMeta && /noindex/i.test(attr(robotsMeta, "content") || ""),
    refresh: !!meta("http-equiv", "refresh"),
    isHtml: /<html\b|<head\b|<body\b/i.test(html),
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

// One comparable form for a URL on this site: "/about", "/about/", "/about.html",
// "/about/index.html" all become "/about"; the root becomes "/".
export function normUrl(u) {
  let p;
  try {
    p = new URL(u).pathname;
  } catch {
    return null;
  }
  p = p.replace(/\/index\.html$/, "/").replace(/\.html$/, "").replace(/\/+$/, "");
  return p || "/";
}

// Patterns from .vercelignore / .netlifyignore-style files: "dir", "dir/", "a/*-x.webp", "*.map".
// Ignored files are never deployed, so they must not be checked (or linked to).
export function readIgnore(dir) {
  const patterns = [];
  const p = path.join(dir, ".vercelignore");
  if (!fs.existsSync(p)) return { patterns, warning: null };
  const lines = fs.readFileSync(p, "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  // Negation ("!keep.html") changes the meaning of everything above it; rather than
  // guess, check every file and say so.
  if (lines.some((l) => l.startsWith("!"))) return { patterns: [], warning: ".vercelignore uses negation (!) — not interpreted; every file was checked" };
  for (const line of lines) {
    const dirOnly = line.endsWith("/");
    const pat = line.replace(/^\//, "").replace(/\/$/, "");
    const re = pat
      .replace(/[.+^${}()|[\]\\]/g, "\\$&")
      .replace(/\*\*\//g, "\u0001") // "**/" = zero or more directories
      .replace(/\*\*/g, "\u0000")
      .replace(/\*/g, "[^/]*")
      .replace(/\?/g, "[^/]")
      .replace(/\u0001/g, "(?:.*/)?")
      .replace(/\u0000/g, ".*");
    const tail = dirOnly ? "/" : "(?:/|$)"; // "drafts/" matches the folder's contents, not a file named drafts
    patterns.push(new RegExp(pat.includes("/") ? `^${re}${tail}` : `(?:^|/)${re}${tail}`));
  }
  return { patterns, warning: null };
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

// Files that are HTML but never meant to be indexed.
const NON_PAGE = /^(?:404|500)(?:\/index)?\.html$|(?:^|\/)_?not-found[^/]*\.html$|^google[0-9a-f]+\.html$|^yandex_[0-9a-f]+\.html$|^BingSiteAuth/i;

function siteText(dir) {
  return listFiles(dir).filter((f) => f.endsWith(".html")).map((f) => parsePage(fs.readFileSync(path.join(dir, f), "utf8")).text).join(" ");
}

// Collect <loc> URLs from a sitemap file, following a sitemap index into local child files.
function sitemapLocs(dir, file, baseUrl, seen = new Set()) {
  if (seen.has(file) || !fs.existsSync(path.join(dir, file))) return [];
  seen.add(file);
  const xml = fs.readFileSync(path.join(dir, file), "utf8");
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  if (!/<sitemapindex\b/i.test(xml)) return locs;
  return locs.flatMap((l) => {
    try {
      const u = new URL(l);
      return u.host === baseUrl.host ? sitemapLocs(dir, u.pathname.replace(/^\//, ""), baseUrl, seen) : [];
    } catch {
      return [];
    }
  });
}

// True if robots.txt blocks everything for the * group.
function robotsBlocksAll(robots) {
  let agents = [], inRules = false, blocked = false;
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase(), val = m[2].trim();
    if (key === "user-agent") {
      if (inRules) agents = [];
      agents.push(val);
      inRules = false;
    } else if (key === "sitemap") {
      continue;
    } else {
      inRules = true;
      if (key === "disallow" && (val === "/" || val === "/*") && agents.includes("*")) blocked = true;
    }
  }
  return blocked;
}

// Crawlers that feed AI *search answers* (blocking them hides the site from those answers).
// Training-only crawlers (GPTBot, ClaudeBot, Google-Extended) are the owner's choice and not reported.
// Names per OpenAI's and Anthropic's crawler docs (checked 2026-12-07).
export const AI_SEARCH_BOTS = ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot"];

// Parse robots.txt into groups: [{ agents: [...lowercase], disallowAll: bool }].
function robotsGroups(robots) {
  const groups = [];
  let cur = null, inRules = false;
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase(), val = m[2].trim();
    if (key === "user-agent") {
      if (!cur || inRules) { cur = { agents: [], disallowAll: false, allowAll: false }; groups.push(cur); inRules = false; }
      cur.agents.push(val.toLowerCase());
    } else if (key === "sitemap") {
      continue; // group-less directive: does not end or belong to a user-agent group
    } else if (cur) {
      inRules = true;
      if (key === "disallow" && (val === "/" || val === "/*")) cur.disallowAll = true;
      if (key === "allow" && (val === "/" || val === "/*")) cur.allowAll = true;
    }
  }
  return groups;
}

/** Warnings for AI search crawlers that robots.txt fully blocks (their own group, else the * group). */
export function aiCrawlerIssues(robots, file = "robots.txt") {
  const groups = robotsGroups(robots);
  const out = [];
  for (const bot of AI_SEARCH_BOTS) {
    const own = groups.filter((g) => g.agents.includes(bot.toLowerCase()));
    const applies = own.length ? own : groups.filter((g) => g.agents.includes("*"));
    if (applies.some((g) => g.disallowAll && !g.allowAll)) {
      out.push({ severity: "warn", code: "ai-search-blocked", file, msg: `${bot} is blocked — the site won't appear in that assistant's search answers`, fix: `allow ${bot} unless hiding from AI answers is intended (training crawlers can stay blocked)` });
    }
  }
  return out;
}

// ---------- the offline check ----------

export function checkSite(dir, { base, compare = [] }) {
  const issues = [];
  const add = (severity, code, file, msg, fix) => issues.push({ severity, code, file, msg, fix });
  const baseUrl = new URL(base);
  const ignore = readIgnore(dir);
  const files = listFiles(dir).filter((f) => !ignore.patterns.some((re) => re.test(f)));
  const htmlFiles = files.filter((f) => f.endsWith(".html"));
  const parsedAll = Object.fromEntries(htmlFiles.map((f) => [f, parsePage(fs.readFileSync(path.join(dir, f), "utf8"))]));
  const urlOf = (f) => new URL(urlPathOf(f), baseUrl).href;
  if (ignore.warning) add("warn", "ignore-negation", ".vercelignore", ignore.warning, "check the deployed output instead (e.g. vercel build output) if this matters");

  // Indexable pages: real HTML, not error/verification/redirect stubs, not noindex.
  const pages = htmlFiles.filter((f) => {
    const p = parsedAll[f];
    if (NON_PAGE.test(f) || !p.isHtml || p.refresh) return false;
    if (p.noindex) {
      add("warn", "noindex-page", f, "page is noindex — skipped from checks", "remove noindex if this page should be found");
      return false;
    }
    return true;
  });
  const parsed = Object.fromEntries(pages.map((f) => [f, parsedAll[f]]));
  const byNorm = new Map(pages.map((f) => [normUrl(urlOf(f)), f]));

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
    if (!p.canonicals.length) add("error", "canonical-missing", f, "no canonical", `add <link rel="canonical" href="${urlOf(f)}">`);
    else {
      if (p.canonicals.length > 1) add("error", "canonical-multiple", f, `${p.canonicals.length} canonical tags`, "keep exactly one canonical");
      let ok = false;
      try {
        const c = new URL(p.canonicals[0]);
        ok = c.host === baseUrl.host && c.protocol === baseUrl.protocol;
      } catch {}
      if (!ok) add("error", "canonical-invalid", f, `canonical "${p.canonicals[0]}" is not an absolute URL on ${baseUrl.origin}`, `use ${urlOf(f)}`);
    }
    if (!p.lang) add("warn", "lang-missing", f, "<html> has no lang", 'add lang="en" (or the page language)');
    if (!p.ogTitle || !p.ogImage) add("warn", "og-missing", f, "og:title / og:image missing", "add Open Graph tags so shared links render");
    if (!p.jsonld.length) add("warn", "jsonld-missing", f, "no JSON-LD", "add schema.org JSON-LD (WebApplication / SoftwareApplication / FAQPage as fits)");
    for (const j of p.jsonld) {
      let data;
      try {
        data = JSON.parse(j);
      } catch (e) {
        add("error", "jsonld-invalid", f, `JSON-LD does not parse: ${e.message}`, 'fix the JSON inside <script type="application/ld+json">');
        continue;
      }
      if (!data || typeof data !== "object" || !Object.keys(data).length) add("warn", "jsonld-empty", f, "JSON-LD is empty", "describe the page (@type, name) or remove the block");
      if (/"(?:aggregateRating|review|Review|AggregateRating)"/.test(j)) {
        add("warn", "jsonld-review-claims", f, "JSON-LD contains ratings/reviews", "keep only if real, verifiable reviews exist (sell-real); otherwise remove");
      }
    }
    if (p.imgsNoAlt) add("error", "img-alt", f, `${p.imgsNoAlt} <img> without alt`, 'add alt text (alt="" only for purely decorative images)');
    for (const href of p.hrefs) {
      if (/^(mailto:|tel:|#|javascript:|data:)/i.test(href)) continue;
      let u;
      try {
        u = new URL(href, urlOf(f));
      } catch {
        add("error", "broken-link", f, `malformed href "${href}"`, "fix the URL");
        continue;
      }
      if (u.host !== baseUrl.host) continue;
      let rel;
      try {
        rel = decodeURIComponent(u.pathname).replace(/^\//, "");
      } catch {
        add("error", "broken-link", f, `href "${href}" has invalid percent-encoding`, "encode the path correctly");
        continue;
      }
      const candidates = [rel, `${rel}index.html`, rel.replace(/\/?$/, "/index.html"), `${rel}.html`];
      if (rel && !candidates.some((c) => files.includes(c))) add("error", "broken-link", f, `link to ${u.pathname} has no file in the build`, "fix the href or add the page");
    }
    // hreflang: every alternate must exist, link back, and include x-default.
    if (p.alternates.length) {
      if (!p.alternates.some((a) => a.lang.toLowerCase() === "x-default")) add("error", "hreflang-no-x-default", f, "hreflang set without x-default", 'add <link rel="alternate" hreflang="x-default" href="…">');
      for (const a of p.alternates) {
        let abs;
        try {
          abs = new URL(a.href, urlOf(f)).href;
        } catch {
          add("error", "hreflang-invalid", f, `hreflang href "${a.href}" is malformed`, "use an absolute URL");
          continue;
        }
        const target = byNorm.get(normUrl(abs));
        if (!target) {
          add("warn", "hreflang-target-missing", f, `${a.lang} → ${abs} is not a page in this build`, "point hreflang at a built page");
          continue;
        }
        if (!parsed[target].alternates.some((b) => normUrl(new URL(b.href, urlOf(target)).href) === normUrl(urlOf(f)))) {
          add("error", "hreflang-not-reciprocal", target, `${target} does not link back to ${urlOf(f)}`, "every language version must list all versions, including itself");
        }
      }
    }
  }

  // Site-level files.
  const robotsTxt = files.includes("robots.txt") ? fs.readFileSync(path.join(dir, "robots.txt"), "utf8") : null;
  const declared = robotsTxt ? [...robotsTxt.matchAll(/^\s*sitemap\s*:\s*(\S+)/gim)].map((m) => m[1]) : [];
  const sitemapFile = [...declared.map((u) => { try { return new URL(u).pathname.replace(/^\//, ""); } catch { return null; } }), "sitemap.xml", "sitemap-index.xml", "sitemap_index.xml"]
    .find((f) => f && files.includes(f));
  if (!sitemapFile) add("error", "sitemap-missing", "sitemap.xml", "no sitemap", "generate sitemap.xml listing every page URL");
  else {
    const locs = sitemapLocs(dir, sitemapFile, baseUrl);
    const locNorms = new Set(locs.map(normUrl));
    for (const f of pages) if (!locNorms.has(normUrl(urlOf(f)))) add("error", "sitemap-missing-page", sitemapFile, `${urlOf(f)} not in sitemap`, "add it to the sitemap");
    for (const l of locs) if (!l.startsWith(baseUrl.origin)) add("error", "sitemap-foreign-url", sitemapFile, `${l} is not on ${baseUrl.origin}`, "the sitemap may only list this site's URLs");
  }
  if (robotsTxt === null) add("error", "robots-missing", "robots.txt", "no robots.txt", `add robots.txt with "Sitemap: ${baseUrl.origin}/sitemap.xml"`);
  else {
    if (robotsBlocksAll(robotsTxt)) add("error", "robots-blocks-all", "robots.txt", "Disallow: / for User-agent: * blocks the whole site", "remove it (a leftover from staging?)");
    if (!declared.length) add("error", "robots-no-sitemap", "robots.txt", "no Sitemap: line", `add "Sitemap: ${baseUrl.origin}/sitemap.xml"`);
    if (!robotsBlocksAll(robotsTxt)) issues.push(...aiCrawlerIssues(robotsTxt)); // a full block is already an error
  }
  if (!files.includes("llms.txt")) add("warn", "llms-missing", "llms.txt", "no llms.txt", "add llms.txt: one line on what the site does + links to key pages (read by some AI answer engines)");

  // Similarity with your other sites (avoid shipping a near-duplicate).
  const mine = siteText(dir);
  for (const other of compare) {
    if (!other || !fs.existsSync(other)) {
      add("error", "compare-missing", "(site)", `--compare "${other}" does not exist`, "pass the build folder of each of your other sites");
      continue;
    }
    const s = similarity(mine, siteText(other));
    if (s >= 0.8) add("error", "too-similar", "(site)", `${Math.round(s * 100)}% text overlap with ${other}`, "rewrite with this site's own task, examples and FAQ — near-duplicates get filtered");
    else if (s >= 0.5) add("warn", "similar", "(site)", `${Math.round(s * 100)}% text overlap with ${other}`, "differentiate copy and examples");
  }

  const errors = issues.filter((i) => i.severity === "error").length;
  return { ok: errors === 0, pages: pages.length, errors, warnings: issues.length - errors, issues };
}

// ---------- live check (after deploy) ----------

export const LIVE_PAGE_CAP = 50;

// "www.example.com" and "example.com." are the same site as "example.com".
const bareHost = (h) => h.toLowerCase().replace(/\.$/, "").replace(/^www\./, "");
const sameSite = (a, b) => bareHost(a) === bareHost(b);
// Never fetch internal addresses a page happens to link to (loopback, link-local, private ranges).
function isPrivateHost(h) {
  const x = h.toLowerCase().replace(/^\[|\]$/g, "");
  return x === "localhost" || x.endsWith(".local") || x.endsWith(".internal") || x === "::1" ||
    /^127\./.test(x) || /^10\./.test(x) || /^192\.168\./.test(x) || /^169\.254\./.test(x) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(x) || /^0\./.test(x) || /^f[cd][0-9a-f]{2}:/.test(x) || /^fe80:/.test(x);
}

export async function checkLive(origin, fetchImpl = fetch, { timeoutMs = 15000 } = {}) {
  const issues = [];
  const add = (severity, code, file, msg, fix) => issues.push({ severity, code, file, msg, fix });
  const header = (r, name) => (r.headers && typeof r.headers.get === "function" ? r.headers.get(name) : null) || "";
  const get = async (u, method = "GET") => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetchImpl(u, { method, redirect: "follow", signal: ctrl.signal });
      if (method === "HEAD") return { status: r.status, url: r.url || u, type: header(r, "content-type"), xrobots: "", body: "" };
      return { status: r.status, url: r.url || u, type: header(r, "content-type"), xrobots: header(r, "x-robots-tag"), body: await r.text() };
    } catch (e) {
      return { status: 0, error: ctrl.signal.aborted ? `timed out after ${timeoutMs}ms` : e.message, body: "" };
    } finally {
      clearTimeout(timer);
    }
  };
  const looksHtml = (r) => /text\/html/i.test(r.type) || /^\s*<(?:!doctype|html)/i.test(r.body);
  const base = new URL(origin);
  if (base.protocol !== "https:") add("error", "not-https", origin, "site is not served over https", "enable HTTPS on the host");

  const home = await get(base.href);
  if (home.status !== 200) add("error", "home-status", base.href, `home returned ${home.status || home.error}`, "check DNS / deployment — not live yet");
  else if (home.url && new URL(home.url).host !== base.host) add("warn", "home-redirect", base.href, `redirects to ${home.url}`, "check against the canonical host you intend");

  const robots = await get(new URL("robots.txt", base).href);
  let sitemapUrl = new URL("sitemap.xml", base).href;
  if (robots.status !== 200 || looksHtml(robots)) add("error", "robots.txt-unreachable", "robots.txt", `robots.txt returned ${robots.status || robots.error}${looksHtml(robots) ? " (HTML — SPA fallback?)" : ""}`, "deploy a plain-text robots.txt");
  else {
    if (robotsBlocksAll(robots.body)) add("error", "robots-blocks-all", "robots.txt", "Disallow: / for User-agent: *", "remove it before launch");
    else issues.push(...aiCrawlerIssues(robots.body));
    const decl = /^\s*sitemap\s*:\s*(\S+)/im.exec(robots.body);
    if (decl) sitemapUrl = decl[1];
    else add("error", "robots-no-sitemap", "robots.txt", "no Sitemap: line", "add one");
  }
  const llms = await get(new URL("llms.txt", base).href);
  if (llms.status !== 200 || looksHtml(llms)) add("warn", "llms.txt-unreachable", "llms.txt", `llms.txt returned ${llms.status || llms.error}${looksHtml(llms) ? " (HTML)" : ""}`, "deploy llms.txt");

  // Sitemap (following one level of index).
  const fetchLocs = async (u, depth = 0) => {
    const r = await get(u);
    if (r.status !== 200 || looksHtml(r) || !/<(?:urlset|sitemapindex)\b/i.test(r.body)) {
      add("error", "sitemap.xml-not-xml", u, `sitemap returned ${r.status || r.error}${looksHtml(r) ? " (HTML — SPA fallback?)" : ""}`, "deploy a real XML sitemap");
      return [];
    }
    const locs = [...r.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
    if (/<sitemapindex\b/i.test(r.body) && depth < 1) return (await Promise.all(locs.map((l) => fetchLocs(l, depth + 1)))).flat();
    return locs;
  };
  const locs = await fetchLocs(sitemapUrl);
  if (!locs.length && !issues.some((i) => i.code === "sitemap.xml-not-xml")) add("error", "sitemap-empty", sitemapUrl, "sitemap lists no pages", "list every indexable page");
  if (locs.length > LIVE_PAGE_CAP) add("warn", "pages-capped", sitemapUrl, `checked ${LIVE_PAGE_CAP} of ${locs.length} pages`, "run again on the rest or sample other sections");
  const outbound = new Map(); // external URL -> first page linking to it
  for (const l of locs.slice(0, LIVE_PAGE_CAP)) {
    const r = await get(l);
    if (r.status !== 200) add("error", "page-status", l, `returned ${r.status || r.error}`, "fix or remove from sitemap");
    else {
      const p = parsePage(r.body);
      if (p.canonicals[0] && normUrl(p.canonicals[0]) !== normUrl(l)) add("warn", "canonical-mismatch", l, `canonical is ${p.canonicals[0]}`, "canonical should equal the URL listed in the sitemap");
      if (p.noindex || /noindex/i.test(r.xrobots)) add("error", "noindex", l, `noindex (${p.noindex ? "meta" : "X-Robots-Tag header"})`, "remove noindex before launch (previews often send it)");
      for (const href of p.hrefs) {
        let u;
        try {
          u = new URL(href, l);
        } catch {
          continue;
        }
        u.hash = "";
        if (/^https?:$/.test(u.protocol) && !sameSite(u.hostname, base.hostname) && !isPrivateHost(u.hostname) && !outbound.has(u.href)) outbound.set(u.href, l);
      }
    }
  }
  // Outbound links: a dead source link undermines the page that cites it. Warn only — some sites refuse bots.
  if (outbound.size > LIVE_PAGE_CAP) add("warn", "external-links-capped", "(site)", `checked ${LIVE_PAGE_CAP} of ${outbound.size} external links`, "check the rest by hand if they back claims");
  for (const [u, from] of [...outbound].slice(0, LIVE_PAGE_CAP)) {
    let r = await get(u, "HEAD"); // HEAD first: don't download linked PDFs/videos
    if (r.status === 405 || r.status === 501 || r.status === 0) r = await get(u);
    if (r.status >= 400 || r.status === 0) add("warn", "external-link-broken", from, `${u} returned ${r.status || r.error}`, "fix or remove the link (and any claim that relied on it)");
  }
  const errors = issues.filter((i) => i.severity === "error").length;
  return { ok: errors === 0, checkedPages: Math.min(locs.length, LIVE_PAGE_CAP), totalPages: locs.length, errors, warnings: issues.length - errors, issues };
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
  const usage = () => {
    console.error("usage: node prepublish_check.mjs <build-dir> --base https://example.app [--compare <dir> ...]\n       node prepublish_check.mjs --live https://example.app");
    process.exit(2);
  };
  let result;
  if (argv[0] === "--live") {
    if (!argv[1]) usage();
    result = await checkLive(argv[1]);
  } else {
    const dir = argv[0];
    const base = opt("--base");
    if (!dir || !base || !fs.existsSync(dir)) usage();
    const compare = argv.flatMap((a, i) => (a === "--compare" ? [argv[i + 1]] : []));
    result = checkSite(dir, { base, compare });
  }
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  process.exit(result.ok ? 0 : 1);
}
