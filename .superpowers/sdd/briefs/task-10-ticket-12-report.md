# Ticket 12 / Plan Task 10 — Leftover P3 honesty

**Status:** DONE  
**Commits:** none (owner forbids)  
**Date:** 2026-08-28

## What shipped

Must-close IDs: **M2-03, M3-02, M3-03, M4-03, M6-03, M7-06, M8-06, M8-07, M9-06, M9-07, M10-04, M10-05, M10-06, M12-03**.

**M8-04** already Fixed on ticket 05 — not re-opened.

| ID | Change |
|----|--------|
| M2-03 | `formatYearMonthLabel` lives in `domain/dates/calendarDate.ts` (`2026-08` → `August 2026`; bad input returns the key). Barrel export. UI re-exports from `ui/accounts/accountLedgerChrome`. Analysis calendar, `analysisTransactionSheetQuery`, and `homePeriod.ts` use it — no third `MMMM yyyy` formatter in UI. |
| M3-02 | `useTransactionDetail` uses `loadTagNameMap(db, userId, txn.tagIds)` (same helper as the ledger). No `listTags` load-all. |
| M3-03 | Deprecated `parseCashbackPercentToBp` deleted from `buildTransactionInput.ts`. Cashback stays on `parsePercentToBp` in `domain/money`. |
| M4-03 | Domain `globalListDayTotalsFromSignedRows` + storage `listGlobalDayTotalsForIsoDates` (full-day rows for ISO dates on the current page; reuses `globalListDayDeltaMinor`). Global tab `app/(tabs)/transactions.tsx` uses that reader, not `totalsByIsoDate(lines)`. Successful load writes last-good full-day totals on the existing `GlobalRecentPaintCache` (`dayTotals`). Remount seeds from that map; first visit with no cached `dayTotals` still seeds from page rows until SQLite. No second paint cache. Search/inbox/catch-up untouched. |
| M6-03 | Split `sub_blank` vs `sub_without_parent`. Parent present + blank sub → **Pick a sub-category**. True missing parent keeps “Need a category budget first”. Zod `categoryId: z.string().min(1, 'Pick a category.')`. |
| M8-06 | Recurring Detail/Edit: `useTransactionFormMasters({ includeArchivedAccounts: true })`. New template stays live-only. Grey archived pill already in `buildAccountSelectOptions`. Catch-up still does not post to archived. |
| M8-07 | Deleted unused `setRecurringTemplateActive` + barrel export. No second Pause control. |
| M9-06 | Deleted `CATCH_UP_OVERLAP_MINUTES`, `catchUpWindowStart`, `isInCatchUpWindow` + tests. Kept `FULL_RESCAN_*` / `selectFullRescanMessages`. Inbox not filtered with them. |
| M9-07 | **Leave-as-is:** keep `merchant_keywords_json` / `balance_keywords_json`. No Settings chips. |
| M10-04 | `EXCEL_DOCUMENT_PICKER_TYPES` includes official xlsx MIME **and** `application/octet-stream`. Workbook still validated after pick. |
| M10-05 | `assertForeignKeyCheckResult` in `restoreIntegrity.ts`. PRAGMA throw or orphan rows both throw `RESTORE_ORPHAN_MESSAGE` (fail-closed / ROLLBACK). |
| M10-06 | `missingMatchedZipFiles` preflight before writes. `attachmentsZipPartialWriteMessage` for 0 landed vs partial count. Zip failure does not undo `.embackup`. Rematch still `planZipRestore` / last-segment id. |
| M7-06 | `importExport/excel/loadExportData.ts` imports `listBillTrackers` / notes from `@/features/billTracker` barrel, not deep storage paths. Schema/db/accounts deep imports stay. Budget deep import not expanded. |
| M12-03 | `ui/navigation/RootErrorBoundary.tsx` — tokens + `LoadErrorState` **Try again**, Expo Router `retry`. Root `app/_layout.tsx` exports it. Tabs/Settings do **not** export ErrorBoundary. OverlayHost not wrapped in a parallel crash UI. |

## Gold copied

- Year-month: existing `formatYearMonthLabel` (moved domain; date-fns stays in domain).
- Day Net: account Recent D3 full-calendar-day totals; Global reader reuses `globalListDayDeltaMinor`.
- Archived pots: catch-up / `buildAccountSelectOptions` grey pill; Detail/Edit now load including archived.
- Zip MIME: `ATTACHMENTS_ZIP_PICKER_TYPES` octet-stream sibling.
- Zip rematch: `planZipRestore` / last-segment id unchanged.
- Crash UI: `LoadErrorState` Try again (same as last-paint empty error).
- Tags: ledger `loadTagNameMap`.
- Cashback: `parsePercentToBp` in `domain/money`.

## Tests (TDD)

Failing tests first, then production:

- `domain/dates/__tests__/calendarDate.test.ts` — `2026-08` → `August 2026`; bad input returns the key.
- `domain/money/__tests__/ledgerPeriodStats.test.ts` — `globalListDayTotalsFromSignedRows` uses the full day, not a page slice.
- `features/budget/__tests__/budgetNotices.test.ts` + `assertWrite.test.ts` — parent + blank sub → Pick a sub-category; missing parent keeps old copy.
- `importExport/fullBackup/__tests__/restoreIntegrity.test.ts` — PRAGMA throw → `RESTORE_ORPHAN_MESSAGE` (does not swallow).
- `importExport/attachments/__tests__/zipPartialWrite.test.ts` — missing member listed before write; 0 landed vs honest partial count.
- `ui/excel/__tests__/excelPickerTypes.test.ts` — octet-stream + official xlsx.
- `features/billTracker/__tests__/hostHooks.test.ts` — `loadExportData` imports `@/features/billTracker`.
- `ui/navigation/__tests__/rootErrorBoundary.test.tsx` — tokens / Try again; root layout exports this shell only.
- `ui/hooks/__tests__/leftoverP3Honesty.test.ts` — Detail `loadTagNameMap`; Global day Net reader; Detail/Edit archived pots; pause helper gone; catch-up window helpers gone.
- `ui/components/__tests__/buildTransactionInput.test.ts` — `parseCashbackPercentToBp` deleted.

## Verification

- Targeted tests: pass (including leftover P3 + day-totals **after** the Global cache-seed).
- `npm run typecheck`: pass (re-run after the cache-seed).
- `npm test`: **348 suites / 2175 tests pass** (full suite before the last Global `dayTotals` cache-seed; typecheck + targeted re-run after).

## Docs

- `docs/IMPLEMENTATION.md` — Global day Net, add-sub copy, Excel MIME, archived template pots, restore FK fail-closed, zip partial copy, crash screen.
- `AI_LEDGER.md` — `formatYearMonthLabel`; restore fail-closed; zip preflight; Errors = `RootErrorBoundary`; Global day Net reader; modification log. No report §7 dump.
- `AUDIT_PROGRESS.md` — this ticket’s IDs **Fixed** (M9-07 leave-as-is note). M8-04 left as already Fixed.
- Issue 12 work-list + validation checkboxes filled.

## Self-review vs brief

- No Settings chips for merchant/balance keywords.
- Inbox not filtered with deleted catch-up window helpers.
- Zip failure does not roll back `.embackup`.
- `clampMonthDay` not merged into `clampDayOfMonth`.
- Unused pause helper deleted, not wired as a second Pause.
- No second Save lock, no second paint cache, no restyle, no new hex, no new npm package.
- Domain stays pure. Storage does not import `ui/`. date-fns stays in domain for M2-03.
- No nested Modal under keyboard scroll. No `router.push` of a tab href.
- Tickets 01–11 not reverted. M8-04 not re-opened.
- One root ErrorBoundary only.

## Concerns

1. ~~**Full suite vs last seed**~~ **Fixed below** — remount now seeds from cached full-day `dayTotals`.
2. ~~**First-frame Global Net** still reflects the cached page slice~~ **Fixed below** — last-good full-day totals live on `GlobalRecentPaintCache`. First visit with no cached `dayTotals` can still wait for SQLite (or a page-row seed until load).
3. **M9-07** columns stay unused by design (old backups).
4. **No on-device UI pass** (Expo app, no browser). Copy, MIME, restore, zip, and crash chrome asserted in tests.

## Follow-up — M4-03 first-frame full-day Net (pre-review)

Remount was summing cached **page rows**, so a day with >50 txns could show a short Net until SQLite returned.

- `GlobalRecentPaintCache.dayTotals` stores the last-good full-day map on the **existing** cache (same module). Successful load writes it with the rows.
- Tab seeds `dayTotals` from `paintOnMount?.dayTotals` when present; otherwise page-row seed / wait for load (first visit).
- Tests: `storage/local/__tests__/globalRecentPaintCache.test.ts` round-trip; leftover P3 honesty asserts write + remount seed.

```
PASS domain/money/__tests__/ledgerPeriodStats.test.ts
PASS ui/hooks/__tests__/leftoverP3Honesty.test.ts
PASS storage/local/__tests__/globalRecentPaintCache.test.ts
PASS storage/local/__tests__/paintEpoch.test.ts
PASS storage/local/__tests__/paintInvalidation.test.ts

Test Suites: 5 passed, 5 total
Tests:       39 passed, 39 total
```

