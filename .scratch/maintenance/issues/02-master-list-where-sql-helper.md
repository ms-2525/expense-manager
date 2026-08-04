# 02 — Shared master list WHERE helper

**What to build:** Global vs Account-wise master filtering uses one SQL helper everywhere — no duplicated `account_id IS NULL` / per-account predicates across master list queries.

**Blocked by:** 01 — Jest Reanimated test seam

**Status:** done

- [x] Shared `masterListWhere` (or equivalent) returns SQL fragment + params for Global and Account-wise scope
- [x] Used by simple masters, categories, and cashback rates list paths
- [x] Category `kind` filter stays local to categories (not forced into generic helper)
- [x] Existing master and scope tests pass with no query behaviour change
- [x] `npm test` and `npm run typecheck` pass
