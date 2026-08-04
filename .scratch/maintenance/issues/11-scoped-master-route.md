# 11 — Unified scope-gated master route

**What to build:** Tags, payees, payment modes, and cashback rates settings screens work identically in Global and Account-wise scope (including account picker). Four copy-paste route shells become one parameterized screen.

**Blocked by:** 03 — Move presentation out of domain

**Status:** ready-for-agent

- [ ] Single scoped-master screen accepts master type + manage config factory
- [ ] Existing four routes delegate to shared screen (or redirect) — same URLs/bookmarks work
- [ ] Loading, error, account-picker, and manage-list flows unchanged on device
- [ ] `npm test` and `npm run typecheck` pass
