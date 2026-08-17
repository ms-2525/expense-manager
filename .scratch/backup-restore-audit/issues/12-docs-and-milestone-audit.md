# 12 — Docs + full milestone audit

**What to build:** Documentation matches what shipped, then a **full** logic + UI pass of backup, restore, chained attachments, and Excel as a non-coder would use them. Fix small gaps here; reopen the owning ticket only if a fix is huge.

**Blocked by:** 01 — After restore, live chrome matches the books; 03 — Restore rejects corrupt / orphan backups; 04 — After Create backup, offer attachments zip; 05 — After Restore, offer attachments zip

**Status:** implemented

**Priority:** Release gate

**Spec:** parent `spec.md` (all stories)

## Acceptance criteria

- [x] `docs/IMPLEMENTATION.md` §5.4 / §5.4b / §5.4a match shipped behaviour (chained zip offers, PIN/SMS/card refresh, orphan reject, archive default, Excel add-only + same-file links + symbols + masters txn + 150 + empty export)
- [x] `docs/UI.md` Backup hub note if the offer dialog is a lasting pattern
- [x] `AI_LEDGER.md` only if a new shared helper / hook belongs in the catalog
- [x] `npm test` and `npm run typecheck` green
- [x] Logic + UI checklists below signed off
- [x] Five-step owner demo written at the bottom of this file

## After implementation — Logic audit (required)

- [x] Create backup → share → photos present → zip offer → zip share
- [x] Create backup with no photos → no zip offer
- [x] Restore good file → replace → PIN does not trap → zip offer if records → rematch
- [x] Restore skip zip → Done Home → books match backup; photos missing until later
- [x] Restore bad/orphan file → books unchanged
- [x] Old backup without archive column restores
- [x] Excel: symbol amount; same file twice duplicates (copy warned); same-file link; masters rollback
- [x] Attachments card Backup / Restore / All still work

**Notes:**
Verified in tests + code path review (device share sheets not run in this session). Formats stay split. Create offer uses present **files**; restore offer uses attachment **records**. Chrome refresh + horizon reset after restore. Integrity refuses orphans before DELETE; FK check still runs in the txn. Excel add-only, same-file T-id map, currency strip, masters one txn.

## After implementation — UI audit (required)

- [x] Offers are WarningDialog; no system Alert; no extra Settings hop
- [x] Restore still has red replace banner + Replace confirm
- [x] Success / preview counts readable
- [x] Excel wizard still pick → errors/preview → confirm
- [x] Tokens only; no new colour system

**Notes:**
Create/Restore zip offers + overwrite confirm are WarningDialog. Restore preview still has the red replace banner + Replace all data confirm. Success counts + AttachmentsZipTip stay. Excel wizard steps unchanged.

## How to demo (owner — fill when done)

1. **Create books + photos:** Settings → Backup & Restore → Full backup → Create & share. After the books file shares, if this phone has receipt files you should be asked “Also save the photos?” Tap **Share attachments zip** (one tap). Tap **Not now** on a second run if you only want the books file.
2. **Restore safely:** On a device with a PIN, restore a good `.embackup`. After Replace, you should land on Restore complete **without** a PIN keypad. If the backup had attachment records, you are asked to restore the zip now. Skip, tap **Done**, check Home — books match the backup. Photos stay missing until you restore the zip later from Attachments.
3. **Broken file stays put:** Pick a damaged / hand-edited backup (or a file with a transaction that points at a missing account). You should see “Cannot restore” / “ledger was not changed.” Your current books stay.
4. **Excel is add, not restore:** Import a file with `₹1,234.50`. Confirm says these rows are **added**. Import the same file again — money doubles. An export’s child→parent T-id should still link on an empty phone. Import masters: one fail rolls the whole import back.
5. **Empty lists + Attachments card:** Excel hub should say **150** rows per master sheet. Export with 0 transactions: Include masters **off** = empty; **on** still shares. Attachments → Backup / Restore / All still work; Restore asks before overwriting photos that are already on the phone.
