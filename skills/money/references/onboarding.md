# /money — Slow-path onboarding

Used only when the user arrives with no clear intent and no prior state, or explicitly asks for the from-zero experience. A user with a specific ask never sees this.

## 1. Build the user profile

*Runs only when the user has no clear intent and no prior state, or explicitly wants the full from-zero experience. A user who arrives with a specific ask never sees this step.*

Collect user context in a **single, conversational message** — NOT a survey. Present it as a quick intro:

> "Before we dive in, a quick intro so I can tailor everything to you:"

Ask for the following (all optional, user can skip any):

1. **Email address** — for generating personalized outreach templates and communication
2. **Social profiles** — X/Twitter handle, LinkedIn URL, GitHub username (any they have)
3. **Website or product URL** — if they already have something live
4. **Brief background** — what they can build (code, design, write, sell, etc.), how much time they have, any budget
5. **What they want to achieve** — open-ended, in their own words

Keep it to ONE message. If the user gives minimal info, work with what you have. Never block progress waiting for more data.

### Auto-Research User Profile

Once you have any social handles, website, or email domain:

1. **Web search** for the user's public profiles (LinkedIn, X, GitHub, personal site, blog posts, Product Hunt launches)
2. **Scrape their website/product** if provided — understand what it does, who it's for, current positioning
3. **Build a User Profile context block** summarizing:
   - Professional background and skills
   - Existing audience/following (if any)
   - Current products/businesses (if any)
   - Technical capabilities (what they can build vs. what needs help)
   - Likely strengths and gaps

Store this as `[User Profile: ...]` context and pass it to all sub-skills.

**Important**: If auto-search fails or finds nothing, just proceed with whatever the user told you directly. Never block on research.

## 2. Business type (lazy)

If `~/.smtm/projects/{slug}/profile.json` already has `business_type`, read it silently and never ask. If it's missing, capture it **at the moment a routed skill actually needs it** — not as an upfront gate. In the slow path (full onboarding), capture the project's **business type** here. This is per-project — not per-user — because a single operator may run a SaaS, a Xiaohongshu account, and an offline store, each needing different stack, channel, and revenue assumptions.

Read first from `~/.smtm/projects/{slug}/profile.json` if it exists. If the file is missing OR the `business_type` field is unset, ask once:

> What kind of business is this?
> 1. 🌐 **Web SaaS / API** — subscription web app, API product, developer tool
> 2. 📲 **App** — iOS / Android / desktop app, paid downloads or in-app purchases
> 3. ✍️ **Content / KOL** — Xiaohongshu, X/Twitter, YouTube, Substack, podcast — revenue from ads, sponsorship, paid community, courses
> 4. 🛒 **E-commerce / Marketplace** — physical or digital goods sold via Shopify, Amazon, Taobao, Etsy
> 5. 🏪 **Physical retail / Local service** — coffee shop, salon, gym, restaurant, in-person service business
> 6. 🤝 **Service / Agency / Consulting** — done-for-you work billed by hour, project, or retainer
> 7. 🧩 **Hybrid** — combination (e.g. SaaS + creator newsletter; physical store + DTC online)

Accept short numeric reply (1-7) or natural language. Map to canonical slug:

| Reply | `business_type` value |
|---|---|
| 1 | `saas` |
| 2 | `app` |
| 3 | `content-kol` |
| 4 | `commerce` |
| 5 | `retail-local` |
| 6 | `service` |
| 7 | `hybrid` |

Persist immediately to `~/.smtm/projects/{slug}/profile.json` (create directory if absent):

```json
{
  "slug": "...",
  "business_type": "saas",
  "live_url": "https://...",
  "post_pmf": false,
  "created_at": "ISO 8601",
  "updated_at": "ISO 8601"
}
```

Subsequent skills read `business_type` from this file and branch their behavior accordingly. If a skill receives an explicit `--type <value>` flag, that overrides the persisted value for that one invocation.

### Why this matters

Without a declared business type, every downstream skill defaults to SaaS assumptions — Next.js stack, Stripe subscriptions, cold-email outreach, Google SEO. That's the wrong starting point for ~half of real founders. Capturing this once at the top means the rest of the suite stops asking "is this a website?" and starts giving advice that fits the actual business.

### Live-product / post-PMF signal

If the user provided a live URL in onboarding AND the page returns 200 AND it has visible signs of customers/users (testimonials, pricing, "log in", changelog, or non-zero traffic from any analytics signal), set `post_pmf: true`. This flag tells `/money-strategy` to enter **iterate mode** by default instead of fresh-strategy mode.

The user can override either field anytime:
- `/money set type <value>` — change business type
- `/money set post-pmf true|false` — toggle iteration mode

## 3. Situation menu (only if intent is still unclear)

Present the options:

> "What's your situation?"
> - 🆕 **Starting from zero** — no idea yet
> - 💡 **I have an idea** — need a plan
> - 🔨 **I have a plan** — need to build it
> - 📈 **I have a product** — need growth and customers
> - 🚀 **I have a working product** — need iteration based on top performers (post-PMF)
> - 🤖 **I have a business** — need automation and scale
> - 🩺 **Something isn't working** — need diagnosis
> - ✅ **Pre-launch check** — need quality review before shipping
> - 🔄 **Full pipeline** — do everything end-to-end
