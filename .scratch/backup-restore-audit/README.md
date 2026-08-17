# Backup / restore / Excel audit + chained attachments

**Status:** implemented (01–12)  
**Date:** 2026-08-16  
**Spec:** `spec.md`  
**Tickets:** `issues/` (implement in number order)

Source: `backup_restore_audit_prompt.md` analysis of WM$G + owner P1: after Create / Restore full backup, offer attachments zip in one tap when attachments exist.

## Implement in this order

Work the frontier: start at **01**. A ticket whose blockers are done can start. For this set the safe linear path is **01 → 12**.

| # | Title | Priority | Blocked by |
|---|---|---|---|
| 01 | After restore, live chrome matches the books | P1 | None |
| 02 | Older backups restore when archive column is missing | P2 | None |
| 03 | Restore rejects corrupt / orphan backups | P1 | None |
| 04 | After Create backup, offer attachments zip | P1 (new) | None |
| 05 | After Restore, offer attachments zip | P1 (new) | 04 |
| 06 | Excel amounts accept currency symbols | P2 | None |
| 07 | Masters import is all-or-nothing | P2 | None |
| 08 | Excel links resolve export T-ids in the same file | P2 | None |
| 09 | Excel confirm says add, not replace | P2 | None |
| 10 | Picker + copy polish | P3 | 04, 05 |
| 11 | Excel empty export + hub row cap | P3 | None |
| 12 | Docs + full milestone audit | — | 01, 03, 04, 05 |

## Rule for every ticket

Before marking a ticket done, the agent **must**:

1. Run `npm test` and `npm run typecheck` for the slice.
2. Fill **Logic audit** and **UI audit** on that ticket file (checkboxes + short notes).
3. Update `docs/IMPLEMENTATION.md` if the user can see a behaviour change.

Do not start the next ticket until the current ticket’s audits are written.

## Out of scope (do not build)

- Merging `.embackup` and the attachments zip into one file
- CSV import/export
- Excel fingerprint / skip-duplicates engine
- Changing Excel from add-rows into a full-replace backup
- Online / cloud backup
