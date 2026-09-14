# Reward point conversion

**Discardable feature.** Live code lives under `features/rewardConversion/`.
One reward point value per account (`1 pt = ₹X`, default ₹1.00), managed on
**Settings → Reward conversion** (ring on the Cashback rates header).

## What it does

- One value per account: `accounts.reward_point_value_paise` (DEFAULT 100).
- Transactions snapshot the card value on create — later card edits never
  rewrite history. Templates store no value (posts read the card live).
- **Reward conversion** screen: live accounts only; Global scope = all,
  Account-wise = accounts with at least one scoped cashback rate; archived
  hidden; optional group-by-type headers.
- Editor sheet: account-name title, `1 point = ₹` decimal field, blank =
  ₹1.00, Zod `[1, 100000]` paise. Cancel / Save silent.
- `updateAccountRewardPointValue` calls
  `invalidatePaintsForAccounts(userId, [accountId], 'accounts')` — existing
  paint caches only, never a second cache.
- Flag off: ring omitted; `/settings/reward-conversion` redirects to
  Cashback rates; math / pills / reports use neutral ₹1.00.

## Product knobs (`config.ts`)

| Constant | Meaning | Default |
|----------|---------|---------|
| `REWARD_CONVERSION_ENABLED` | Master switch | `true` |

## Integration points (remove these to discard)

Status: **[01]**, **[02]** live; others are future tickets.

1. **[01]** `storage/local/schema.ts` — `SCHEMA_VERSION` 36 history; `reward_point_value_paise` on accounts + transactions CREATE
2. **[01]** `storage/local/db.ts` — `migrateRewardPointValueColumns` v36 (`ALTER` if missing) + `advanceSchemaVersion(db, 36)`
3. **[01]** `storage/local/accounts.ts` + `storage/local/creditCardStatus.ts` (`mapAccountRow`) — `Account.rewardPointValuePaise`; `mapRow` reads `reward_point_value_paise`; **not** in `accountInputSchema` / Account form. Compile-forced `Account` literals in tests: `storage/local/__tests__/paintEpoch.test.ts`, `storage/local/__tests__/paintInvalidation.test.ts`, `ui/recurring/__tests__/enrichCatchUpCandidates.test.ts`
4. `storage/local/transactionTypes.ts` — `TX_SELECT` + `TxRow` + `mapRow` + `Transaction.rewardPointValuePaise`; **not** in `transactionInputSchema` (03)
5. `storage/local/transactionCrud.ts` — create/update stamp via feature helper (03)
6. `storage/local/transactionCashbackApply.ts` — bulk-apply stamp (03/06)
7. `importExport/excel/commitImport.ts` — Excel insert stamp (03)
8. `storage/local/analysis.ts` — `listAnalysisLines` selects + maps the column (03)
9. `storage/local/creditCardStatus.ts` — slim SELECT + `CreditCardStatusTxInput` (03)
10. `ui/cards/accountLedgerLineToAnalysisLine.ts` + `ui/analysis/analysisLineToLedgerCard.ts` + ledger/global row types (03/04)
11. `domain/creditCardStatus/buildCreditCardStatus.ts` + `features/cashbackCap/host/lines.ts` — pass resolved paise into signed cashback helpers (04)
12. `domain/money/cashback.ts` — optional `rewardPointValuePaise` default 100; 2-arg helpers stay identity (03)
13. `ui/analysis/AnalysisCashbackReport.tsx` + `AnalysisStackScreen.tsx` + `AnalysisCashbackRatesReport.tsx` + `cashbackRatesCell.ts` + `analysisTransactionSheetQuery.ts` — pair rows + sort option (05)
14. **[02]** `importExport/fullBackup/tableColumns.ts` — columns + `RESTORE_COLUMN_DEFAULTS` 100
15. **[02]** `importExport/excel/masterHeaders.ts` + `exportMasters.ts` + `loadExportData.ts` — Accounts `Reward Point Value` (export-only)
16. `importExport/excel/exportWorkbook.ts` — calculated cashback amount uses converted helper (02/03)
17. **[01]** `app/settings/cashback-rates.tsx` — `RewardConversionHeaderRing` left of the shield (omitted when flag false)
18. **[01]** `app/settings/reward-conversion.tsx` + `app/settings/_layout.tsx` — thin route + title
19. `ui/components/SelectField.tsx` — optional `closedValueLabel` (generic; safe to keep) (04)
20. `ui/components/transactionLedgerRow.ts` + `transactionFormDerived.ts` + `useTransactionFormOptions.ts` + `TransactionFormMetaSection.tsx` + `TransactionDetailView.tsx` + `ui/recurring/RecurringTemplateForm.tsx` — well/pill hosts (04)
21. `docs/IMPLEMENTATION.md` + `AI_LEDGER.md` (08)

## Tables / columns

- `accounts.reward_point_value_paise` INTEGER NOT NULL DEFAULT 100
- `transactions.reward_point_value_paise` INTEGER NOT NULL DEFAULT 100
  (unused by `TX_SELECT` until ticket 03)

## Discard recipe

Delete `features/rewardConversion/` and `app/settings/reward-conversion.tsx`,
then remove each numbered host hook. Columns may stay (`DEFAULT 100` is
identity). No down migration. 2-arg `domain/money` helpers and the
flag-off report paths remain.
