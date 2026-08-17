# 05 — After Restore, offer attachments zip

**What to build:** After a successful full restore, if the backup had attachment **records**, ask immediately whether to restore the attachments zip now. Confirm = one tap that opens the zip picker and runs the existing rematch. Skip = stay on Restore complete; Done still goes Home. A wrong zip must not undo the ledger.

**Blocked by:** 04 — After Create backup, offer attachments zip (shared offer + zip runner)

**Status:** implemented

**Priority:** P1 (new feature)

**Spec:** parent `spec.md` stories 13–19, 41

## Acceptance criteria

- [x] Ask appears on the success step when restored attachment record count > 0 (transactions + notes)
- [x] Zero records → current success screen, no ask
- [x] Confirm opens the zip picker immediately (no navigation to Attachments → Restore)
- [x] Import uses the existing rematch: reject-all if nothing matches; partial match writes matched and reports skipped
- [x] Reject-all / picker cancel / import error: ledger stays restored; user sees a notice and can try again or Done
- [x] Skip / Not now: no picker; Done still `replace` to Home
- [x] Reuses the same zip import runner as the Attachments Restore screen (no second matcher)
- [x] Existing tip that bytes are a separate zip can stay; it must not replace the ask
- [x] `docs/IMPLEMENTATION.md` updated
- [x] `npm test` and `npm run typecheck` green

## After implementation — Logic audit (required)

- [x] Restore backup with N attachment records → dialog → pick matching zip → files present on detail/All attachments
- [x] Restore backup with 0 records → no dialog
- [x] Wrong zip → reject-all message; accounts/transactions from the backup still there
- [x] Picker cancel is not “restore failed”

**Notes:**
Success step offers when `shouldOfferRestoreAttachmentsZip(counts.attachments)` (txn + note records). Confirm calls `pickAndImportAttachmentsZip` (same rematch as Attachments Restore). Cancel returns `{ status: 'cancelled' }` — no error. Reject-all / import throw after `commitRestore` — ledger stays. `AttachmentsZipTip` remains on the success screen.

## After implementation — UI audit (required)

- [x] Ask is immediate on success (dialog or equally obvious next step on that screen)
- [x] One confirm tap to picker
- [x] WarningDialog / notices only
- [x] Success counts still visible behind/after the dialog
- [x] Attachments Restore screen still works standalone

**Notes:**
Dialog opens with the success step. Confirm label “Choose attachments zip”. Done still `replace` Home and is disabled only while the zip import is busy. Standalone Attachments Restore now uses the same runner. Device picker not run this session.
