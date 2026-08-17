# 03 — Restore rejects corrupt / orphan backups

**What to build:** Restore already refuses bad JSON and newer-app files. It must also refuse a file that would install a **broken ledger** (for example a transaction whose account is not in the file). The current books stay. The user sees the same style of error as today’s “Cannot restore” / “Restore failed — ledger not changed.”

**Blocked by:** None — can start immediately

**Status:** implemented

**Priority:** P1

**Spec:** parent `spec.md` stories 9–11

## Acceptance criteria

- [x] File still must parse as the known backup shape and pass the existing version gate
- [x] File without a user profile is refused before replace
- [x] After the write attempt, a foreign-key / orphan check runs; any hit rolls back
- [x] UI on that failure: ledger unchanged; warning/notice, not a crash
- [x] A good app-made backup still restores (round-trip tests stay green)
- [x] Test: transactions row pointing at a missing account → restore throws/fails; pre-restore rows still present in the test store
- [x] Do **not** turn foreign keys on *inside* the open write in a way SQLite will ignore; keep the existing “pragma in autocommit” rule
- [x] `docs/IMPLEMENTATION.md` says restore is replace-or-nothing including orphan reject
- [x] `npm test` and `npm run typecheck` green

## After implementation — Logic audit (required)

- [x] Truncated / hand-edited file with orphans does not keep the new rows
- [x] Valid backup with linked transactions, tags, notes, recurring still restores
- [x] Older backups that only omit known defaulted columns still restore (ticket 02)

**Notes:**
Integrity is checked on remapped tables **before DELETE** (`assertBackupReferentialIntegrity`) so a broken file never starts replace. After insert, still inside the txn, `PRAGMA foreign_key_check` runs; any hit throws and `withDbTransaction` ROLLBACK. FK pragma remains OFF/ON in autocommit only. Missing profile and orphan txn tests leave the pre-restore account. Round-trip (linked txn, tags, notes, recurring) and omit-`is_archived` tests stay green.

## After implementation — UI audit (required)

- [x] Error title/body readable for a non-coder
- [x] Preview is never shown as “success”
- [x] Replace confirm still required for good files
- [x] WarningDialog / useNoticeDialog only

**Notes:**
Pick-time `validateBackupForRestore` now includes profile + orphan checks → `Cannot restore` via `useNoticeDialog`; preview is not shown. Confirm-time `commitRestore` throw still uses existing `Restore failed` / “ledger was not changed.” Copy is plain. Replace confirm unchanged. No `Alert.alert`.
