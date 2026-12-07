#!/usr/bin/env node
// Read-only Stripe revenue attribution: splits the change between two periods into
//   customers × orders per customer × average price
// using log-mean (LMDI) weights, so the three contributions add up exactly to the
// total change. Also lists the customers that moved the most (Stripe id, or a hash —
// never an email).
//
// Safety: reads only (GET). Prints the account id and display name first and refuses
// to read any numbers unless --expect-account matches — keys in a project's .env are
// often left over from another product.
//
// Usage:
//   STRIPE_SECRET_KEY=sk_... node stripe_attribute.mjs \
//     --a 2026-10-01..2026-10-31 --b 2026-11-01..2026-11-30 --expect-account acct_XXXX
// Options: --key-env NAME (read the key from another env var), --top 10
import fs from "node:fs";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

// Currencies whose amounts Stripe sends in whole units (no cents).
const ZERO_DECIMAL = new Set(["bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg", "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf"]);

const toUnits = (amount, currency) => (ZERO_DECIMAL.has(currency) ? amount : amount / 100);

// Identify the payer: Stripe customer id, else a short hash of the billing email (the
// address itself never reaches the output), else the charge id.
function payerKey(c) {
  if (c.customer) return typeof c.customer === "string" ? c.customer : c.customer.id;
  const email = c.billing_details && c.billing_details.email;
  if (email) return `email#${crypto.createHash("sha256").update(email.toLowerCase()).digest("hex").slice(0, 10)}`;
  return `charge:${c.id}`;
}

/**
 * Totals per currency for captured, successful charges, net of refunds.
 * Uncaptured authorizations are skipped; partial captures count amount_captured;
 * fully refunded charges add no order and no customer. (Disputes are not netted:
 * note them in the report when present.)
 */
export function summarize(charges) {
  const out = {};
  for (const c of charges) {
    if (c.status !== "succeeded" || !c.paid || c.captured === false) continue;
    const captured = c.amount_captured ?? c.amount;
    const netMinor = captured - (c.amount_refunded || 0);
    if (netMinor <= 0) continue;
    const cur = c.currency;
    const s = (out[cur] ||= { revenue: 0, customers: 0, orders: 0, byCustomer: {} });
    const net = toUnits(netMinor, cur);
    const key = payerKey(c);
    s.revenue += net;
    s.orders += 1;
    s.byCustomer[key] = (s.byCustomer[key] || 0) + net;
  }
  for (const s of Object.values(out)) s.customers = Object.keys(s.byCustomer).length;
  return out;
}

// Logarithmic mean, the weight that makes the LMDI split exact.
function logMean(x, y) {
  return x === y ? x : (y - x) / (Math.log(y) - Math.log(x));
}

/** Additive split of b.revenue − a.revenue into customers, volume (orders/customer) and price (revenue/order). */
export function decompose(a, b) {
  const total = b.revenue - a.revenue;
  if (!(a.revenue > 0 && b.revenue > 0 && a.customers > 0 && b.customers > 0 && a.orders > 0 && b.orders > 0)) {
    return { total, customers: null, volume: null, price: null, note: "a period has no revenue; split undefined" };
  }
  const w = logMean(a.revenue, b.revenue);
  const qa = a.orders / a.customers, qb = b.orders / b.customers;
  const pa = a.revenue / a.orders, pb = b.revenue / b.orders;
  return {
    total,
    customers: w * Math.log(b.customers / a.customers),
    volume: w * Math.log(qb / qa),
    price: w * Math.log(pb / pa),
  };
}

/** Customers whose revenue changed most: lost, new, down, up — sorted by size of change. */
export function movers(aBy, bBy, top = 10) {
  const keys = new Set([...Object.keys(aBy), ...Object.keys(bBy)]);
  const rows = [];
  for (const k of keys) {
    const x = aBy[k] || 0, y = bBy[k] || 0;
    if (x === y) continue;
    const kind = !x ? "new" : !y ? "lost" : y < x ? "down" : "up";
    rows.push({ customer: k, kind, a: x, b: y, delta: y - x });
  }
  return rows.sort((p, q) => Math.abs(q.delta) - Math.abs(p.delta)).slice(0, top);
}

/** "YYYY-MM-DD..YYYY-MM-DD" → { gte, lte } unix seconds, end day inclusive (UTC). */
export function parseRange(s) {
  const m = /^(\d{4}-\d{2}-\d{2})\.\.(\d{4}-\d{2}-\d{2})$/.exec(s || "");
  if (!m) throw new Error(`bad range "${s}", expected YYYY-MM-DD..YYYY-MM-DD`);
  const gte = Date.parse(`${m[1]}T00:00:00Z`) / 1000;
  const lte = Date.parse(`${m[2]}T00:00:00Z`) / 1000 + 86400 - 1;
  return { gte, lte };
}

async function stripeGet(key, path, params = {}) {
  const url = new URL(`https://api.stripe.com${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: { Authorization: `Bearer ${key}` } });
  const body = await res.json();
  if (!res.ok) throw new Error(`Stripe ${res.status}: ${body.error ? body.error.message : "error"}`);
  return body;
}

async function listCharges(key, range) {
  const out = [];
  let after;
  for (let page = 0; page < 1000; page++) { // hard cap: 100k charges
    const params = { limit: 100, "created[gte]": range.gte, "created[lte]": range.lte };
    if (after) params.starting_after = after;
    const body = await stripeGet(key, "/v1/charges", params);
    out.push(...body.data);
    if (!body.has_more) break;
    after = body.data[body.data.length - 1].id;
  }
  return out;
}

function isMain(metaUrl) {
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const opt = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
  const key = process.env[opt("--key-env", "STRIPE_SECRET_KEY")];
  if (!key) throw new Error("no Stripe key in env (STRIPE_SECRET_KEY or --key-env NAME)");
  const a = parseRange(opt("--a"));
  const b = parseRange(opt("--b"));
  const top = Number.parseInt(opt("--top", "10"), 10) || 10;

  const acct = await stripeGet(key, "/v1/account");
  const name = (acct.settings && acct.settings.dashboard && acct.settings.dashboard.display_name) || acct.business_profile?.name || "";
  console.error(`Stripe account: ${acct.id} (${name})`);
  if (opt("--expect-account") !== acct.id) {
    console.error(`Refusing to read numbers: pass --expect-account ${acct.id} after confirming this is the right account.`);
    process.exit(2);
  }

  const [ca, cb] = await Promise.all([listCharges(key, a), listCharges(key, b)]);
  const sa = summarize(ca), sb = summarize(cb);
  const result = { account: acct.id, display_name: name, periods: { a: opt("--a"), b: opt("--b") }, currencies: {} };
  for (const cur of new Set([...Object.keys(sa), ...Object.keys(sb)])) {
    const pa = sa[cur] || { revenue: 0, customers: 0, orders: 0, byCustomer: {} };
    const pb = sb[cur] || { revenue: 0, customers: 0, orders: 0, byCustomer: {} };
    const strip = ({ byCustomer, ...rest }) => rest;
    result.currencies[cur] = {
      a: strip(pa), b: strip(pb),
      split: decompose(pa, pb),
      movers: movers(pa.byCustomer, pb.byCustomer, top),
    };
  }
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}

if (isMain(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
