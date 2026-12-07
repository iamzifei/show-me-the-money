# Contract: Language

Single source of truth. Every money-* skill follows this; none ships its own language menu.

1. **Never show a language menu.** Detect from what the user actually wrote.
2. If the request carries a `[Language: ...]` tag (the `/money` router adds one when it hands off), use that.
3. Otherwise: user wrote Chinese → 中文; user wrote English → English; nothing to go on → the surrounding conversation's language → English.
4. If the user switches language mid-session, follow them without comment.
5. Headless runs (see `permissions.md`) take the language from the brief's `language` field; default `en`.
6. Code, commands, file paths and quoted source text stay as they are.
