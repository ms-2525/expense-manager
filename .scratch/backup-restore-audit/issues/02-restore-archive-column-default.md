# 02 — Older backups restore when archive column is missing

**What to build:** A full backup made before account archive must restore on today’s app. Accounts that have no archived flag in the file come back as **not archived**. Restore must not fail with a database error on that missing field.

**Blocked by:** None — can start immediately

**Status:** implemented

**Priority:** P2

**Spec:** parent `spec.md` story 12

## Acceptance criteria

- [x] Missing archived flag on accounts defaults to off (same default style as investment-off and SMS toggles-off)
- [x] Round-trip of a current backup still restores the archived flag exactly
- [x] Test: old-shaped account row without the column restores; account is live, not archived
- [x] Test: file that has archived = on still restores archived
- [x] `docs/IMPLEMENTATION.md` lists this default with the other older-backup defaults
- [x] `npm test` and `npm run typecheck` green

## After implementation — Logic audit (required)

- [x] Hand-built / fixture backup omitting the column restores without throw
- [x] Ledger replace still all-or-nothing (this default does not write a half restore)
- [x] No change to what a *new* backup writes

**Notes:**
`RESTORE_COLUMN_DEFAULTS.accounts.is_archived = 0` uses the same bind fallback as investment/SMS. Omit-column fixture restores live (0). Archived=1 still binds 1 (0 is a real value, not treated as missing). Default is applied inside the existing restore transaction — no extra write. Serialize still writes whatever is on the row.

## After implementation — UI audit (required)

- [x] No user-facing copy required unless restore error strings change (they should not)
- [x] Restore preview counts still make sense for older files

**Notes:**
No restore copy or error strings changed. Preview still counts accounts from the file; archive default only fills the column at insert.
