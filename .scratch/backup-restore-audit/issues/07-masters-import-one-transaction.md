# 07 — Masters import is all-or-nothing

**What to build:** Import masters already validates the whole file first. The write must also be **one** database transaction: if creating the last subcategory fails, none of the new categories/modes from that import stay. Same story as transaction import.

**Blocked by:** None — can start immediately

**Status:** implemented

**Priority:** P2

**Spec:** parent `spec.md` stories 36–37

## Acceptance criteria

- [x] Commit of validated master creates is one transaction (rollback on throw)
- [x] Existing “create missing only / never update existing / icon on create only” unchanged
- [x] Account-wise sheets with data still fail at validate (no write)
- [x] Test: injected failure after the first create leaves zero new masters
- [x] UI still says entire file blocked on validate errors; commit failure notice says nothing was saved
- [x] `npm test` and `npm run typecheck` green

## After implementation — Logic audit (required)

- [x] Happy path still creates in category-then-others-then-subcategory order
- [x] Mid-fail leaves lists as they were
- [x] Paint/invalidation after a successful commit still happens once, not half-updated

**Notes:**
All create* calls (categories → modes/payees/tags/rates → subcategories) now run inside `withDbTransaction`. Injected subcategory throw rolls back the earlier category create at the commit seam. Create-missing-only and validate-before-write unchanged. Individual create* still invalidate paints after each insert; a rollback leaves caches empty so the next read rebuilds from the previous lists.

## After implementation — UI audit (required)

- [x] Wizard steps unchanged (pick → errors/preview → confirm → success)
- [x] Success counts still match what was created

**Notes:**
Wizard unchanged. Existing “Nothing was saved. Please try again.” on commit failure. Success still uses `commitMastersImport` return counts.
