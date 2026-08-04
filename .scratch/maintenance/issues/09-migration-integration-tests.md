# 09 — Migration integration tests and db hardening

**What to build:** Confidence that schema upgrades v4→v9 work on a fresh in-memory database before any v10 migration. Duplicate inline DDL in migration steps is reduced.

**Blocked by:** 02 — Shared master list WHERE helper

**Status:** ready-for-agent

- [ ] Integration tests open `:memory:` DB and assert key migrations (v4 rebuild, v7 scope CHECK, v9 partial indexes)
- [ ] v7 cashback DDL reuses schema create statements instead of duplicating inline CREATE
- [ ] `npm test` passes
- [ ] No change to on-device migration behaviour for existing installs
