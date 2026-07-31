# 04a — Master icon write boundary + simple-master storage DRY

**PRD:** supports A3 / §12 masters (no new product surface)  
**Blocked by:** None — can start immediately (04 Masters already implemented)  
**Status:** implemented  
**Canonical:** PRD v4.17 + clean-maintainable-code audit  
**Why before 05:** Transactions will write masters via pickers and deep-links; icon + CRUD paths must be single-source first.

## What to build

From the user’s perspective, **nothing new** on Settings — tags, payees, and payment modes still list, create, edit, reorder, A→Z, and delete as today.

Under the hood:

1. **Icon write boundary** — Any create/update of a master (or account) icon stores at most **one grapheme** (or null). Legacy Ionicons-style keys normalize the same way whether saved from Settings UI or any other caller. Multi-emoji paste cannot land in SQLite as multi-glyph junk.
2. **Simple-master storage DRY** — Tags, payees, and payment modes share one implementation path for list / get / create / update / reorder / alphabetical sort / unique-name mapping (entity-specific table names, max lengths, and delete cascades stay explicit where they differ).

Demoable / verifiable: existing master CRUD still works on device; storage tests cover shared path + icon normalize; no behaviour regression on those three lists.

## Acceptance criteria

- [x] Master/account icon writes always normalize to one grapheme or null at the **storage write** boundary (not only in UI)
- [x] Legacy Ionicons-style keys still map to the same emoji rules as today
- [x] Tags, payees, and payment modes CRUD + reorder + A→Z go through a **shared storage path** (not three full copy-pastes)
- [x] Unique-name failures still surface clear product messages for those entities
- [x] Entity-specific delete cascades unchanged (clear links / null FKs as today)
- [x] Automated tests cover shared create/update/reorder and icon normalize at write
- [x] `npm test` and `npm run typecheck` pass
- [x] `docs/IMPLEMENTATION.md` notes the shared path / icon boundary if as-built seams change

## Out of scope

- Rewriting Categories / Subcategories / Account types UI (later tickets)
- Changing product rules for delete impact warnings
- Ticket 05 transaction forms
