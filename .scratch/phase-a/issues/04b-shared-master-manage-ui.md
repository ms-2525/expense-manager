# 04b — Shared Settings manage UI (tags / payees / payment modes)

**PRD:** supports A3 / §12.9–12.10 / §28 manage lists  
**Blocked by:** 04a — Master icon write boundary + simple-master storage DRY  
**Status:** implemented  
**Canonical:** PRD v4.17 + clean-maintainable-code audit  
**Why before 05:** 05 deep-links “Manage” into these screens and will mirror the same chrome patterns.

## What to build

Tags, payees, and payment modes Settings screens remain fully usable:

- Drag reorder, A→Z / Z→A, add, edit name (± icon where product has icons), delete with quantified **WarningDialog**
- Same empty/error/busy honesty as today
- Copy and labels stay entity-specific (e.g. “Add payee” vs “Add tag”)

Implementation is **one config-driven manage flow** (shared list + editor + delete warning orchestration) driven by per-entity config, not three near-identical screen files.

Demoable: open each of the three tiles from Settings → Masters; full CRUD + order works; screens feel identical in chrome, different only in wording and whether icon is shown.

## Acceptance criteria

- [x] Tags, payees, and payment modes all use the **shared manage flow** (list + toolbar + editor modal + delete warning)
- [x] Product copy stays correct per entity (titles, placeholders, delete messages, impact lines)
- [x] Icon field only where the product already has icons (payees, payment modes); tags stay name-only
- [x] Drag reorder + A→Z / Z→A still persist and re-read from storage
- [x] Save / delete failures still use in-app notice (not silent swallow)
- [x] No user-visible regression vs post-04 masters behaviour
- [x] `npm test` and `npm run typecheck` pass
- [x] `docs/IMPLEMENTATION.md` updated if manage-list architecture is described

## Out of scope

- Categories filter / kind / system Others (stays on its own screen)
- Subcategories grouping (04c)
- New master types or Account-wise scope (06)
