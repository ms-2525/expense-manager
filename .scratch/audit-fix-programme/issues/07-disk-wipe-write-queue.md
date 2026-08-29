# 07 — Disk, wipe, and write-queue hygiene

**What to build:** Deleting an account or bill tracker does not leave receipt/note photos on the phone with no row pointing at them. Switching masters Global ↔ Account-wise clears fast-paint caches so Home does not keep old category names. Forgot-PIN wipe also resets “group accounts by type” and card-reminder on/off + time. SMS detach (and the other smsHelper writes that skip the queue) go through the same write queue as every other save.

**Blocked by:** None — can start immediately.

**Status:** done (2026-08-28)

**Plan:** Task 5  
**Findings:** M1-01, M7-03, M1-02, M1-03, M1-04 (plus smsHelper queue skip from Module 9), M1-06

---

## Agent contract

**Gold:** Single-transaction delete — collect attachment keys, SQLite delete, **then** `purgeAttachmentBytesByKeys`. Tracker **note** delete already purges; **tracker delete** must copy that. `clearAllPaints()` after successful `convertMasterScope`. All writes: `runDbWrite`.

**Do not:** invent a second cache. Do not call `invalidatePaints*` from tracker payment writes (still `notifyBillTrackerBooksChanged`). Do not purge files **before** SQLite succeeds. Do not add a unique index on tracker payments.

---

## Files (this ticket only)

- `storage/local/accounts.ts` `deleteAccount` — collect **transaction** attachment keys (today it only collects note files). Purge after SQLite succeeds. `getAccountDeleteImpact` must filter by `user_id` (M1-06).
- `features/billTracker` storage `deleteBillTracker` — collect note attachment keys; purge after SQLite (CASCADE is not enough for disk).
- `storage/local/masterScopeConversion.ts` — `clearAllPaints()` on success (M1-02). Settings hub snapshot is part of that clear if it is a paint cache.
- `storage/local/wipeLocalData.ts` — reset group-by-type + reminder enabled/time; remove duplicated table name in the delete list (M1-03).
- `application/sms/transactions.ts` `detachSmsFromTransaction` → `storage/local` + `runDbWrite`. Same batch: fingerprint added/cancelled, watermark, keyword save, Hard-refresh clear-cancelled in `smsHelper.ts` currently skipping `runDbWrite`.
- Tests: purge keys; wipe SQL includes the three columns; detach uses `runDbWrite` (mock).
- Ledger §5.4: `convertMasterScope` on the paint-invalidation inventory. Tracker IDs.

---

## Acceptance criteria

- [x] Delete account with txn photos: files gone after success; All attachments does not keep ghosts
- [x] Delete tracker with note photos: files gone
- [x] Master-scope conversion: paints cleared (Home not stuck on old names until a random navigation)
- [x] Forgot-PIN wipe: grouping + reminder prefs reset
- [x] Detach SMS is not a raw `application/` write
- [x] Delete-impact count is per user
- [x] Tests + typecheck. Tracker updated

## Validation audit — Logic

- [x] Purge after SQLite success (same order as txn delete)
- [x] No second paint cache
- [x] smsHelper queue skips folded into this ticket (no second finding ID)

## Validation audit — UI

- [x] No Settings copy change unless wipe/scope already had a sentence that is now wrong
