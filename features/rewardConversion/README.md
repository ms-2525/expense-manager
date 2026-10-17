# Reward point conversion

**Discardable feature.** Live code lives under `features/rewardConversion/`.
One reward point value per account (`1 pt = ₹X`, default ₹1.00), managed on
**Settings → Reward conversion** (ring on the Cashback rates header).

## What it does

- One value per account: `accounts.reward_point_value_paise` (DEFAULT 100,
  ₹0.01–₹1,000.00; blank editor field = ₹1.00). **No points wallet** and
  **no per-transaction override**.
- Formula (rounded **once**):
  `convertedCashbackAmountMinor = round(amountMinor × percentBp × paise / 1_000_000)`.
  The 2-arg `cashbackAmountMinor` is the identity at neutral 100 and stays the
  flag-off / discard path. Effective rate (`round(percentBp × paise / 100)`) is
  display-only, never stored.
- Transactions snapshot the card value on create — later card edits never
  rewrite history. Templates store no value (posts read the card live). Edit
  keeps the stored snapshot until the cashback % or the primary account changes
  in that session. New / copy / SMS / recurring-post / Excel-import / bulk
  Apply cashback % rows stamp the live value at create. Cap rules still match
  card + **nominal %**; the cap ₹ is the converted amount.
- **Reward conversion** screen: live accounts only; Global scope = all,
  Account-wise = accounts with at least one scoped cashback rate; archived
  hidden; optional group-by-type headers + type chips.
- Editor sheet: account-name title, `1 point = ₹` decimal field, blank =
  ₹1.00, Zod `[1, 100000]` paise. Cancel / Save silent (account value only).
  `Apply to existing cashback (N)` (hidden at 0) warns, then one write saves
  the typed value and restamps cashback-% rows on that primary account
  (0% included; templates untouched).
- Apply predicate (count SELECT and restamp UPDATE share it):
  `user_id = ? AND cashback_rate_set = 1 AND ((type = 'expense' AND outflow_account_id = ?) OR (type = 'income' AND inflow_account_id = ?))`.
  There is **no** `transactions.account_id`; transfers are skipped.
- Display: ledger pill `5%*0.25 CB` (plain `5% CB` at ₹1.00, bare `0% CB`);
  Cashback % well `5%*0.25` + signed ₹ as `valueAccent` — New / copy / SMS /
  recurring use the live account value, Edit / detail use the stored snapshot;
  picker sheet rows stay plain `5%`.
- Reports: By-rate / matrix entries keyed by `{ % , point value }` with stacked
  labels (`1 pt = ₹0.25 · effective 1.25%` / `₹0.25 → 1.25%`) and pair
  tap-through; flag on sorts `%` → effective → count (locked exception). The
  Analysis **Cashback %** filter sheet stays nominal (one `5%` chip) via a
  separate rollup.
- `resolveRewardPointValuePaise` is the only flag read in math / display
  (flag off, missing, or invalid → 100); every cashback-₹ host passes it.
- `updateAccountRewardPointValue` and `applyRewardPointValueToExisting`
  call `invalidatePaintsForAccounts(userId, [accountId], 'accounts')` —
  existing paint caches only, never a second cache.
- Backup / Excel: full backup carries `reward_point_value_paise` on accounts +
  transactions (old files restore 100); Excel **Accounts** (export-only) column
  **Reward Point Value**; Excel transaction headers are unchanged (import
  stamps the card's live value; the calculated amount uses the converted helper).
- Flag off: ring omitted; `/settings/reward-conversion` redirects to
  Cashback rates; math / pills / reports use neutral ₹1.00; By-rate goes back to
  `|₹|`-first and the matrix to `%` desc / count; **writes still stamp** the
  live account value; stored paise stay. Flag on + every value ₹1.00:
  pre-feature app except the locked By-rate sort (matrix pairs merge, so the
  matrix still matches today).

## Product knobs (`config.ts`)

| Constant | Meaning | Default |
|----------|---------|---------|
| `REWARD_CONVERSION_ENABLED` | Master switch | `true` |

## Integration points (remove these to discard)

Status: **[01]**, **[02]**, **[03]**, **[04]**, **[05]**, **[06]**, **[07]**, **[08]** live — this list is the detach checklist; every core import of the feature is named here.

1. **[01]** `storage/local/schema.ts` — `SCHEMA_VERSION` 36 history; `reward_point_value_paise` on accounts + transactions CREATE
2. **[01]** `storage/local/db.ts` — `migrateRewardPointValueColumns` v36 (`ALTER` if missing) + `advanceSchemaVersion(db, 36)`
3. **[01]** `storage/local/accounts.ts` — `Account.rewardPointValuePaise`; `mapRow` reads `reward_point_value_paise`; **not** in `accountInputSchema` / Account form. Compile-forced `Account` literals in tests: `storage/local/__tests__/paintEpoch.test.ts`, `storage/local/__tests__/paintInvalidation.test.ts`, `ui/recurring/__tests__/enrichCatchUpCandidates.test.ts`
4. **[03]** `storage/local/transactionTypes.ts` — `TX_SELECT` + `TxRow` + `mapRow` + `Transaction.rewardPointValuePaise` (default 100); **not** in `transactionInputSchema`
5. **[03]** `storage/local/transactionCrud.ts` — create stamps the live primary account; update keeps the stored snapshot unless % or primary account changed
6. **[03]** `storage/local/transactionCashbackApply.ts` — bulk apply stamps the live primary account while writing the %. Apply-to-existing lives in `features/rewardConversion/storage/apply.ts` (not a core host). `storage/local/cashbackSuggestSpends.ts` uses `primaryAccountIdForRewardStamp` so suggestion rows drop transfers the same way
7. **[03]** `importExport/excel/commitImport.ts` — Excel insert stamps the live primary account (separate INSERT)
8. **[03]** `storage/local/analysis.ts` — `listAnalysisLines` selects the column and maps `resolveRewardPointValuePaise(...)` into `AnalysisLine`
9. **[03]** `storage/local/creditCardStatus.ts` — slim SELECT + `mapStatusTxRow` / `mapTxToStatusInput` resolve into `CreditCardStatusTxInput`; `mapAccountRow` resolves the account value into `Account.rewardPointValuePaise`
10. **[03]** `ui/cards/accountLedgerLineToAnalysisLine.ts` + `ui/analysis/analysisLineToLedgerCard.ts` + ledger/global row types — carry resolved `rewardPointValuePaise`; **[04]** spends it on pills/form/detail
11. **[03]** `domain/creditCardStatus/buildCreditCardStatus.ts` + `domain/analysis/aggregation.ts` take the resolved number; `features/cashbackCap/host/lines.ts` + `importExport/excel/exportWorkbook.ts` resolve before the signed cashback helper
12. **[03]** `domain/money/cashback.ts` — `NEUTRAL_REWARD_POINT_VALUE_PAISE` + `convertedCashbackAmountMinor`; optional `rewardPointValuePaise` default 100 on signed/form/ledger helpers; 2-arg helpers stay identity
13. **[05]** `ui/analysis/useAnalysis.ts` (builder `rewardConversionSort` option) + `ui/analysis/AnalysisCashbackReport.tsx` (pair row tap + stacked subtitle) + `ui/analysis/AnalysisStackScreen.tsx` (nominal `%` chip / filter sheet) + `ui/analysis/AnalysisCashbackRatesReport.tsx` (matrix sublabel + pair press) + `ui/analysis/CashbackRateFilterSheet.tsx` (nominal rollup type) + `ui/analysis/useAnalysisTransactionSheet.ts` (pair subtitle) + `ui/analysis/cashbackRatesCell.ts` + `ui/analysis/cashbackRatesRowHeight.ts` + `ui/analysis/analysisTransactionSheetQuery.ts` + `ui/components/CashbackRatesReportOverlay.tsx` — pair rows + sort option + stacked labels; `domain/analysis` stays feature-import-free
14. **[02]** `importExport/fullBackup/tableColumns.ts` — columns + `RESTORE_COLUMN_DEFAULTS` 100
15. **[02]** `importExport/excel/masterHeaders.ts` + `exportMasters.ts` + `loadExportData.ts` — Accounts `Reward Point Value` (export-only)
16. **[03]** `importExport/excel/exportWorkbook.ts` — calculated cashback amount uses converted helper (`resolveRewardPointValuePaise`)
17. **[01]** `app/settings/cashback-rates.tsx` — `RewardConversionHeaderRing` left of the shield (omitted when flag false)
18. **[01]** `app/settings/reward-conversion.tsx` + `app/settings/_layout.tsx` — thin route + title
19. **[04]** `ui/components/SelectField.tsx` — optional `closedValueLabel` (generic; safe to keep)
20. **[04]** `ui/components/transactionLedgerRow.ts` + `ui/components/transactionFormDerived.ts` + `ui/components/useTransactionFormOptions.ts` + `ui/components/TransactionFormMetaSection.tsx` + `ui/components/TransactionDetailView.tsx` + `ui/components/TransactionLedgerCard.tsx` + `ui/recurring/RecurringTemplateForm.tsx` + `ui/recurring/enrichCatchUpCandidates.ts` — pill / closed-well hosts (catch-up rows preview the live primary account); strings in feature `domain/format.ts`
21. **[08]** `docs/IMPLEMENTATION.md` + `AI_LEDGER.md`

## Tables / columns

- `accounts.reward_point_value_paise` INTEGER NOT NULL DEFAULT 100
- `transactions.reward_point_value_paise` INTEGER NOT NULL DEFAULT 100
  (snapshot; `TX_SELECT` + mapping carry it from ticket 03)

## Discard recipe

1. Delete `features/rewardConversion/` and `app/settings/reward-conversion.tsx`.
   Ticket 07 does **not** delete the folder — flipping `REWARD_CONVERSION_ENABLED`
   to `false` is the day-to-day kill switch; this recipe is the later discard.
2. Remove each numbered host hook **1–21** above, including:
   the v36 CREATE lines in `schema.ts` / the `db.ts` migration may **stay** —
   plain DDL, no feature import, and `DEFAULT 100` is identity; do **not**
   delete `runMigrations` history;
   `resolveRewardPointValuePaise` calls in `storage/local/analysis.ts` /
   `storage/local/creditCardStatus.ts` / `features/cashbackCap/host/lines.ts` /
   `ui/cards/accountLedgerLineToAnalysisLine.ts` / `ui/recurring/enrichCatchUpCandidates.ts`;
   the `stampedRewardPointValuePaise` / `primaryAccountIdForRewardStamp` stamps in
   `transactionCrud.ts` / `transactionCashbackApply.ts` / `commitImport.ts` /
   `storage/local/cashbackSuggestSpends.ts`;
   the report-builder `rewardConversionSort` option in `ui/analysis/useAnalysis.ts` +
   `AnalysisCashbackReport.tsx` (pair labels/keying stay optional);
   the `closedValueLabel` / pill / well host lines in `ui/components/*` +
   `ui/recurring/RecurringTemplateForm.tsx`; the ring import in
   `app/settings/cashback-rates.tsx`; and the `app/settings/_layout.tsx` route entry.
3. Columns may stay (`reward_point_value_paise … DEFAULT 100` is identity).
   **No down migration** and no data rewrite — stored paise stay untouched.
4. 2-arg `cashbackAmountMinor` (and the other default-100 `domain/money`
   helpers) **must still exist** — flag-off **is** those paths.
5. `npm.cmd test` + `npm.cmd run typecheck` must pass after the revert.
