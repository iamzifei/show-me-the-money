# Contract: Verification levels and confirmation

## Report what was verified using exactly one of these levels

| Level | Wording to use | Meaning |
|---|---|---|
| V0 | "Written, not checked." | Output produced; nothing was run against it |
| V1 | "Structure checked." | Format/lint/schema checks passed; no real task was run |
| V2 | "Ran on a sample." | Executed on a test case or staging target and the result was read back |
| V3 | "Verified live." | Executed on the real target and the real effect was read back (URL loads, payment visible, email in SENT) |

Never use a higher level than the evidence supports. "Deployed" without reading the live URL back is V0.

## Confirmation rules (interactive)
1. Propose first, write second: a plan and the file writes it describes do not happen in the same turn
   when the change touches the user's code, money, or anything outward-facing.
2. "You decide" / "looks fine, go" about a *plan* is approval for that plan only — not for anything new
   added afterwards.
3. Distinguish **planned / recommended / actually used** when naming skills or tools. Reading a skill's
   instructions is not the same as having run it.

## Headless
The caller's permission tier (`permissions.md`) replaces interactive confirmation. The verification level is
reported in the result envelope's `verification` field.
