// Unit tests for money-content scripts: check_draft.mjs and title_struct.mjs (pure parts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkDraft } from "../skills/money-content/scripts/check_draft.mjs";
import { tagTitle, analyse, replicate, parseCsv } from "../skills/money-content/scripts/title_struct.mjs";

test("draft with placeholders and no To-fill list is a draft, not ready", () => {
  const r = checkDraft("We helped [TODO: number] founders. 【TODO: 客户原话】");
  assert.equal(r.placeholders.length, 2);
  assert.equal(r.toFillList, false);
  assert.equal(r.verdict, "draft");
});

test("clean draft with a sourced superlative only warns, and is ready", () => {
  const r = checkDraft("The best invoicing tool for cafes (source: G2 2026 ranking).\n");
  assert.equal(r.verdict, "ready");
  assert.equal(r.claims.length, 0);
});

test("unsourced superlatives and value claims are flagged", () => {
  const r = checkDraft("The #1 tool, guaranteed results. Time saved: 10 hours. Without this tool you'd fail.");
  assert.ok(r.claims.length >= 3);
  assert.equal(r.verdict, "draft");
});

test("hollow buzzwords are reported as warnings in English and Chinese", () => {
  const r = checkDraft("We leverage synergy to empower teams. 打通链路，形成闭环。");
  assert.ok(r.hollow.includes("leverage") && r.hollow.includes("闭环"));
  assert.equal(r.verdict, "ready"); // warnings alone don't block
});

test("tagTitle matches English and Chinese structures", () => {
  assert.ok(tagTitle("7 mistakes founders make").includes("S1 numbered list"));
  assert.ok(tagTitle("为什么你的产品没人买").includes("S4 question opener"));
  assert.ok(tagTitle("Don't launch on Product Hunt").includes("S5 negative imperative"));
});

test("analyse refuses to conclude on small samples and computes lift", () => {
  const rows = Array.from({ length: 40 }, (_, i) => ({ title: i < 10 ? `Why ${i}` : `plain ${i}`, metric: 40 - i }));
  const r = analyse(rows);
  assert.equal(r.enough, false);
  const q = r.structures["S4 question opener"];
  assert.equal(q.highHits, 10);
  assert.equal(q.lift, Infinity);
});

test("replicate requires same direction in both sources with enough hits", () => {
  const mk = (lift, hits) => ({ structures: { S: { lift, highHits: hits } } });
  assert.equal(replicate(mk(1.6, 20), mk(1.5, 15)).S, "replicated-up");
  assert.equal(replicate(mk(1.6, 20), mk(0.9, 15)).S, "not-replicated");
  assert.equal(replicate(mk(1.6, 5), mk(1.5, 15)).S, "same-direction-low-sample");
});

test("parseCsv handles quoted fields with commas", () => {
  assert.deepEqual(parseCsv('title,saves\n"Hello, world",3\nplain,1\n'), [
    { title: "Hello, world", saves: "3" }, { title: "plain", saves: "1" },
  ]);
});

// ---- regressions from the P1 independent review ----
import { parseMetric } from "../skills/money-content/scripts/title_struct.mjs";

test("replicate never reports a pattern when either source is below MIN_TOTAL", () => {
  const small = { enough: false, structures: { S: { lift: 2, highHits: 20 } } };
  const big = { enough: true, structures: { S: { lift: 2, highHits: 20 } } };
  assert.equal(replicate(small, big).S, "same-direction-low-sample");
  assert.equal(replicate(big, big).S, "replicated-up");
});

test("parseMetric understands 万 / w / k and thousands separators; zero is kept", () => {
  assert.equal(parseMetric("1.2万"), 12000);
  assert.equal(parseMetric("3w"), 30000);
  assert.equal(parseMetric("2.5k"), 2500);
  assert.equal(parseMetric("1,234"), 1234);
  assert.equal(parseMetric("0"), 0);
  assert.equal(parseMetric(""), null);
  assert.equal(parseMetric("n/a"), null);
});

test("analyse keeps zero-metric rows in the baseline group", () => {
  const rows = [{ title: "Why a", metric: 5 }, { title: "b", metric: 0 }, { title: "c", metric: 0 }, { title: "d", metric: 0 }];
  assert.equal(analyse(rows).n, 4);
});

test("Chinese To-fill headings are recognised", () => {
  assert.equal(checkDraft("正文【待补：数字】\n\n## 待补清单\n- 数字\n").toFillList, true);
  assert.equal(checkDraft("x [TODO: y]\n\n待补\n- y\n").toFillList, true);
});

test("only an explicit source label or URL excuses a superlative; 保证金 is not a claim", () => {
  assert.ok(checkDraft("我们保证效果，根据数据").claims.length >= 1);
  assert.ok(checkDraft("Guaranteed uptime per month").claims.length >= 1);
  assert.equal(checkDraft("The best tool for cafes (source: https://example.com/rank)").claims.length, 0);
  assert.equal(checkDraft("来源：行业报告 2026 — 最便宜的方案").claims.length, 0);
  assert.equal(checkDraft("租房需要交保证金").claims.length, 0);
});

// ---- P2: hearsay must be backed by a quote on the same line ----
test("hearsay without a quote is a blocking claim; with a quote it passes", () => {
  assert.equal(checkDraft("Cafe owners tell me this a lot.").verdict, "draft");
  assert.equal(checkDraft("客户常跟我说这件事。").verdict, "draft");
  assert.equal(checkDraft('Customers tell me: "I only find out at tax time."').verdict, "ready");
  assert.equal(checkDraft("客户常说：“税季才知道亏了”").verdict, "ready");
  assert.equal(checkDraft("People always ask about pricing.").claims[0].kind, "unquoted-hearsay");
});

test("hearsay: no false positives on idioms, modals and FAQ questions; catches more verbs", () => {
  for (const ok of ["They say it's hard to start, so we made it one click.", "Users can ask questions in the app.",
    "Q: What do customers say about shipping?", "客户问我价格怎么算？"]) {
    assert.equal(checkDraft(ok).claims.length, 0, ok);
  }
  for (const bad of ["Everyone I talk to says it's slow.", "Customers keep telling me it's confusing.", "Founders often complain about taxes.", "我听过很多老板抱怨记账"]) {
    assert.ok(checkDraft(bad).claims.some((c) => c.kind === "unquoted-hearsay"), bad);
  }
  assert.equal(checkDraft('Customers tell me:\n"I only find out at tax time."').claims.length, 0);
});

test("hollow evaluation words (dbs speak-human list) are warned as collocations, not single characters", () => {
  const r = checkDraft("我们把流程讲透、跑通，形成闭环并沉淀下来。");
  for (const w of ["讲透", "跑通", "闭环", "沉淀"]) assert.ok(r.hollow.includes(w), w);
  assert.deepEqual(checkDraft("透明的定价，按顺序准备好。").hollow, []);
  assert.equal(r.verdict, "ready");
});
