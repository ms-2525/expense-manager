# 05 — Missing-file state

**What to build:** When an attachment **record** exists but **bytes** are missing, the strip shows a broken/missing placeholder; tap opens fullscreen **File not found** with **text only** — if the user has an attachments backup, restore it from Settings → Backup & Restore → Attachments. No Share / Open / Delete / deep-link button.

**Blocked by:** 02 — Attach on Add/Edit form; 03 — Fullscreen viewer

**Status:** ready-for-agent

**Canonical:** `PRD/PRD-attachments.md` v1.3 · prototype File not found · `docs/UI.md` · clean-maintainable-code

- [ ] Missing state detectable and shown on form/detail strip
- [ ] Fullscreen: title + message only (Settings restore hint); no navigation CTA
- [ ] Share / Open / Delete unavailable for missing
- [ ] Verifiable without ticket 15 (e.g. delete bytes under a record in tests / debug)
- [ ] Copy and chrome match soft warning language already used in app (amber tips / danger soft) without inventing new alert skins
- [ ] `docs/IMPLEMENTATION.md` updated
