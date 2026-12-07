# Mode: dependency — who can change your business without asking

Adapted from the author's dependency method. Delivery side: who you need in order to build, deliver and get
paid. One test: **can they change your business without negotiating with you?**

## Five kinds (ordered by how deadly, not how common)

1. **Distribution** — marketplaces, app stores, ad platforms, the partner who sends you customers. Deadliest,
   usually mistaken for a "partner": they hold the customer relationship, the rules and the fee — and change
   them without notice or appeal (algorithm change → traffic gone; fee 5% → 8%; category rules → can't sell).
2. **Place and licence** — hosting region/terms, domain, app-store developer account, office or store lease,
   licences, exclusive rights. Silent until it isn't; no buffer when it hits. Tied to money you spent
   specifically for them (custom integration, fit-out) — the more you spent, the less you can leave, and they know it.
3. **Key people** — the one engineer, the contractor who knows the system, the salesperson who holds the
   clients. Test: if they didn't show up tomorrow, would the business still run? Designing this dependency out
   (writing the method down so a second person can run it) is what makes growth possible — say it that way,
   not as "guarding against staff".
4. **Supply** — upstream APIs, models, data providers, contractors, manufacturers. Split *generic* (anyone can
   supply — low risk, keep a second one) from *exclusive/customized* (only they can, often after you invested
   for them — high risk).
5. **Settlement** — payment processor, payout account, platform-collected revenue, payment terms. Doesn't stop
   production, stops survival: work continues, money doesn't arrive. For cash-tight businesses, the most lethal.

## Axioms

1. **The test is unilateral change, not importance** — they can reprice, change rules, change the split or
   terminate without negotiation → dependency. Contract-bound, change by mutual agreement → partnership. This
   is what keeps the list short enough to use.
2. **No switching cost + switching time = not assessed.** Each high-risk item needs both (money/effort to
   switch; time from deciding to fully switched). Can't give them → mark **unassessed**, never "manageable".
   "Should be fine" is explicitly rejected.
3. **What you invested specifically for them is why you can't leave** (asset specificity / hold-up,
   Williamson). The danger point isn't signing, it's after you've invested deeply — which is why partners get
   tougher the more you've built on them. Before investing specifically, ask whether it's portable; prefer
   portable (own customer contacts, own brand, generic tooling).
4. **A backup you never use still pays** — it is your ability to say no. Count it as insurance, not waste.
   With no alternative, every negotiation is theatre.
5. **Silence is this risk's normal state.** "It's always been fine" proves nothing; only scheduled checks do.

## Phases (stop only where the next phase needs the user — see SKILL.md rule 3)

**0 · List.** Walk the chain: build → deliver → get paid. For each party ask "can they change rules, raise
prices or stop serving you without asking?" Yes → on the list, sorted into the five kinds. Prompt for the
kinds people forget (distribution, account/licence, key people, settlement) — don't wait for them to recall.

**1 · Assess each (compute).** Coverage (share of the business it touches) · switching cost · switching time
(ask "last time you switched something similar, how long did it really take?" — estimates run short) ·
backup (ready now / must find / none) · specific investment (worth anything elsewhere?).

**2 · Grade.**

| Grade | Rule | Action |
|---|---|---|
| 🔴 Fatal | covers most of the business + no backup + switching time longer than you can survive without it | prepare Plan B now |
| 🟠 Severe | covers most + backup exists but switching hurts | keep the backup warm |
| 🟡 Bearable | limited coverage, or cheap to switch | log it, re-check on schedule |
| ⬜ Unassessed | no switching cost or time | never upgrade to "manageable" |

"Switching time longer than you can survive" is the key clause: a 3-month migration against 1 month of
runway is fatal regardless of how friendly they are.

**3 · Playbook per kind.** Distribution → own the customer relationship (contacts, direct repeat purchase).
Place/licence → put every renewal and expiry date in a calendar 6 months ahead; negotiate renewal terms before
big specific investments. Key people → turn "depends on this person" into "depends on a written method"; pay
them properly. Supply → second source for generic; for exclusive, a long-term price lock or a prepared
alternative (for APIs: an abstraction layer + a tested fallback provider). Settlement → **a second way to get
paid** (often quick to set up — but give the user's own estimate, not this general pattern).

**Every row of the register carries a switching cost and a switching time in the user's numbers, or the literal
word `unassessed` plus the one question that would get the number.** Never fill these from general knowledge
("usually days"); a general pattern may be mentioned only as *general pattern, not your number*.

Register format (mandatory columns, one row per dependency):

| Kind | Party (role) | Can change terms unilaterally? | Coverage | Switching cost | Switching time | Backup | Grade | First step |
|---|---|---|---|---|---|---|---|---|

`Switching cost` / `Switching time` = the user's numbers or `unassessed — ask: <question>`. `First step` is filled for
every 🔴/🟠/⬜ row (for ⬜: the step that would produce the missing number).

**4 · Report** with: one-line verdict (the most dangerous item and why) · register (kind, party by role,
coverage, switching cost, switching time, backup, grade) · 🔴 items with first step and deadline · **expiry
calendar** (leases, licences, contracts, exclusive rights, card/account renewals — the only risk dates you can
know in advance) · unassessed list ("unknown", not "no risk").

## Never
- Treat every important partner as a dependency (axiom 1). Accept "should be fine" (axiom 2).
- Use "it's always been fine" as evidence (axiom 5).
- Suggest probing or confronting a partner — this checkup is for the founder's own clarity.
- Contact any supplier, platform or landlord. Name them in written reports (use roles).
