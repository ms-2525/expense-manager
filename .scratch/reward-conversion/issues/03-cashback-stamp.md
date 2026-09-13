# 03 — Stamp + formula + row mapping

**What to build:** Storage copies the primary account’s current point value onto every **new** transaction. Edits keep the stored snapshot unless cashback % or primary account changes. Bulk apply stamps while it writes the %. Cashback ₹ helpers can multiply by that value; **2-arg** `cashbackAmountMinor` stays today’s formula (default 100 / detach / flag-off). Every line mapping that later feeds pills, caps, cards, and reports carries `rewardPointValuePaise` (default 100). Source: `.scratch/reward-conversion/spec.md`.

**Blocked by:** 01 — Reward conversion foundation.

**Status:** ready-for-agent

**Workflow:** `.scratch/reward-conversion/AGENT-WORKFLOW.md` — `clean-maintainable-code` start + end; two sub-agent audits before done.

## Gold-standard siblings

- Stamp `%`: `storedCashbackColumns` + `createTransactionInWrite` INSERT (`storage/local/transactionCrud.ts` ~397–430)
- Excel insert: `importExport/excel/commitImport.ts` ~95–133 (**not** `createTransaction`)
- Catch-up: `storage/local/recurringCatchUp.ts` → `createTransactionInWrite`
- Bulk: `storage/local/transactionCashbackApply.ts`
- Analysis map: `storage/local/analysis.ts` ~61–186
- Card status slim SELECT: `storage/local/creditCardStatus.ts` ~189–191
- Caps ₹: `features/cashbackCap/host/lines.ts` `signedCashbackAmountMinor`
- Primary account: `storage/local/analysis.ts` ~125–129 (expense outflow, income inflow)

## Files this ticket owns

**Feature**

- `features/rewardConversion/domain/resolveValue.ts` — flag off / missing → 100
- `features/rewardConversion/domain/primaryAccount.ts` — expense outflow / income inflow
- `features/rewardConversion/storage/stamp.ts` — given db + user + primary account id → paise to write; used by all create/update/bulk/excel hosts
- Tests: resolve, primary account, stamp identity at 100

**Core money (detach-safe)**

- `domain/money/cashback.ts` — `NEUTRAL_REWARD_POINT_VALUE_PAISE = 100`; converted helper `round(amountMinor * percentBp * rewardPointValuePaise / 1_000_000)` **one round**; 2-arg `cashbackAmountMinor` **unchanged** (calls converted with 100); `signedCashbackAmountMinor` optional 4th arg default 100; same for `formSignedCashbackMinor` / `ledgerSignedCashbackMinor`
- `domain/money/__tests__/cashbackAmount.test.ts` — 2-arg tests still pass; converted + rounding; 100 identity

**Write hosts (must all stamp)**

- `storage/local/transactionCrud.ts` `createTransactionInWrite` + `updateTransaction` (keep unless % or primary account changed)
- `storage/local/transactionTypes.ts` — `TX_SELECT`, `TxRow`, `mapRow`, `Transaction.rewardPointValuePaise`; **do not** add to `transactionInputSchema`
- `storage/local/transactionCashbackApply.ts` — stamp current account value per row
- `importExport/excel/commitImport.ts` — add column on INSERT; stamp live primary account
- Recurring catch-up is covered if stamp is inside `createTransactionInWrite` — add a storage test that the posted row has the account’s value

**Read / mapping hosts**

- `storage/local/analysis.ts` — SELECT + `AnalysisLine.rewardPointValuePaise` (default 100)
- `domain/analysis/lines.ts` — field on the type
- `storage/local/creditCardStatus.ts` — slim SELECT + `mapStatusTxRow` + `mapTxToStatusInput`
- `domain/creditCardStatus/types.ts` + `buildCreditCardStatus.ts` — pass paise into signed helper
- `ui/cards/accountLedgerLineToAnalysisLine.ts` + its type
- `ui/analysis/analysisLineToLedgerCard.ts`
- Ledger/global row types that already carry `cashbackPercentBp`
- `features/cashbackCap/host/lines.ts` — converted ₹; match still nominal %
- `importExport/excel/exportWorkbook.ts` `cashbackAmountDisplay` — converted helper (identical at 100)

**Tests / README**

- Per-path storage tests: manual create, SMS create (`saveSmsTransaction` still goes through `createTransaction`), copy Save (create), catch-up, Excel `commitImport`, bulk apply, update keeps snapshot, update restamps on % or account change
- `storage/local/__tests__/analysisLines.test.ts` mapping default 100
- Backup: non-default **transaction** snapshot round-trip (02 already did account)
- `features/rewardConversion/README.md` + `hostHooks.test.ts` — every production file that must pass resolved paise into a cashback-₹ helper (so a missed Excel/cap/status site fails the test)

## Do not

- Change pill/form/SelectField (ticket 04)
- Change report grouping/sort (ticket 05)
- Change Apply-to-existing (ticket 06)
- Double-round through 2-arg helper then `× value / 100`
- Put snapshot on `transactionInputSchema` or copy-seed display (New form is ticket 04; storage stamps live on create even if copy seed spread a field)
- Import `features/rewardConversion` from `domain/money` or `domain/analysis` in this ticket (hosts pass a number)

## Behaviour

- Primary account: expense `outflow_account_id`, income `inflow_account_id`; transfers stay 100 / no cashback
- Flag off: resolve returns 100 so ₹ equals today; **stamps still write** the live account value
- 2-arg helpers remain so discard does not break callers

## Verify

- [ ] Each write path test above
- [ ] 2-arg `cashbackAmount.test.ts` still matches pre-feature numbers
- [ ] Converted: ₹1000 @ 5% @ ₹0.25 = ₹12.50 (1250 paise)
- [ ] Caps still match card + nominal %
- [ ] `npm.cmd test` + `npm.cmd run typecheck`
- [ ] AGENT-WORKFLOW audits clean

**Demo:** Set card to ₹0.25, add a 5% expense ₹1000 (or wait for ticket 04 to see it). DB snapshot on the row is 25. Excel import of a 5% row on that card also stores 25.
