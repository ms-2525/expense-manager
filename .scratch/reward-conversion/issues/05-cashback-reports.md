# 05 — Cashback reports: pair rows, sort, tap-through

**What to build:** Cashback amount “By rate” is one row per cashback % + point-value pair. Neutral ₹1.00 stays a single line `5%`. Sort (flag on): % desc, then effective desc, then count; `0%` then `No cashback` last — **even when every value is ₹1.00**. Matrix cells stack the same pairs (`5%` over `₹0.25 → 1.25%`). Row/cell tap filters **that pair**. The Analysis **Cashback %** filter sheet stays **nominal %** (one `5%` chip). Statement sheets inherit via `accountLedgerLineToAnalysisLine`. Source: `.scratch/reward-conversion/spec.md`.

**Blocked by:** 03 — Stamp + formula + row mapping (lines already carry `rewardPointValuePaise`).

**Status:** ready-for-agent

**Workflow:** `.scratch/reward-conversion/AGENT-WORKFLOW.md` — `clean-maintainable-code` start + end; two sub-agent audits before done.

## Gold-standard siblings

- `domain/analysis/aggregation.ts` `buildCashbackReport` / `rollupCashbackByRate` / `compareCashbackRateRows` / `CashbackReportRateKey` / `filterCashbackReport`
- `domain/analysis/cashbackRatesReport.ts` `usagesFrom` (today: % desc then count) / `filterAnalysisLinesForCashbackRate` / `CashbackRateLineFilter`
- `ui/analysis/CashbackRateFilterSheet.tsx` — nominal chips from a rate list
- `ui/analysis/AnalysisCashbackReport.tsx` By-rate tap
- `ui/analysis/cashbackRatesCell.ts` `CashbackRatesCellPress`
- `ui/analysis/analysisTransactionSheetQuery.ts` `CashbackRateSheetQuery`
- Statement: `ui/cards/CardStatementCategoryScreen.tsx` + mapper from 03

## Files this ticket owns

**Feature pure labels** (UI hosts import these; `domain/analysis` does **not**)

- `features/rewardConversion/domain/reportKeys.ts` — stacked By-rate subtitle; matrix sublabel `₹0.25 → 1.25%`; pair equality helper
- Tests for those strings

**Extend existing builders — do not fork a second engine; do not import the feature from `domain/**`

- `domain/analysis/aggregation.ts` — By-rate panel keys `{ percentBp, rewardPointValuePaise } | 'none'` (value default 100 merges today’s rows); **keep** `CashbackReportRateKey = number | 'none'` for the **filter sheet**; add a **nominal** rollup used only by `CashbackRateFilterSheet`; By-rate **row tap** filters the pair; `buildCashbackReport(lines, window, { rewardConversionSort?: boolean })` — `true` → % desc then effective desc then count (`0%` / none last); omit/false → today’s `compareCashbackRateRows`
- `ui/analysis/AnalysisCashbackReport.tsx` — `rewardConversionSort={REWARD_CONVERSION_ENABLED}`; stacked label when resolved value ≠ 100; row tap selects the pair; **do not** pass pair rows into `CashbackRateFilterSheet`
- `ui/analysis/AnalysisStackScreen.tsx` — `%` filter still the **nominal** rollup
- `domain/analysis/cashbackRatesReport.ts` — pair-keyed `RateMap`; option `rewardConversionSort?: boolean` (`true` → % desc, effective desc, count desc; false → today’s `%` desc then count)
- `ui/analysis/AnalysisCashbackRatesReport.tsx` — pass the flag into the builder; cell paint `5%` over `₹0.25 → 1.25%`; press payload includes paise
- `ui/analysis/cashbackRatesCell.ts` — `rewardPointValuePaise?: number`
- `ui/analysis/analysisTransactionSheetQuery.ts` — pair on `CashbackRateSheetQuery`
- `filterAnalysisLinesForCashbackRate` — when `rewardPointValuePaise` is set with an exact %, match both
- Tests: `analysis.test.ts`, `cashbackRatesReport.test.ts`, sheet query tests
- README host hook 13 (UI analysis files + builder **options**, not a domain→feature import)

## Do not

- Feed pair keys into `CashbackRateFilterSheet` (story 54)
- Change cap matching (still nominal %)
- Invent a statement-only aggregator
- Restore amount-first By-rate sort when flag is on (locked exception at ₹1.00)

## Behaviour

- Two 5% rows at ₹0.50 and ₹0.25 never merge; ₹0.50 (effective 2.50%) first
- Neutral 5% stays one line
- Flag off (even with stored 25 paise): single `5%` row, `|₹|`-first order, matrix `%` desc then count
- Statement % doorway uses the same builders

## Verify

- [ ] Pure-builder tests: pair key, nominal filter ≠ pair tap, sort on/off, 0% / none last, matrix two conversions of one %
- [ ] `npm.cmd test` + `npm.cmd run typecheck`
- [ ] AGENT-WORKFLOW audits clean

**Demo:** Two cards 5% at ₹0.50 and ₹0.25 → Cashback amount By-rate shows two stacked rows, highest effective first. Purple Cashback % filter still has one `5%`.
