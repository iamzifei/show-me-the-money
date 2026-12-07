# Mode: position — the one phrase people think of

Adapted from the 李同学 (liskill) "Trigger one-phrase positioning" method, built on *Contagious* (Berger,
2013) — triggers. Principle:

> **Positioning isn't telling people who you are again and again. It's whether they think of you when a
> certain problem shows up.**

"15 years in renovation" has no moment attached; nothing in life brings it back. "Afraid of overheating? Drink
Wanglaoji" bound itself to hot-pot nights. The job: find a **problem moment that recurs in the customer's
life**, and bind **one phrase** to it.

## Four layers — keep them separate

| Layer | Analogy | What it is | Where it lives |
|---|---|---|---|
| **Trigger** | the switch | a recurring problem moment in the customer's life (already there — you don't create it) | — |
| **Phrase** | the light | the word that pops into their head at that moment — **the main deliverable** | everywhere |
| **Slogan** | telling people about the light | the phrase packed into a sentence that spreads | bio, pinned post, start/end of every piece |
| **Closing line** | getting paid | links the phrase to the offer | only at the point of sale — never posted publicly |

## Step 0 — collect material (no material, no phrase)

The phrase comes from what the user **already has but hasn't pulled out**. Never invent one from nothing.
Differences come from three places — check all three, not just the product:
**product** (what's sold: sourcing, craft, price structure, guarantee) · **method** (their process, standard,
way of doing it) · **person** (what they did at key moments, values, recurring phrases, history).
The more commoditized the product, the more the difference lives in the person.

Required — if any is missing, ask for all missing items **in one message, at most one follow-up round**. If customer quotes exist but other items are missing, **still deliver a provisional result** from what's there, with every gap marked as inference and listed at the end. Stop with questions only when there are no customer quotes at all:
1. who they are / what they sell / entry offer vs main offer, with prices
2. who the customer is
3. **customer quotes** — chats, DMs, reviews (including bad ones), the questions asked most, objections before buying
4. at least one of product / method / person evidence

Helpful: what competitors keep saying (their ads become your trigger), what sells and what doesn't, what the
user *thinks* differentiates them (often differs from the material), past content with good and bad results,
real numbers and history (**only real ones**). If the user says "don't have it", proceed and mark the result
as an inference on that point. Long material: count recurring phrases first, then read key passages; say how
much was read.

## Steps

1. **Profile (3–5 lines).** Who / how long / for whom; entry vs main offer; what sells and what doesn't and why
   (usually: visible things sell, things identical to competitors don't); **what the sale rests on** — product,
   method, or person. The phrase must land on that same source.
2. **Real differences (3).** From the material, one per source where possible, each in plain words, tagged
   (product/method/person) **with the quote or example as evidence**. For "person": judge by what they did,
   not what they say they are ("I'm honest" is not a difference; "comped every table the night the power
   went out" is). Then one contrast line, scoped to the material: **"In what you've shown me, competitors say ___; none of it names ___."**
   Never claim what the whole market does or doesn't say — you only know the competitor material you were given.
3. **Problem moments (aim for 10, from the material only)**, each as "When the customer ___, they hit ___." Every moment must trace to a customer quote or a fact the user gave — if the material only supports 5, list 5 and say which material would yield more. **Never pad the list with guessed scenarios**, labelled or not. Rate each
   high/medium/low on: **frequent** (weekly beats yearly) · **concrete** (a real action or scene, not a concept)
   · **emotional** (anxious, torn, afraid of being cheated) · **close to money** (thinking of you here turns into
   an enquiry or sale). Hunt two special kinds: **the enemy's ad** (what competitors shout daily — every time the
   customer sees it is a borrowable trigger) and, for low-frequency businesses, **the adjacent daily moment**.
4. **Candidate phrases (5–7)**, preferring wording already in the material. Test each on three conditions:
   **sayable** (short, new, repeatable — ideally 2–5 words) · **bound to a high-frequency moment** · **when others
   use it, they think of you** (you're first, or you say it most). Only the first = a slogan; all three = a
   phrase. List **rejected candidates with the reason**: generic marketing term already crowded · a sentence, not
   a phrase · recognizability only (style, look — "recognized when seen", not "recalled when not seen") ·
   disconnected from what's sold. Product-anchored phrases look like a feature + a moment; method-anchored ones
   name the method; person-anchored ones are a trait proven by behaviour, content by content.
5. **Pick ONE**, with reasons: how frequent the moment is (best: the enemy advertises it for you) · how it
   connects to the entry and main offer · whether every piece of content can carry it.
6. **Four layers filled in.** Slogan rules: says the category · carries an enemy or contrast · rhythmic,
   ~6–12 words · easy to repeat correctly · contains the phrase. Give 1 recommended + 3–4 alternates, each
   labelled for where it fits (bio = shortest, opener = sharpest contrast, ending = with a call to action).
   Closing line: one sentence on what the entry offer gives and what the main offer gives, low to high, no hard sell.
7. **Put it to work.** 3 openers that carry the phrase (stories and numbers **only from the material**); a
   series plan of 20–30 pieces each carrying the phrase; and the rule: **run one phrase for 20–30 pieces
   before judging it** — don't swap it after one quiet week.
8. **Check before delivering.** Run `node <money-content skill dir>/scripts/check_draft.mjs --text "<slogans + openers + closing line>"`.
   Any `unquoted-hearsay` ("cafe owners tell me…" without their actual words in quotes) or unsourced claim means
   rewrite that line using a real quote from the material, or drop it. Never present hearsay the user didn't give.

## Output

```markdown
# One-phrase positioning · {business}
## Material used / missing          ← what was read, how much; items marked "inference"
## Profile                          ← what the sale rests on
## Real differences                 ← 3, each with source tag + quoted evidence; the contrast line
## Problem moments                  ← table: moment | frequent | concrete | emotional | close to money
## Candidates                       ← table: phrase | moment | 3-condition test | verdict (+ rejected with reasons)
## The phrase                       ← ONE, with the reasons
## Four layers                      ← trigger | phrase | slogan (1 + alternates, by placement) | closing line
## Put it to work                   ← 3 openers · series plan · the 20–30 piece rule
```

Sell-real applies throughout (`../../money/references/contracts/sell-real.md`): every number, story and
testimonial in openers or slogans must come from the material; missing proof becomes `[TODO: …]`.
