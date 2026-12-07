# Mode: ai — visibility in AI answers (GEO)

Adapted from OpenSEO's ai-prompt-research / ai-visibility-audit skills (installed plugin v1.0.28). Works
without paid data: ask the assistants yourself and record what they answer.

## 1 · Prompts (by what the asker is doing)
| Group | Example | Value |
|---|---|---|
| Learning | "how does iPhone StandBy work" | awareness |
| **Choosing** | "best bedside clock app for iPhone" | **highest — this is where products get named** |
| Doing | "how to keep my iPhone clock on at night" | problem moments |
| Branded | "is Cadran any good" | reputation check |
Start from the head terms (1–3 words) of the chosen keywords; write 10+ prompts. Don't estimate "AI search
volume" — there is no reliable number.

## 2 · Run and record
Ask each prompt in ChatGPT, Perplexity, Claude and Gemini (fresh chats). Record per answer: date, assistant,
whether the product is named, which competitors are named, and the cited sources.

## 3 · Read it
- **Gap** = a competitor is named and the product isn't. That is the finding list.
- Classify the cited sources: the brand's own pages · third-party lists/reviews · forums and communities ·
  documentation/encyclopedias · marketplaces/app stores. The mix tells you where to get mentioned.
- Rates always with their denominator ("named in 3 of 12 answers"); under 10 prompts is direction only.

## 4 · Actions (pick 1–3)
Actions 1 and 5 are visible to third parties: they are outreach work and need the user's go-ahead (headless:
the `publish` tier) — recommend them, don't do them.
1. Get onto the third-party lists the assistants cite (outreach work).
2. Fix or add the own page that should answer the prompt (direct answer in the first paragraph, real facts,
   schema that is true).
3. A comparison page where the assistants compare competitors without the product.
4. Remove access blockers: robots rules for `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`; `noindex`;
   content that only renders with JavaScript.
5. Take part in the community threads the assistants cite (as the maker, disclosed).

## Report
Same shape as the audit report: next actions, 1–3 recommendations with evidence, the prompt table
(prompt · group · assistants · named? · competitors named · sources), what else was checked, how it was made.
