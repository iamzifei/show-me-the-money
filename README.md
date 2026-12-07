# 💰 来财 · Show Me The Money

[![npm version](https://img.shields.io/npm/v/@orrisai/show-me-the-money?label=npm&color=blue)](https://www.npmjs.com/package/@orrisai/show-me-the-money)
[![Latest release](https://img.shields.io/github/v/release/iamzifei/show-me-the-money?label=release&color=green)](https://github.com/iamzifei/show-me-the-money/releases/latest)
[![skills.sh](https://skills.sh/b/iamzifei/show-me-the-money)](https://skills.sh/iamzifei/show-me-the-money)
[![License: CC BY-NC 4.0](https://img.shields.io/badge/license-CC%20BY--NC%204.0-orange.svg)](LICENSE)
[![Commercial / OEM license](https://img.shields.io/badge/commercial%20%2F%20OEM-available-blue.svg)](COMMERCIAL-LICENSE.md)
[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/H2T024VDBG)

[English](README.md) | [中文](README.zh-CN.md) · **v3.1.0** · [What's new](#-whats-new-in-v310) · [Changelog](CHANGELOG.md)

**Business skills for your AI agent: find an idea, price it, build the site, get customers, read the money, decide — and check the work with scripts instead of promises.**

You remember one command, `/money`, and say what you're stuck on in plain words. It picks the right one of 21 skills.

**Works with:** Claude Code · Codex · Gemini CLI · Cursor · 豆包 · WorkBuddy · any agent that supports skills.

![Demo: one /money command routes "revenue dropped 18%" to revenue attribution, then a script checks a live site before publishing](docs/images/demo.gif)

<sub>Real recording: a fresh project, the skills installed, one plain-English question. [MP4 version](docs/images/demo.mp4).</sub>

[What it solves](#what-it-solves) · [How it works](#how-it-works) · [Install](#install-step-by-step) · [The 21 skills](#the-21-skills) · [Headless](#headless-for-hosted-products) · [License](#license)

---

## What it solves

| You're stuck on… | You get |
|---|---|
| "I don't know what to build" | Ideas that pass a demand test and a narrowest-wedge test — not a brainstorm list |
| "What should I charge, how do I launch" | A priced plan with a stress-tested business model and a first-customers plan |
| "Nobody remembers what I do" | **One positioning phrase built from your customers' real words**: the moment → the phrase → the slogan → the closing line |
| "I want a free-tool site that ranks" | The keyword a small site can actually win (search results read first, volume second), a static site, and **a pre-publish gate script that fails if titles, canonicals, sitemap or robots are wrong** |
| "Why don't I get traffic?" | 1–3 fixes chosen from 5–10 candidates, every rejected one explained, evidence dated |
| "Revenue dropped and I don't know why" | **Customers × volume per customer × price** — three causes with opposite fixes, plus what *not* to do. Reads Stripe read-only |
| "I run several products and I'm out of time" | Which line gets the scarce resource, and where it's taken from. "Squeeze it in" isn't accepted |
| "One client is most of my revenue" | Months of runway if they leave, warning signs, and a **do-not-touch list** (no upsell plan) |
| "Should I take this deal?" | Reversibility first, uncertainty vs risk vs opportunity cost, criteria — and a dated commitment that comes back |
| "Is this plan any good?" | Four independent reviewers (investor, customer, operator, skeptic), only the disagreements surfaced |
| "Write content / emails / posts" | Drafts that pass a supply-demand topic test and a script that blocks invented numbers, unsourced "#1" claims and fake quotes |

## How it works

![How it works: you say it, /money routes by working back from your goal, one skill runs, scripts check the work, you get Before → After, decisions are remembered](docs/images/how-it-works.svg)

- **It routes by your goal, not by keywords.** Every skill states what it *takes* and what it *gives*; `/money` works backwards from what you want and skips steps you already have.
- **Rules every skill follows** — never invent numbers, cases or quotes; say how something was verified; end with *Before → After*, not a sales pitch about "time saved".
- **Scripts check what a model would only promise.** A pre-publish gate for sites, a draft checker for copy, a Stripe split that adds up exactly, a validator for headless results. Exit code 1 means not done.
- **Measured.** Each skill is evaluated in an isolated run against the same model *without* the skill. In the v3.0 runs the router picked the right skill in 15/15 baseline cases and 59/66 harder look-alike runs; diagnosis passed 4–6 of 6 cases vs 0–1 of 6 for the same model without the skill.
- **It remembers only what you decided.** Saved sessions record decisions you confirmed; commitments come back on their date (`/money-state due`). Everything stays on your machine.

---

## Install (step by step)

> Every block below can be copied and pasted as is. If a step fails, paste the error back to your AI — that's the fastest fix.

### Option 1 — one command, any agent (recommended)

```bash
npx skills add iamzifei/show-me-the-money
```

It detects your agent (Claude Code, Codex, Cursor, Gemini CLI, WorkBuddy, …) and installs the skills in the right place. Then type `/money` in your agent.

### Option 2 — Claude Code

```bash
npx @orrisai/show-me-the-money
```

Installs into `~/.claude/skills/`. Safe to re-run: it never overwrites files you edited, backs up the old version and rolls back if anything fails. Or use the plugin marketplace:

```bash
claude plugin marketplace add iamzifei/show-me-the-money
claude plugin install money@show-me-the-money
```

### Option 3 — Codex (paste this into Codex)

```
Install the "Show Me The Money" skills from the GitHub repo iamzifei/show-me-the-money.
Run: npx skills add iamzifei/show-me-the-money --agent codex --yes
Then check that ~/.codex/skills/ contains folders starting with "money" and tell me it's done.
```

### Option 4 — 豆包 (send it the address)

Send this one line in a 豆包 chat — it downloads, reads and installs the package itself:

```
帮我创建技能：https://github.com/iamzifei/show-me-the-money/releases/latest/download/smtm-toolbox.zip
```

This address always points to the newest version; send the same line again to upgrade.

### Option 5 — WorkBuddy / 豆包 desktop (upload)

1. Download **[smtm-toolbox.zip](https://github.com/iamzifei/show-me-the-money/releases/latest/download/smtm-toolbox.zip)** (don't unzip).
2. 豆包: Skills → **+ New** → **Upload skill**. WorkBuddy: Skills → Add skill → Upload local package.

   <img src="docs/images/doubao-1-new.png" width="340" alt="豆包: + New → Upload skill">

3. Drop the zip in.

   <img src="docs/images/doubao-2-upload.png" width="400" alt="Upload dialog">

The zip is one skill card containing all 21 modules, because these platforms show one card per skill.

### Option 6 — clone (to read or change the source)

```bash
git clone https://github.com/iamzifei/show-me-the-money
cd show-me-the-money && node bin/cli.js install
```

### First run

```
/money onboarding        ← a 5-minute guided demo that needs zero input (also: /money 新手)
/money my SaaS has 200 users but signups stalled — why?
```

### Upgrade · uninstall

```bash
npx @orrisai/show-me-the-money@latest update     # asks before installing; --yes to skip
npx @orrisai/show-me-the-money uninstall          # backs up first; your ~/.smtm data is kept
```

---

## The 21 skills

You don't need to remember these — `/money` picks for you.

| Stage | Skill | What it does |
|---|---|---|
| Start | `/money` | Router: works back from your goal to the next step |
| Find | `/money-discover` | Ideas that pass a demand test and a narrowest-wedge test |
| Plan | `/money-strategy` | Pricing, business-model stress test, go-to-market — plus `position` (one phrase from customer quotes) and `iterate` (benchmark live competitors) |
| Check the plan | `/money-panel` | Four reviewer lenses; `--lens investor\|customer\|operator\|skeptic` for one |
| Build | `/money-product` | MVP with auth and payments — or `site`: a static, search-ready site through the pre-publish gate |
| Ship safely | `/money-quality` | Code review, QA, security and performance gates |
| Get found | `/money-seo` | `select` the winnable keyword · `audit` the 1–3 fixes · `ai` visibility in AI answers |
| Say it | `/money-content` | Topics that pass a supply-demand test; drafts checked for invented claims |
| Spread it | `/money-social` | Channel plans and posts per platform |
| Sell | `/money-outreach` | Cold and partner email sequences (drafts — nothing is sent without you) |
| Pay for reach | `/money-ads` | Campaign structure, ad copy, ROAS monitoring |
| Run it | `/money-ops` | Schedules, health score, guardrails, panic stop |
| Read the money | `/money-finance` | Reports, and `attribute`: why revenue moved |
| Several lines | `/money-portfolio` | `allocate` · `concentration` · `dependency` |
| Decide | `/money-decide` | One fork, decided with criteria and a dated commitment |
| Stuck business | `/money-diagnose` | Root cause before any fix |
| Remember | `/money-state` | `save` · `restore` · `report` · `due` |
| Learn | `/money-learn` | Patterns every skill loads next time |
| Look back | `/money-retro` | Weekly: decided, shipped, stalled |
| Keep what worked | `/money-skillify` | Turns a workflow that worked into a project skill |
| Update | `/money-upgrade` | Safe update from chat |

Renamed in v3.0 and removed in v3.1: `/money-save`, `/money-restore`, `/money-report` → `/money-state …`; `/money-review-*` → `/money-panel --lens …`. Upgrading removes the old folders (backed up first).

---

## Headless (for hosted products)

Any skill can run without a person in the loop — for a scheduler or a hosted backend. Pass a brief with `mode: headless`; the skill asks nothing, puts missing facts in a `human_queue`, and returns a JSON result validated against a schema.

| Tier | Allows |
|---|---|
| `draft` (default) | write files, open PRs, drafts |
| `publish` | deploy pages, publish posts, send messages |
| `spend` | ads, domains, paid APIs — within the brief's budget |
| `charge` | create prices, payment links, checkout |

Every outward action is appended to an audit log; `SMTM_HOME` gives each tenant its own state folder. See `skills/money/references/contracts/permissions.md`.

---

## ✨ What's New in v3.1.0

**Lighter and measured.**

- **One-call startup:** skills read shared rules only when needed — headless runs use about half the tool calls.
- **Every one of the 21 skills now has evals** (41/52 new runs pass vs 35/52 for the same model without the skills).
- `/money-panel` reviews with stated assumptions instead of refusing; `/money-learn` is stricter about "validated"; `/money-skillify` drafts straight away; `/money-ops` holds the goal in autonomous runs; content gets a share test and argument layers.
- **Removed** the v3.0 aliases (`/money-save` etc. → `/money-state`, `/money-review-*` → `/money-panel --lens`).

v3.0.0 highlights: new `/money-portfolio`, `/money-decide`, `/money-state`; finance attribution, strategy positioning, product site mode with a pre-publish gate, SEO select/audit/ai; headless mode. Full details: [CHANGELOG.md](CHANGELOG.md).

---

## Why this exists

I run dozens of software products for global markets, alone, with zero employees — the business is at **seven-figure ARR**. These skills are the operating methods I use, rewritten so an agent can follow them and a script can check them. v3 was tested by launching a real page on one of my own sites: from a chosen keyword to a live page that passes the pre-publish gate in about two minutes.

**Author** · [X / @jamesai](https://x.com/jamesai) · [小红书 / 在悉尼和稀泥](https://www.xiaohongshu.com/user/profile/5af26425e8ac2b0a9bc030d2)

## Privacy

- **Everything stays local.** Profiles, learnings, saved sessions, commitments and usage counts are plain files under `~/.smtm/` (or `$SMTM_HOME`). Nothing is uploaded. The only network call the suite makes on its own is an npm version check, which fails quietly offline. Scripts that read Stripe or a live site run only when you (or a skill, with your go-ahead) call them.
- **Erase anytime:** delete `~/.smtm/`.
- **Disclosure:** when a skill needs an AI API key it may mention [ccapi.ai](https://ccapi.ai) as one option. ccapi.ai is run by this suite's author. Your own keys always work.

## License

**CC BY-NC 4.0** — free for personal use, internal tooling, learning and research, with attribution.
Selling it, embedding it in a product or service you charge for, redistributing it, or removing the credit needs a **commercial / OEM license** (annual or perpetual): see [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md) or email <james@orris.ai>.

[Changelog](CHANGELOG.md) · [Issues](https://github.com/iamzifei/show-me-the-money/issues)
