# 04 — After Create backup, offer attachments zip

**What to build:** After **Create & share** of a `.embackup` finishes successfully, if this device has any receipt **files** on disk, ask immediately: also save the attachments zip? Confirm = one tap that builds and shares that zip (same zip as Settings → Attachments → Backup). Not now = stay on Create backup; books file already shared.

**Blocked by:** None — can start immediately

**Status:** implemented

**Priority:** P1 (new feature)

**Spec:** parent `spec.md` stories 1–7, 41

## Acceptance criteria

- [x] Offer appears only after a successful books share (or “file written” when share is unavailable)
- [x] Offer appears only when at least one attachment **file** is present (not merely a record)
- [x] Zero present files → no dialog, current Create screen unchanged
- [x] Confirm uses the existing zip export + system share (one implementation, also usable by the Attachments Backup screen — do not fork a second zip builder)
- [x] Zip failure shows an error; the `.embackup` already shared is kept
- [x] Not now / dismiss does not share a zip and does not delete the books file
- [x] Dialog is the shared WarningDialog (not system Alert, not a new route)
- [x] Copy says the books file is records only and this zip is the photos
- [x] Tiny helper or counts function decides “should offer” so the screen stays thin; tested
- [x] `docs/IMPLEMENTATION.md` + `docs/UI.md` (Backup hub note) updated
- [x] `npm test` and `npm run typecheck` green

## After implementation — Logic audit (required)

- [x] Create with photos → share books → dialog → confirm → zip share sheet
- [x] Create with no photos → no dialog
- [x] Records exist but files missing → no dialog (same as today’s “nothing to back up”)
- [x] Zip error does not claim the books backup failed

**Notes:**
Offer is gated on `shouldOfferCreateAttachmentsZip(presentFileCount)` after the `.embackup` write + share (or write-only when share is unavailable). Present count uses on-disk bytes, not records. Confirm calls `exportAndSharePresentAttachments` (same runner as Attachments Backup). Zip errors use a separate “books backup is still saved” notice. Not now only closes the dialog.

## After implementation — UI audit (required)

- [x] Dialog after share, not before
- [x] Primary = back up files; secondary = Not now
- [x] Tokens, type, WarningDialog match Backup & Restore
- [x] User does not land on the Attachments Backup screen
- [x] Attachments Backup screen still works standalone

**Notes:**
WarningDialog after share, confirm “Share attachments zip”, cancel “Not now”. No navigation to Attachments Backup. Standalone screen now uses the same runner. Device share-sheet not exercised in this session; logic is the existing `Sharing.shareAsync` path.
