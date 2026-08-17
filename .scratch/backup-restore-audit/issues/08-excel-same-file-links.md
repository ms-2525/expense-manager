# 08 — Excel links resolve export T-ids in the same file

**What to build:** A single **Linked Transaction Id** may point at a T-id that exists **on this device** (today) **or** as **Transaction Id** on another row in this same sheet (an export). The new rows still get **new** T-ids. A T-id that exists in neither place still fails the whole file. Parent rows that list several T-ids still import with no link.

**Blocked by:** None — can start immediately

**Status:** implemented

**Priority:** P2

**Spec:** parent `spec.md` stories 32–35

## Acceptance criteria

- [x] Official template without a Transaction Id column still imports (links only to existing device T-ids)
- [x] If Transaction Id is present, it is a file-local map only — never stored as the new display id
- [x] Single link: device T-id wins if both device and file have it; else file row; else error
- [x] Several T-ids in the cell → no link, no error (today’s parent-export rule)
- [x] Preview can still show the row; confirm writes the resolved link
- [x] Tests: same-file parent/child export shape validates; unknown T-id still fails; template without Transaction Id unchanged
- [x] Import rules / preview copy mention export files can keep a single link
- [x] `docs/IMPLEMENTATION.md` updated
- [x] `npm test` and `npm run typecheck` green

## After implementation — Logic audit (required)

- [x] Export from phone A → import on empty phone B: single child→parent link survives
- [x] Re-import on phone A: child can still attach to the **existing** T-id (device wins)
- [x] Multi-id parent cell does not invent a link
- [x] New T-ids are still sequential on this device

**Notes:**
Validate first-pass collects export `Transaction Id` values. A single link resolves device T-id first, else a file T-id, else error. Multi-id cells still import with no link. Commit assigns new sequential T-ids, then a second UPDATE attaches file-local links to the newly inserted parent uuid — file T-id is never stored as display id.

## After implementation — UI audit (required)

- [x] Preview list still uses ledger cards
- [x] Errors still show Excel row + column name
- [x] No extra columns required on the download template

**Notes:**
Preview cards unchanged. Error column is still “Linked Transaction Id”. Template still omits Transaction Id (`FORBIDDEN_IMPORT_HEADERS`). Pick rules mention export T-ids.
