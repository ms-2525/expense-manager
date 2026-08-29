# 08 — SMS one-save + Dismiss restore

**What to build:** Adding an expense from SMS cannot leave a posted transaction in the ledger **and** the same SMS still sitting as Add (two writes that can split). Dismiss that fails to save must bring the card back with an error. No confirm on Dismiss (Hard refresh is the undo).

**Blocked by:** None — ticket **06** is the navigate lock; this ticket is the **write**. Either order is fine.

**Status:** done

**Plan:** Task 6  
**Findings:** M9-01, M9-05

---

## Agent contract

**Gold:** one `runDbWrite` / `withDbTransaction` for create transaction **and** mark fingerprint `added`. Catch-up Accept is the idempotent-write gold, not a second SMS pipeline.

**Do not:** mark the SMS used in a second write after the expense commits. Do not add a Dismiss confirm. Do not change amount parse (`extractAmountMinor`). Do not `router.push` from the SMS listener.

---

## Files (this ticket only)

- `application/sms/transactions.ts` `saveSmsTransaction` — txn + fingerprint `added` in one transaction; failed fingerprint mark must not leave a posted expense with SMS still pending (rollback or equivalent)
- Inbox Dismiss (`SmsProvider` / inbox UI): optimistic hide OK; failed `upsertSmsFingerprintCancelled` restores the card and sets `syncError`
- Tests: second-step fail does not leave the split state; dismiss fail restores
- IMPLEMENTATION: SMS Add is one save. Ledger. Tracker: M9-01, M9-05

---

## Acceptance criteria

- [x] If fingerprint mark fails, the expense is not left posted with inbox still offering Add
- [x] Dismiss fail: card returns; error visible; no confirm dialog
- [x] Hard refresh still the undo for a **successful** Dismiss
- [x] Docs + tests + typecheck

## Validation audit — Logic

- [x] Single `runDbWrite` (or one `withDbTransaction` inside it)
  - `saveSmsTransaction` only calls `createTransaction` with `smsFingerprint`.
  - `upsertSmsFingerprintAddedInWrite` runs inside that function’s existing `runDbWrite` + `withDbTransaction` (unqueued so the write queue cannot deadlock).
  - Tests: `application/sms/__tests__/saveSmsTransaction.test.ts` (no second `upsertSmsFingerprintAdded`); `storage/local/__tests__/transactions.test.ts` (fingerprint mark inside the write; fingerprint fail → BEGIN + ROLLBACK, no COMMIT).
- [x] Amount still first currency chip ±24
  - `extractAmountMinor` / `domain/sms` parse were not edited this ticket. Existing `extractAmount` / `parseSms` tests still pass in the full suite.

## Validation audit — UI

- [x] Inbox copy still Dismiss / Dismiss all (not Cancel)
  - `SmsInboxRowActions` still uses `smsDismissLabel`. Dismiss-all dialog unchanged. No new confirm on single Dismiss.
- [x] No new dialog kit
  - Failed hide uses existing `syncError` + `SmsSyncErrorBanner`. Restore helpers live in `inboxCandidateState.ts`.
