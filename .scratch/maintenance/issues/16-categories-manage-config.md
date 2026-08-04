# 16 — Scope-aware categories manage config

**What to build:** Categories settings work in Global and Account-wise scope with the same CRUD, reorder, A→Z, kind filter, Others protection, and subcategory navigation as today — but through a shared manage config pattern like tags/payees.

**Blocked by:** 11 — Unified scope-gated master route

**Status:** ready-for-agent

- [ ] Categories manage config factory (scope-aware list/create/update/reorder/delete)
- [ ] Categories route is a thin shell like tags/payees routes
- [ ] Category-specific behaviour preserved: kind filter, Others guard, subcategory counts
- [ ] Global and Individual flows verified on device
- [ ] `npm test` and `npm run typecheck` pass
