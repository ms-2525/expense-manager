# Task 02 Report — Possible duplicate rule rewrite

## Implementation

Rewrote `domain/sms/duplicate.ts` as the single seam for possible-duplicate rules:

- **Date window:** inclusive ±1 calendar day via `date-fns` (`differenceInCalendarDays` + `parseISO`).
- **Amount (non-transfer):** same absolute size and same money direction using shared `cashFlowListSignedAmountMinor` (expense spend ↔ expense SMS outflow; negative expense refund ↔ income SMS inflow; negative income ↔ expense SMS outflow).
- **Saved transfer:** absolute amount only (`row.type === 'transfer'`); SMS never treated as transfer.
- **Account:** required — empty candidate account ids → never flag; intersection when candidate has multiple matched accounts.
- **Mutual open SMS:** `withPossibleDuplicateFlags` builds full open-candidate set and compares each row against all others (not incremental one-sided pass).

Type extensions:

- `DuplicateLedgerRow` now includes `type` and signed `amountMinor` (refunds preserved).
- `DuplicateCheckInput` / `DuplicateCandidateRow` include `typeGuess`.

Callers updated: `parseSms.ts`, `candidatePipeline.ts`, `toLedgerDuplicateRow` in `parseContext.ts` (removed `Math.abs` on primary amount).

Badge UI unchanged (warning-only; no chrome/label/placement edits).

## TDD evidence

### RED (before implementation)

`npm test -- domain/sms/__tests__/duplicate.test.ts` — **7 failed, 12 passed**:

- Date ±1 day (2 failures — exact-date-only old logic)
- Expense SMS vs income ledger (false positive — abs-only old logic)
- No account match (2 failures — date+amount-only fallback)
- Opposite-direction open SMS (false positive)
- Mutual open-SMS recompute (first card not flagged)

### GREEN (after implementation)

`npm test -- domain/sms/__tests__/duplicate.test.ts domain/sms/__tests__/parseSms.test.ts application/sms/__tests__/parseContext.test.ts` — **54 passed**.

`npm run typecheck` — clean.

## Files changed

| File | Change |
|------|--------|
| `domain/sms/duplicate.ts` | Full rule rewrite + mutual recompute |
| `domain/sms/types.ts` | `type` on ledger row; `typeGuess` on candidate row |
| `domain/sms/parseSms.ts` | Pass `typeGuess` into duplicate check |
| `domain/sms/__tests__/duplicate.test.ts` | New focused seam tests |
| `domain/sms/__tests__/parseSms.test.ts` | Updated expectations + `type` on fixtures |
| `application/sms/parseContext.ts` | Signed amount + `type` on ledger rows |
| `application/sms/candidatePipeline.ts` | `typeGuess` on open duplicate rows |
| `application/sms/__tests__/parseContext.test.ts` | Expected `type` field |

Not touched: `package.json`, `package-lock.json`, badge UI components.

## Self-review

- **KISS:** Single compare path split into small helpers (`datesWithinDuplicateWindow`, `amountsMatch`, `accountsIntersect`); reuses existing cash-flow signing helper instead of duplicating sign rules.
- **UI vs domain:** All rule changes in `duplicate.ts`; inbox still calls `withPossibleDuplicateFlags` only for display recompute.
- **date-fns:** Used for calendar-day window as specified.
- **Edge cases:** Zero amounts rejected in direction compare; ledger rows with no account ids do not match (no false positives from empty account lists).
- **Transfer abs-only:** Verified for expense and income SMS against saved transfer.

## Concerns

1. **Parse-time vs recompute:** `parseCapturedMessages` still uses incremental `openCandidates` during sync, so the first of two matching open SMS may have `possibleDuplicate: false` until inbox `withPossibleDuplicateFlags` runs. Spec emphasizes list recompute; stored flag may be briefly one-sided between sync and inbox open.
2. **Signed ledger amounts:** `toLedgerDuplicateRow` now stores signed primary amounts; any external code constructing `DuplicateLedgerRow` manually must supply `type` and correct sign (tests updated).

## Acceptance criteria

- [x] ±1 calendar day date window
- [x] Non-transfer direction + abs size
- [x] Saved transfer abs-only + date + account
- [x] No account → false
- [x] Multiple accounts → any intersect
- [x] Both matching open SMS flagged (recompute)
- [x] Add allowed / badge unchanged (no UI edits)
- [x] Domain seam tests cover behaviours
