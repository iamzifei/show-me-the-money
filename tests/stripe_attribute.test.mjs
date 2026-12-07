// Unit tests for skills/money-finance/scripts/stripe_attribute.mjs (pure parts only; no network).
import { test } from "node:test";
import assert from "node:assert/strict";
import { summarize, decompose, movers, parseRange } from "../skills/money-finance/scripts/stripe_attribute.mjs";

const ch = (customer, amount, extra = {}) => ({
  customer, amount, amount_refunded: 0, currency: "usd", status: "succeeded", paid: true, ...extra,
});

test("summarize nets refunds, skips failed charges and groups by currency", () => {
  const s = summarize([
    ch("c1", 10000), ch("c1", 5000, { amount_refunded: 5000 }), ch("c2", 2000),
    ch("c3", 9999, { status: "failed", paid: false }), ch("c4", 1000, { currency: "jpy" }),
  ]);
  assert.equal(s.usd.revenue, 120); // $100 + $0 + $20
  assert.equal(s.usd.customers, 2);
  assert.equal(s.usd.orders, 2); // the fully refunded charge is not an order (review fix, P1)
  assert.equal(s.jpy.revenue, 1000); // zero-decimal currency
});

test("charges without a customer fall back to billing email, then charge id", () => {
  const s = summarize([
    { ...ch(null, 1000), billing_details: { email: "A@x.com" } },
    { ...ch(null, 1000), billing_details: { email: "a@x.com" } },
    { ...ch(null, 1000), id: "ch_1" },
  ]);
  assert.equal(s.usd.customers, 2);
});

test("decompose: contributions add up exactly to the total change", () => {
  const a = { revenue: 40000, customers: 400, orders: 400 };
  const b = { revenue: 32800, customers: 410, orders: 328 };
  const d = decompose(a, b);
  const sum = d.customers + d.volume + d.price;
  assert.ok(Math.abs(sum - (b.revenue - a.revenue)) < 1e-6);
  assert.ok(d.volume < d.customers && d.volume < 0); // volume per customer is the driver
  assert.ok(d.customers > 0);
  assert.ok(Math.abs(d.price) < 1e-6); // avg price unchanged at $100
});

test("decompose returns null contributions when a period has no revenue", () => {
  assert.equal(decompose({ revenue: 0, customers: 0, orders: 0 }, { revenue: 10, customers: 1, orders: 1 }).customers, null);
});

test("movers lists lost, shrunk and new customers ranked by revenue change", () => {
  const m = movers({ c1: 100, c2: 50, c3: 10 }, { c2: 20, c3: 10, c4: 40 });
  assert.deepEqual(m.map((x) => [x.customer, x.kind, x.delta]), [
    ["c1", "lost", -100], ["c4", "new", 40], ["c2", "down", -30],
  ]);
});

test("parseRange turns YYYY-MM-DD..YYYY-MM-DD into inclusive unix bounds", () => {
  const r = parseRange("2026-11-01..2026-11-30");
  assert.equal(r.lte - r.gte, 30 * 86400 - 1);
  assert.throws(() => parseRange("nope"));
});

// ---- regressions from the P1 independent review ----
test("uncaptured authorizations don't count; partial captures use amount_captured", () => {
  const s = summarize([
    ch("c1", 10000, { captured: false, amount_captured: 0 }),
    ch("c2", 10000, { captured: true, amount_captured: 6000 }),
  ]);
  assert.equal(s.usd.revenue, 60);
  assert.equal(s.usd.orders, 1);
});

test("fully refunded charges add no order and no customer", () => {
  const s = summarize([ch("c1", 5000, { amount_refunded: 5000 }), ch("c2", 2000)]);
  assert.equal(s.usd.orders, 1);
  assert.equal(s.usd.customers, 1);
});

test("billing emails never appear in output keys (hashed)", () => {
  const s = summarize([{ ...ch(null, 1000), billing_details: { email: "real@person.com" } }]);
  const key = Object.keys(s.usd.byCustomer)[0];
  assert.ok(!key.includes("real@person.com"));
  assert.match(key, /^email#[0-9a-f]{10}$/);
});
