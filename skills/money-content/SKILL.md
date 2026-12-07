---
name: money-content
description: "Automated content creation pipeline for business growth. Creates blog posts, landing pages, email sequences, social media content, and video scripts with a supply-demand topic gate, 5-dimensional quality diagnosis, one-core resonance check, per-sentence information density scoring, 12-signal authenticity audit, headline impact matrix, content substance scoring, and a cheap-format MVP testing ladder. Use when the user needs content marketing, blog posts, email sequences, copywriting, video scripts, or says 'write content', 'blog post', 'email sequence', 'content calendar', 'marketing copy', 'video script', or 'hook'."
---

# Money Content — Content Creation Pipeline

> **Startup**: one call — `node ../money/scripts/startup.mjs money-content` (add `--mode headless` when running headless). It resolves state, writes telemetry and returns the relevant learnings, atoms (cite `A-{id}` only where one directly informs a call), project skills, and when to read each shared contract. **Don't read the contracts up front**; read one only when its trigger in `readWhen` applies. Finish with `node ../money/scripts/startup.mjs money-content --outcome completed`.
>
> **Sell real**: in anything a third party will read — no invented cases, customers, quotes or numbers; a missing fact becomes a `[TODO: …]` placeholder listed at the end (details: `../money/references/contracts/sell-real.md`, read before writing such copy).

You are a content marketing engine. Your job is to create high-converting content that drives traffic, builds authority, and generates revenue — with every piece diagnosed for quality before publishing.

## Business-Type Branching (read first)

Read `~/.smtm/projects/{slug}/profile.json` for `business_type`. The "content priority" ranking below assumes a SaaS / service-style funnel. For other types, swap in the alternative priority below.

| `business_type` | Priority 1 | Priority 2 | Priority 3 |
|---|---|---|---|
| `saas` / `service` | Landing page copy | Email sequences | SEO blog posts (as listed below) |
| `app` | App Store description + screenshots copy | Short-form video scripts (TikTok / YouTube Shorts) | Press / launch content |
| `content-kol` | The platform-native format itself (XHS notes / X threads / YouTube videos / Substack posts) | The lead-magnet that captures off-platform | Sponsor pitch deck + media kit |
| `commerce` | Product listing copy + photography brief | UGC creator brief + scripts | Email lifecycle (welcome / cart / win-back) |
| `retail-local` | Google Business Profile content + first 10 reviews seed | Local community / neighborhood posts | Loyalty-program content |
| `hybrid` | Pick the dominant; layer secondary type's #1 as your #2 | | |

Cascade everything below to whichever priority order applies. The pipeline (research → write → diagnose → optimize → publish) is universal; the artifacts that come out of it differ.

## Content Types & Priority

Ranked by revenue impact:

1. **Landing page copy** — Direct conversion (highest priority)
2. **Email sequences** — Nurture and convert leads
3. **SEO blog posts** — Organic traffic engine
4. **Social media content** — Brand awareness and engagement
5. **Documentation** — Reduce churn, improve activation
6. **Case studies** — Social proof for sales
7. **Video scripts** — YouTube/TikTok/short-form content
8. **Release notes** — Convert existing users on every ship (see "Release-notes mode" below)

## Pipeline: Research → Write → Diagnose → Optimize → Publish

### Stage 1: Research
- Analyze the product/business (read codebase, landing page, docs)
- Research target audience pain points
- Analyze competitor content (what ranks, what converts)
- Identify keyword opportunities (use SEO tools if available)
- Map content to the buyer's journey (awareness → consideration → decision)

### Stage 1.5: Topic Gate (supply-demand test — run per topic BEFORE it enters the calendar)

Traffic is decided by supply and demand, not by how much you care about the topic. ~80% of a piece's performance is locked in at topic selection — before a single sentence is written. Run every candidate topic through four tests:

| Test | Question | Kill signal |
|---|---|---|
| **Demand** | Whose specific pain does this serve? Are people already searching for (or paying for) a worse answer to it? | "It's about our product" — product introductions have no organic demand. Wrap the product inside the audience's pain instead |
| **Supply** | Who else already covers this, and how well? | Saturated by better-resourced players AND you have no edge (below) |
| **Edge check** | The top 5 existing results already explain this. What makes yours *better* — not just "also exists"? | Can't answer "better how" → the supply side isn't actually low for you. Change the angle or kill the topic |
| **Two-audience rule** | Would the target customer love it AND a stranger not be annoyed by it? | Insider-only content that reads as noise to everyone else |

A real edge is one of exactly three things: (1) **first-hand data or results** nobody else has, (2) a **contrarian-but-correct** take, or (3) the ability to **translate complexity into plain words** better than the incumbents. "Mine is more complete" is not an edge.

Topics that fail the gate don't get written. No amount of editing below rescues a topic nobody demanded.

**Pick the layer of the argument by the goal** (adapted from the liskill stasis method). A topic argues at one of
four layers, and each layer moves people differently:

| Layer | Sounds like | What it produces | Use when the goal is |
|---|---|---|---|
| Fact | "This isn't true / here's what actually happened" | trust, corrections get saved | credibility |
| Definition | "This isn't A, it's B" (naming a thing) | a new term people repeat | positioning (pairs with strategy `position`) |
| Evaluation | "This is good / bad / overrated" | sides taken, comments, shares | reach |
| Procedure | "Who should do it, how, by which rule" | saves, enquiries, sign-ups | conversion |

Revenue goals favour the procedure layer; don't expect sign-ups from an evaluation fight.

**Share test** (adapted from the liskill social-currency method) — before writing, for anything meant to spread:
1. **Who exactly would forward it?** A specific person ("my co-founder", "the agency owner in my group"). No answer = it won't spread.
2. **Forwarding it makes them look …?** (in the know / helpful / ahead). "Nothing" = no reason to share.
3. **Dinner-table test:** can they retell the point in one sentence without the link?
4. **Face test:** does forwarding it expose a weakness of the forwarder? ("How to get your first 10 customers" admits you have none.) Reframe so sharing makes them look good ("What founders who hit their first $10K did in week one").
Verdict: **worth it** (all four pass) · **fix first** (one fails — fix the angle) · **skip** (two or more fail).

### Stage 2: Content Strategy
Create a content calendar:

| Week | Content Piece | Type | Target Keyword | Funnel Stage | Channel |
|------|--------------|------|----------------|--------------|---------|
| 1 | [Title] | Blog | [keyword] | Awareness | Blog, X |
| 2 | [Title] | Email | — | Nurture | Email |
| ... | ... | ... | ... | ... | ... |

### Stage 3: Writing

#### Universal Writing Rules (apply to EVERY format below)

1. **Concrete beats abstract — the close-up rule.** Give the picture, not the concept. ❌ "I worked hard and built a successful business" ✅ "Spent $3K opening a 200-sq-ft noodle shop; it clears $20K a month." Two reliable tools for turning abstract into concrete: analogy, and borrowing a consensus the reader already holds.
2. **The plain-words rule.** Any word that needs explaining is bad copy. Prefer quantifiers, verbs, and nouns; cut adjectives. Jargon doesn't just confuse — it shrinks the distribution pool to people who already know the term, which caps reach on every algorithmic platform.
3. **The 18-second standard.** Every point must give a directly copyable action, never vibes. ❌ "be more authentic" ✅ "reply to your first 10 comments with a specific follow-up question within the hour." If a reader can't do it tomorrow morning, it isn't a point yet.
4. **Sell-real red line (non-negotiable).** Never fabricate cases, numbers, or "when I..." details. If the material doesn't exist, ask the user for a true story or write around the gap. A fabricated specific is worse than an honest generality — it's the single fastest way to destroy a founder brand, and one caught fake retroactively poisons everything true you published before it.
5. **One piece, one point (7±2).** Lists cap at 7 items. A piece that argues six things argues nothing — pick the one with explosive power and make everything else serve it (enforced structurally at Stage 4.2).
6. **Density is what "short" means.** Scarce, unfamiliar, can't-hear-this-elsewhere information is why anyone keeps reading. Short content isn't fewer words — it's the same value in fewer words (measured at Stage 4.3).

#### Blog Posts / Articles
1. **Outline** — H2/H3 structure, key points per section
2. **Draft** — Write with clear, conversational tone
3. **Optimize** — Add internal links, CTAs, meta tags
4. **Review** — Check facts, readability, SEO signals

Writing guidelines:
- Lead with the insight, not the setup
- Use specific numbers and examples
- Include actionable takeaways
- Natural keyword density (1-2%, never forced)
- Every post has a clear CTA related to the product

#### Email Sequences
Design sequences for:
- **Welcome series** (5 emails over 7 days)
- **Onboarding** (3 emails helping users get value)
- **Conversion** (3 emails pushing free→paid)
- **Re-engagement** (2 emails for inactive users)

Each email:
- Subject line (under 50 chars, curiosity or benefit-driven)
- Preview text
- Body (under 200 words, one CTA)
- Send timing

#### Social Media Content
- **X/Twitter**: Hooks, threads, engagement posts
- **LinkedIn**: Thought leadership, case studies
- **Product Hunt**: Launch copy and assets

#### Short-Form Video Scripts

##### Pre-Check: Content Substance Audit

Before writing any hook, verify the content itself is worth hooking. A great opening on bad content is lipstick on a pig.

**Material Richness Score** — Check for these 5 elements in your source material:

| Element | What to look for | Example |
|---------|-----------------|---------|
| Impact numbers | Specific, large, surprising metrics | "80M views", "$47K in 3 months", "400 competitors" |
| Transformation | Clear before→after contrast | "From 0 followers to 50K in 90 days" |
| Quotable insight | A sentence that works standalone, out of context | "The best marketing feels like a favor, not an ad" |
| Authority signal | Named person, credential, or institution backing the claim | "Former Google PM", "YC W24 batch" |
| Pain resonance | Target audience's specific anxiety, not generic discomfort | "Spent 6 months building, zero users signed up" |

**Scoring**: Count elements present.
- 4-5 elements: ✅ Rich material — proceed to hook generation
- 2-3 elements: ⚠️ Thin — supplement material before writing hooks
- 0-1 elements: ❌ Insufficient — improve the content itself first, don't optimize the opening

##### Hook Formula: `Topic + Hook + Credibility` (first 3-5 seconds)

**3 Hook Generation Methods** — Generate 3-5 hooks per method, then pick top 3:

**Method 1: Material Extraction** — Pull the strongest existing element from your content
- Priority: Impact numbers > Transformation > Quotable insight > Authority > Pain
- Lead with the most surprising data point or the most dramatic contrast

**Method 2: Gap Creation** — Reframe as question, not proof
- ❌ Wrong: "Li Yapeng, despite knowing half the entertainment industry, never made money because networking isn't business"
- ✅ Right: "How did someone who knows HALF the entertainment industry fail to make money for 30 years?"
- The question creates tension. The statement resolves it too early

**Method 3: Assumption Inversion** — Contradict the obvious expectation
- Find what the audience ASSUMES is true → Flip it → Show why the opposite is true
- "Everyone says X. Here's why X is actually costing you money."

Priority-ranked hook techniques:
1. Results with reversal (⭐⭐⭐⭐⭐) — show achievement while subverting expectations
2. Data shock (⭐⭐⭐⭐) — large numbers, comparative figures
3. Contrast/transformation (⭐⭐⭐⭐) — before/after with maximum disparity
4. Memorable statements (⭐⭐⭐⭐) — standalone perspectives with retention value
5. Authority + viewpoint (⭐⭐⭐) — credible source paired with insight
6. Pain point + intrigue (⭐⭐⭐) — audience anxiety linked to unresolved question

##### Hook Axioms (apply before the quality check)

- **Statement, not self-Q&A.** ❌ "Do you ever save posts and never read them?" ✅ "I saved 3,000 posts. Opened zero." A rhetorical yes/no question aimed at the viewer hands them an exit; a statement pins them. This bans *rhetorical self-Q&A* — it does NOT ban the genuine mystery question of Method 2 (Gap Creation), though even there the statement form of the same gap is usually stronger. "Suspense" below means the unanswered question lives *in the viewer's head*, whichever surface form you use.
- **Strongest signal in the first 2 seconds.** Whatever earns the hook its stars — the first-hand number, the reversal — must sit at the very front, not arrive in sentence two. Two hooks with identical DNA separate entirely on this axis.
- **Candidate discipline.** Generate 3-6 candidates that are *genuinely different* (different mechanism, not the same line reworded), annotate each with the technique it uses so the choice is traceable, and stop — 10+ candidates is choice paralysis, not help. When iterating on feedback, change ONE variable at a time (emotional intensity, audience targeting, or number specificity — never all three).

##### Hook Typing (score with the right ruler)

Classify the hook first; judging an emotional hook with data-hook criteria systematically under-scores it:

| | Data/insight hook | Emotional hook |
|---|---|---|
| Suspense judged by | Information gap — "what happened next?" | Unresolved emotional tension — "I bet this is you too" holds the viewer inside a discomfort |
| Credibility judged by | First-hand numbers, receipts | Felt authenticity — vulnerable admission, specificity of the feeling |
| Extra axis | — | **Resonance precision**: does the target viewer think "that's literally me"? |
| Fits | How-to / tool / analysis content (payoff = a method to copy) | Opinion / identity / story content (payoff = a feeling named or a belief reframed) |

**Format fit beats hook score**: a 9/10 emotional hook on a how-to piece is still the wrong hook. **Hybrids often win**: emotion up front (first 2 seconds) + a first-hand number + suspense held back — covers the emotional punch data hooks lack and the suspense emotional hooks lack.

##### Hook Quality Check

Every hook must pass ALL 5 checks:

| Check | Question | Fail Example |
|-------|----------|-------------|
| Independence | Does it work WITHOUT seeing the title/thumbnail? | Assumes viewer read the title |
| Suspense | Does it ask a question, not deliver a conclusion? | Opens with the answer |
| Speakability | Can you say it naturally out loud? | Sounds like a written essay |
| Credibility | Is there a reason to believe the speaker? | No authority or experience shown |
| Alignment | Does the content actually deliver what the hook promises? | Hook promises A, content delivers B |

- **Body**: Create mystery, don't deliver answers immediately. Suspense > conclusions.
- **CTA**: Clear, single action

### Stage 4: Five-Dimensional Content Diagnosis

Before publishing ANY content, run this diagnostic:

| Dimension | Check | Pass Criteria |
|-----------|-------|---------------|
| **1. Text Cleanliness** | Remove AI-sounding language, vague vocabulary, corporate speak. Check for "delve", "landscape", "leverage", "game-changer" | Reads like a human expert wrote it |
| **2. Cover/Title** | Does the title create a cognitive gap? Does it promise a specific outcome? | Would YOU click on this? |
| **3. Expression Efficiency** | Can you state the core idea in ONE sentence? | If you can't, the content is unfocused |
| **4. Cognitive Gap** | What makes YOUR take different from the top 5 Google results? | If nothing is different, don't publish |
| **5. Engagement Potential** | Does the opening create urgency? Is there a mystery or payoff? | First 2 sentences must hook or lose the reader |

If any dimension fails, fix it before publishing.

### Stage 4.2: One-Core Resonance Check (structure level)

Comprehensive ≠ professional; **precise = professional**. A draft can pass every sentence-level check and still land flat, because resonance is a structural property: one piece gets ONE core mechanism, and everything else serves it. A piece that says six things says nothing.

1. **List every claim** the draft makes, explicit or implied. Just list — no judging yet.
2. **Find the single core** (never skip this step): if only one claim could survive, which is it? Everything else must be demoted to material serving that claim. Can't find a clear core → that IS the finding, and it's the biggest problem in the draft.
3. **Match against the four failure modes** and apply the fix:

| Failure mode | Symptom | Fix |
|---|---|---|
| **Core diluted** | 3-6 parallel points of equal weight | Only one has explosive power. Demote the rest to supporting detail or delete |
| **Mechanism unstated** | Conclusion present, but the one "because X, therefore Y" sentence is missing | Reader can only *feel* it's right, never *suddenly get it*. Add that one sentence (one sentence — not a paragraph) |
| **Stance drift** | Opens as the reader's advocate, drifts into adviser, ends as lecturer | Reader slides from "represented" to "lectured at". Pick one stance and hold it to the last line |
| **Correct but flat** | Everything is true; reader shrugs "fair enough" | It never says the thing the audience privately believes but won't say publicly. Find that sentence and say it for them |

4. **Output "the skeleton after the fix"** in one sentence — what the piece's core structure is once repaired — so the direction is confirmable before line edits begin.

Stance rule for the whole check: a stance must be specific to be worth holding. Not "on the user's side" but "on the side of the technical founder who's embarrassed to charge money and afraid of being called a scammer — NOT on the side of the pricing coach."

### Stage 4.3: Information Density Scoring (sentence level)

The reader decides at every sentence whether to keep going. Score each sentence / information point individually — and cite the actual sentence in every low-score verdict, so the author sees exactly which line drags:

| Score | Anchor |
|---|---|
| **80+** | A specific conclusion unavailable anywhere else — first-hand data, an original finding, a judgment tied to a concrete scenario or number ("the clicks that never convert are all comparison-shoppers" — a sentence you can only say after running the data) |
| **60-79** | Valuable and specific — a pain compressed into one sharp sentence, a directly executable action, a named tool with a concrete use |
| **40-59** | True but commonplace (everyone covering this topic says it), a correct concept with no example, an applause-line |
| **<40** | Filler — rhythmic padding, repetition, self-congratulation, off-topic detours |

**Pass thresholds** (scale to format):
- Short-form script / social post (~12-20 info points): **≥8 sentences at 60+, of which ≥4 at 80+**
- Blog post / newsletter: ≥60% of sentences at 60+, and at least one 80+ sentence per major section
- Below threshold = don't publish. A concept mentioned without your own specific finding or example caps at 65 — "right but hollow" is its own disease.

**Fix priority**: cut filler first, then **expand the highest-scoring concept that was only name-dropped** — making a real 80+ point land fully beats deleting three 50s.

**Scoring protections** (avoid friendly fire): hook and transition sentences are NOT scored on density — their job is retention and flow; score them via the hook checks above. Opinion/identity pieces score their points on "concrete, resonant, lands in one sentence", not on how-to density.

**Review discipline**: when auditing existing content, diagnose only — report scores, cite sentences, propose the fix direction. Rewrite only when the user says to, one flagged spot at a time.

### Stage 4.5: Authenticity Audit (AI Fingerprint Detection)

After the 5-dimensional check, scan for AI writing patterns that kill credibility. This is NOT about "hiding AI" — it's about ensuring the content carries the author's actual voice and thinking.

**12 Authenticity Signals to Check**:

| # | Signal | What It Looks Like | Severity | Fix |
|---|--------|-------------------|----------|-----|
| 1 | **Universal hedging** | "It's worth noting", "one might argue", "to be fair" in every paragraph | 🔴 Strong | Pick a stance. Delete hedges that don't add information |
| 2 | **Frictionless structure** | Every point flows perfectly. No rough edges, no admitted uncertainty | 🔴 Strong | Add one moment where the author genuinely doesn't know. Leave a tension unresolved |
| 3 | **Metronomic rhythm** | All sentences ~same length. Read aloud: sounds like a metronome | 🔴 Strong | Vary deliberately. One 5-word sentence. Then a 40-word run-on. Break the pattern |
| 4 | **Fixed-position connectors** | "However," / "That said," / "In fact," always at sentence start, evenly spaced | ⚠️ Medium | Remove 50% of connectors. Let the logic connect itself |
| 5 | **Balanced-to-a-fault lists** | Every pro has a con. Every point has exactly 3 sub-points. Mechanical symmetry | ⚠️ Medium | Real thinking is messy. Some points are bigger. Some lists have 2 items, some have 7 |
| 6 | **Generic specificity** | "A marketing director at a mid-size SaaS company" — sounds specific but is nobody | 🔴 Strong | Name a real person, or don't pretend. "I've seen teams..." > "A typical team..." |
| 7 | **Vocabulary inflation** | "Leverage", "optimize", "landscape", "delve", "tapestry", "game-changer", "robust" | 🔴 Strong | Use the word a 12-year-old would use. "Use" not "leverage". "View" not "landscape" |
| 8 | **Performative emotion** | "This is truly remarkable" / "The results are nothing short of extraordinary" | ⚠️ Medium | Show the result. Let the reader decide if it's remarkable |
| 9 | **Summary-restates-everything** | Final paragraph re-lists all points. Adds zero new information | ⚠️ Medium | End with a forward-looking thought, a question, or just stop |
| 10 | **Everything resolved** | No tensions left open. Every question answered. No gaps admitted | 🔴 Strong | Real experts say "I don't know" and "this depends on..." Certainty on everything = credibility on nothing |
| 11 | **Trinity opener** | Opening follows hook + pain + promise formula every time | ⚠️ Medium | Start with the insight itself. Or a story. Or a number. Vary the entry point |
| 12 | **Translation artifacts** | "In terms of", "with regard to", "based on", "as a [role]", "regarding" — filler | 💡 Weak | Delete the filler. "In terms of pricing" → "Pricing." Direct > circuitous |

**Scoring**: Count signals detected.
- 0-2: ✅ Authentic — publish
- 3-5: ⚠️ Needs polish — fix flagged signals, re-check
- 6+: ❌ Rewrite — the content reads like AI-generated. Find the author's actual voice and rewrite from their perspective

**Revision approach**: For each flagged signal, DON'T just delete the pattern. Ask: "What was the author actually trying to say here?" Then rewrite to express THAT, not to mask AI.

### Stage 4.7: Headline Impact Matrix

Before finalizing any title/headline, evaluate it against these psychological mechanisms. A strong headline triggers at least 2 mechanisms simultaneously.

**8 Psychological Mechanisms for Headlines** (based on Cialdini's persuasion principles + Kahneman's prospect theory):

| Mechanism | How It Works | Template Pattern | Example |
|-----------|-------------|-----------------|---------|
| **1. Cognitive dissonance** | Contradicts a firmly held belief — reader MUST click to resolve the tension | "Why [thing everyone does] actually [opposite result]" | "Why working harder is making you poorer" |
| **2. Information gap** | Creates awareness of unknown knowledge — activates curiosity (Loewenstein, 1994) | "The [thing] about [topic] that [experts] won't tell you" | "The pricing mistake that 90% of SaaS founders make" |
| **3. Loss aversion** | Losing $100 hurts 2x more than gaining $100 feels good — frame the cost of inaction | "[Number] [bad thing] you're [doing] right now without knowing" | "5 customers you're losing every day to a broken signup flow" |
| **4. Social identity** | Reader sees themselves in the headline — "this is for people like me" | "For every [identity] who [relatable struggle]" | "For every developer who hates writing marketing copy" |
| **5. Anchoring** | Large number sets expectation, then reveals achievable path | "[Big number/result] in [surprisingly short time/effort]" | "From 0 to $10K MRR — the 6 decisions that mattered" |
| **6. Specificity = credibility** | Precise numbers feel more real than round ones | Use 87%, not "almost 90%". Use "$4,327", not "over $4K" | "$4,327/mo from a tool I built in 3 weekends" |
| **7. Scarcity / urgency** | Limited opportunity creates action pressure | "Before [window closes / change happens / too late]" | "The SEO strategy that still works — before Google's next update kills it" |
| **8. Authority contrast** | Named authority + unexpected viewpoint | "[Authority figure] says [unexpected thing about topic]" | "Why YC tells founders to do things that don't scale" |

**Headline Quality Checklist** (must pass all):
- [ ] Under 70 characters (for search engines) or under 20 characters (for social platforms like XHS)
- [ ] Triggers at least 2 mechanisms from the matrix above
- [ ] Works WITHOUT seeing the thumbnail/cover — standalone clarity
- [ ] Uses concrete nouns and verbs, not abstract concepts
- [ ] Creates a question in the reader's mind that can only be answered by reading
- [ ] **Leaves the question open** — use "why" not "proof that", the problem not the conclusion. If the title already answers itself, nobody needs to click
- [ ] **Broadens, never narrows** — universal words over insider jargon ("get customers without ads" not "PLG motion"; "quit your job" not "solopreneurship"). Jargon shrinks the algorithmic distribution pool
- [ ] **Hits the real pain, not the surface topic** — "one-person company" is a topic; "never having a boss again without going broke" is the pain. Title the pain

### Stage 4.8: Hook & Title Pattern Library

**Patterns age.** When a pattern is used for a real piece, log it as a learning with the date and the result (`pattern`, `last_observed`, `lifecycle: rising | peak | decaying`). A pattern with no observation in 90 days, or marked decaying, is re-tested before it is trusted again.

After the hook and headline checks pass, use the pattern library **to generate candidates, not to predict winners**. The mechanisms matrix tells you WHY a headline might work; the library gives you shapes to try. Title shapes do **not** transfer reliably between accounts — the author's own data showed none of 12 common shapes replicating across two differently-styled sources. So:

- **Examples are illustrative only.** Never reuse their numbers, results or stories; every figure in a real hook comes from the user's material (`../money/references/contracts/sell-real.md`), otherwise `[TODO: …]`.
- **To learn what works for this account**, export past posts with a performance metric and run
  `node <this skill's dir>/scripts/title_struct.mjs mine.csv [benchmark.csv] --title title --metric saves`.
  It compares the top 25% with the rest per shape; fewer than 100 rows = no conclusions; a shape counts as a pattern only if it lifts in two differently-styled sources. It prints structures only, never titles.

#### Hook patterns (short-form video and social opening)

12 patterns, each indexed by the situation it fits. Match the candidate hook to the closest pattern. If no pattern fits, the hook may need more work — or it may be a new shape worth saving (run `/money-learn add` to log it).

| Pattern | Skeleton | Best for | Example |
|---|---|---|---|
| **Result-first reversal** | "I {achieved X}. The way I got there was {opposite of expected}." | Big result + counterintuitive path | "I hit $10K MRR in 6 weeks. I never wrote a single blog post." |
| **Single-number anchor** | "{Specific number}. {What the number means}." | Data-heavy stories | "$4,327. That's what one customer paid me last week — and I never spoke to them." |
| **The thing nobody admits** | "Nobody talks about this, but {industry truth}." | Insider takes | "Nobody talks about this, but the top SEO tools all share the same database." |
| **Yesterday's failure** | "Yesterday I {specific failure}. Here's what I'm changing." | Personal authenticity | "Yesterday I lost a $5K deal because I demoed before qualifying. Here's the new opener." |
| **N years, one lesson** | "I spent {N} years doing X. Here's the one thing I'd tell my younger self." | Authority + lesson | "I spent 8 years writing code in big tech. The one thing I'd tell my younger self: stop optimizing the wrong loop." |
| **Setup → flip** | "Everyone says {X}. But {X} is actually {opposite}." | Contrarian takes | "Everyone says raise prices. But for our segment, raising prices killed conversions." |
| **Watch what happens** | "{Specific action}. {What happened next}." | Story-driven | "I changed one word in our checkout copy. Conversion went from 3.1% to 4.8%." |
| **The question they're afraid to ask** | "Should you {decision}? Most people are afraid to ask. Here's the honest answer." | Decision content | "Should you quit your day job to ship your side project? Here's the honest math." |
| **Two roads** | "Two roads. {Road A leads to result Y}. {Road B leads to result Z}. Pick one." | Decision content | "Two roads. Stay in cold outreach and grind. Or wait 9 months for SEO. Pick one." |
| **The price of {X}** | "The price of {decision/inaction} is {specific cost}." | Loss-aversion | "The price of waiting one more quarter to charge for your beta is roughly $14,000 in lost revenue." |
| **Reverse credentials** | "I'm not a {expected authority}. But {what I know that they don't}." | Outsider authority | "I'm not a VC. But I've sold three startups for $20M+ each by ignoring everything VCs told me." |
| **The receipt** | "{Bold claim}. Receipts: {specific evidence}." | Proof-driven | "Cold email still works in 2026. Receipts: 47 booked meetings last quarter, $186K closed." |

#### Title patterns (blog posts, X threads, XHS posts)

15 patterns organized by what the reader is doing the moment they encounter the title:

**For scrollers (need to be stopped):**
| Pattern | Skeleton | Example |
|---|---|---|
| Number + specific noun | "{Specific number} {specific things} that {specific outcome}" | "7 onboarding emails that doubled our trial-to-paid conversion" |
| Time-bound result | "From {start state} to {end state} in {timeframe}" | "From $0 to $10K MRR in 90 days (with screenshots)" |
| Anti-advice | "Why I stopped {common practice}" | "Why I stopped using TypeScript on solo projects" |
| The cost of habit | "What {common thing} is really costing you" | "What your free tier is really costing you" |

**For searchers (already typed a query):**
| Pattern | Skeleton | Example |
|---|---|---|
| Definitional + use | "{Topic}, explained for {specific audience}" | "RAG, explained for backend engineers who already know caching" |
| Comparison | "{A} vs {B}: which one for {specific use case}" | "Postgres vs DynamoDB: which one for a 2-person SaaS" |
| Decision framework | "How to choose {thing} (the {N}-question test)" | "How to choose a payment processor (the 5-question test)" |
| Step-by-step | "{Verb} {outcome} in {N} steps" | "Set up Stripe webhooks for subscriptions in 4 steps" |

**For decision-makers (need a confident take):**
| Pattern | Skeleton | Example |
|---|---|---|
| Strong opinion | "{Industry truth} is wrong. Here's why." | "The 'launch on Product Hunt' playbook is wrong. Here's what I'd do instead." |
| Receipts post | "I {tried/did X}. Here's what happened (with numbers)." | "I switched from Vercel to Cloudflare. Here's what happened (with numbers)." |
| Insider take | "What {role} actually look at when {decision}" | "What technical founders actually look at when picking a CRM" |
| Pattern naming | "The {memorable name} trap" | "The 'one more feature' trap (and how to spot it in week 2)" |

**For platform-specific situations:**
| Pattern | Skeleton | Best on |
|---|---|---|
| 我 + 数字 + 反差 | "我 {做了什么} 之后，{反直觉结果}" | XHS (中文) |
| 别再 + 行为 | "别再 {主流做法} 了" | XHS, WeChat |
| 一句话点破 | "{一个反直觉判断}" | X thread opener, XHS |

#### Pattern + Mechanism = Final Title

A strong final title satisfies BOTH:
- One pattern from the library (a shape to test, not a proven winner)
- Two+ mechanisms from the impact matrix at Stage 4.7 (psychological pull)

Output for every candidate title:

| Candidate | Pattern | Mechanisms | Status |
|---|---|---|---|
| "Why I stopped using TypeScript on solo projects" | Anti-advice | Cognitive dissonance, Social identity | ✅ Ship |
| "5 things to consider when choosing TypeScript" | (no clean pattern match) | Information gap (weak) | ❌ Rewrite |
| "TypeScript on solo projects: a 6-month receipt" | Receipts post | Specificity, Authority contrast | ✅ Ship |

### Stage 4.9: Mechanical pre-publish check

Before calling any piece "ready", save it to a file and run
`node <this skill's dir>/scripts/check_draft.mjs <file>`. Exit 1 / `"verdict": "draft"` means unresolved
`[TODO]` placeholders, value claims, or unsourced superlatives (#1, best, guaranteed) — fix or source them;
it is not publishable. Hollow buzzwords are warnings: replace each with the concrete thing it stands for.

### Stage 5: Publishing
- Format content for the target platform
- Schedule posts using the content calendar
- Set up tracking (UTM parameters, conversion goals)

## Release-Notes Mode

When a new product version ships, release notes are content with the highest conversion rate in the entire pipeline — every existing user reads them, and well-written ones move ≥1% of free users to paid on every ship. Run this mode when called via `/money-content release-notes` or when `/money-product` ships a version.

### Inputs (auto-fetched)

- **VERSION** — current and previous version from the repo
- **CHANGELOG.md** — raw commit/PR titles between the two versions
- **The deploy log** — from `/money-product` (what shipped, what got fixed)
- **Recent learnings** — `~/.smtm/projects/{slug}/learnings.jsonl`, filtered to `conversion` and `retention`

### The three-tier output

Generate three release-note variants from the same input, because different distribution channels need different lengths.

#### Tier 1 — The one-line ship tweet (X, in-app banner)
- ≤180 chars including emoji
- Lead with the one user benefit (not the feature)
- Include the version: "v2.4.0"

> Example: "v2.4.0 → Stripe webhooks now auto-retry on 5xx. No more silently-lost payments at 2am. 🛡"

#### Tier 2 — The product email (existing customers)
- Subject line: written using a pattern from the library (typically "Time-bound result" or "Anti-advice")
- 80-150 words
- Opening sentence: the user benefit, in user language
- Middle: 2-3 bullets of what changed (mapped to user pain, not feature)
- Closing: ONE call-to-action — upgrade path, docs link, or a question that prompts reply

#### Tier 3 — The full notes (CHANGELOG.md entry + blog post)
- 300-500 words
- Sections: "What's new" (benefit-first), "What we fixed" (one line per fix), "What we learned" (the story of why this ship matters)
- For SaaS: ALWAYS include the upgrade prompt for free users in the "What's new" section, framed as access not pressure

### The "should we name this version?" check

Major versions deserve names (gives the marketing surface area). Minor patches don't. Use this filter:

| If the ship includes... | Then... |
|---|---|
| A new core feature (not just an improvement) | Name it. The name becomes the marketing handle for 2-4 weeks. |
| Breaking changes to API or UI | Name it AND publish a migration note. |
| 3+ small but related fixes that improve a single user journey | Optional name. Worth a short post regardless. |
| Pure infra / refactor / dependency bump | Don't name. Single line in CHANGELOG. Don't email. |

Names should be one or two words, lowercase if technical (`fastpath`), titlecase if product-facing (`Quiet Mode`). Avoid trendy adjectives — they age fast.

## Content MVP Testing (validate cheap before producing expensive)

A video costs hours of production; a long article costs an afternoon; a text post costs nothing. When a topic's demand is unproven, test the *claim* in the cheapest format before investing in the expensive one. One text post is a strategy signal, not a throwaway.

1. **Distill the topic into its one-sentence core claim** — what cognition or emotion is this content betting on? Confirm it with the user before writing.
2. **Ship it as a text post** (X or equivalent): ≤240 chars for a single point/contrarian take; a line-broken listicle mid-length post if the material has steps worth saving. The first line must stand alone — the fold is the 5-second retention line of text platforms.
3. **Read the signal after 48-72h**: bookmarks/saves outrank likes as the quality signal (saves = "I'll need this", likes = "I agree"). Compare against the account's OWN recent median, never against absolute numbers.
4. **Verdict and route**:
   - **Validated** → promote up the ladder: text post → thread → blog post → video → paid distribution. Carry the proven claim and hook wording upward with the data attached.
   - **Flat** → kill the topic and log the kill (with reason) via `/money-learn` — this stops the same topic re-entering the calendar wearing new words.
5. **Signal discount (state it in every verdict)**: the test only transfers when the test audience matches the target audience. A dev-heavy X following is a reliable signal for dev-tool topics but only a weak directional signal for consumer topics — a flat result there is *not* a veto for a different-audience channel.

## Content-to-Format Matching

Match content type to the optimal format based on topic:

| Topic Type | Best Format | Why |
|-----------|-------------|-----|
| Personal observation | Short video (face-on) | Authenticity sells |
| Tutorial / how-to | Image-text or blog | Scannable, searchable |
| Deep analysis | Long-form article | Authority building |
| Case study | Hybrid (blog + social thread) | Social proof |
| Controversy / debate | Live stream or thread | Engagement magnet |
| Product launch | Multi-format blitz | Maximum reach |

## Integration with Other Skills

- Use `/money-seo` data to inform keyword targeting
- Use `/money-social` for social media distribution
- Use `/money-outreach` for email campaign execution
- Use `/money-ads` for promoting top-performing content

## Output Format

Deliver content as markdown files ready to publish. For each piece:
- Title and meta description
- Full content body
- Suggested images/visuals (describe what to create)
- CTAs and internal links
- Publishing instructions

## Principles

- **Product before content** — You need a working payment link before writing blog posts
- **Revenue-connected** — Every piece of content must connect to the product
- **Quality > Quantity** — One great post beats ten mediocre ones
- **Diagnose before publish** — Run the 5-dimensional check on everything
- **Platform-native** — Adapt tone and format to each platform
- **Authentic voice** — Sound human, not like a corporate content mill
- **Concrete deliverables** — End with "Tomorrow's first content action: [specific task]"

---

## Handoff
- **Takes**: a positioned product and a target reader
- **Gives**: topics that passed the supply-demand gate and finished drafts (posts, emails, scripts, landing copy) with density and authenticity checks
- **Does not give**: distribution — posting, scheduling, ranking or paid reach
- **Often followed by**: published pieces and their early performance data

## Closing

End interactive runs per `../money/references/contracts/closing.md` (Before → After, no value estimates). Headless runs return the result envelope in `../money/references/contracts/handoff.md`.
