# 04c — Subcategories manage reuses shared list/editor primitives

**PRD:** supports A3 / §12.7 category-specific subcategories / §12.9 order  
**Blocked by:** 04b — Shared Settings manage UI (tags / payees / payment modes)  
**Status:** implemented  
**Canonical:** PRD v4.17 + clean-maintainable-code audit  
**Why before 05:** Transaction form filters subs by category and will deep-link to manage; a second write-chain/editor stack is debt 05 will amplify.

## What to build

Subcategories Settings still:

- Groups rows under parent categories (order matches Categories)
- Supports kind filter, add/edit with parent picker, icon, delete with txn impact warning
- Reorders **within** a parent; A→Z / Z→A within parent (or current product rule)
- Scrolls / highlights a parent when opened with `categoryId` from Categories

But load / reorder coalescing / save / delete / busy-error no longer reinvent a parallel stack — they reuse the shared manage primitives from **04b** (and list hook patterns already used by other masters). Grouping and scroll-into-view remain the only local special cases.

Demoable: full subcategories UX on device matches today’s product rules with thinner, shared machinery.

## Acceptance criteria

- [x] Subcategories still category-specific; Others still cannot gain subs
- [x] Grouped UI + scroll/highlight from Categories `categoryId` still work
- [x] Create / edit / delete / drag / A→Z use shared primitives (no third independent write-chain + editor copy)
- [x] Delete still nulls subcategory on linked transactions (when any exist) with clear warning copy
- [x] Parent change on edit still enforces same-kind category rules
- [x] No user-visible regression vs post-04 subcategories behaviour
- [x] `npm test` and `npm run typecheck` pass
- [x] `docs/IMPLEMENTATION.md` updated if subcategories manage architecture is described

## Out of scope

- Individual (per-account) master scope (06)
- Transaction form subcategory picker (05)
