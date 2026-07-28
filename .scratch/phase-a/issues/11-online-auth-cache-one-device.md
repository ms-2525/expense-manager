# 11 — Online auth + view-only offline cache + one active device

**What to build:** If mode is Online: email/password sign-up, login, logout, forgot password (Supabase). With network: full read/write to cloud + refresh local cache. Without network: **view-only** cache, clear banner, no mutating ops; **read-only export of cache allowed**. **v1 one active device** — if another device takes over, previous session is inactive and UI explains. Offline mode users never need Supabase day-to-day.

**Blocked by:** 01 — App shell + Offline/Online first choice + dark theme; 02 — Local database + money helpers; 05 — Transactions + running balances + transfers

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** mode adapter selects local vs cloud; offline online-mode blocks writes (unit/integration where practical).
- **You:** Choose Online at setup (or test project); sign up; add a txn online; enable airplane mode → can view, cannot add/edit/import; export cache still works; restore network → can edit again.

**Acceptance criteria**

- [ ] Supabase auth flows
- [ ] Postgres mirror of schema with RLS by user
- [ ] SQLite cache for view-only offline
- [ ] Banner + blocked mutations when Online without network
- [ ] One active device session policy + UI message
- [ ] Offline mode path unchanged (no forced cloud)
