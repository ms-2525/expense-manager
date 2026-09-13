# Reward point conversion — locked spec

**Date:** 2026-09-14  
**Status:** ready-for-agent  
**Labels:** `enhancement`, `ready-for-agent`  
**Tracker:** local markdown (this folder)  
**Prototype (chrome lock — do not copy HTML):** `prototype/reward-conversion/`  
**Source:** Owner grilling session (2026-09-14); plan audit 2026-09-14.  
**Tickets:** `.scratch/reward-conversion/issues/` (`01`–`08`, `ready-for-agent`)  
**Agent workflow (every ticket):** `.scratch/reward-conversion/AGENT-WORKFLOW.md`  
**Restore point:** commit `3222887` on `main` (`Checkpoint before reward point conversion`)  
**Verify on this machine:** `npm.cmd test` and `npm.cmd run typecheck` (do not use `npm.ps1`)

---

## Locked — do not relitigate

- Copy-on-save for transactions (snapshot at create; later card edits do not rewrite history).
- One value per account.
- Apply is a button + count warning, never silent.
- Recurring templates store no value (posts read the card live).
- Pill `5%*0.25 CB` (no ₹ on the point number); at ₹1.00 plain `5% CB`; bare `0% CB`.
- Form/detail well `5%*0.25` with the signed ₹ as `SelectField` `valueAccent` (`5%*0.25 · +₹25.00`); no caption under the amount.
- Picker **sheet options stay plain percentages** (`5%`).
- No points wallet. No per-transaction override.
- Excel **transaction** import/export **headers** unchanged (import stamps the card’s current value; calculated cashback **amount** uses the formula).
- Flag **on**, every value ₹1.00: cashback ₹, pill, form, detail, caps, exports, and report **row shapes** match today. The **only** UI exception is the new Cashback-amount By-rate **sort** (nominal % desc, then effective desc).
- Flag **off**: doorway hidden and the app matches **pre-feature** behaviour, including By-rate `|₹|`-first sort.

---

## Problem Statement

Many credit cards earn **reward points**, not rupees. One point may be worth ₹0.25, ₹0.50, or ₹1. The app only speaks percentages: cashback ₹ = amount × %. A card that pays “5% in points” where 1 point = ₹0.25 is really paying 1.25%. Today the owner has to do that translation in their head on every transaction, and then the Analysis reports claim a 5% cashback rate when the real value is a quarter of it. There is nowhere in the app to say what one point is worth, and nothing remembers it for the next transaction.

## Solution

One reward point value per account: **1 pt = ₹X** — default **₹1.00**, so every account without points keeps behaving exactly as today. Cashback ₹ = amount × cashback % × point value. The existing cashback % quick-picks are untouched.

Values are managed on a new **Reward conversion** screen, opened from a new ring on the **Cashback rates** header (beside the cap-rules shield). The list shows live accounts: all of them when the cashback master is Global; only accounts with at least one scoped rate when it is Account-wise; grouped by account type when the **Group accounts by type** preference is on. Rows read `1 pt = ₹0.25` (`₹1.00` muted as the default).

Transactions **snapshot** the card’s value when they are created — exactly how the cashback % is copied onto each transaction today — so changing a card’s value never restamps history. Every new transaction (manual, SMS Add, Excel import, recurring post, copy) reads the card’s **current** value at creation. Recurring templates store no value: their posts read the card live.

When a value changes, the editor offers **Apply to existing cashback…**, which first shows a warning with how many transactions (and recurring templates, none) will be affected, then restamps every existing transaction on that account that has a cashback % set (0% included).

Display: the ledger pill becomes `5%*0.25 CB` (plain `5% CB` at ₹1.00); the form’s Cashback % field reads `5%*0.25` with the signed ₹ cashback as its field accent (no caption under the amount); the detail prints the same field snapshot; both cashback reports split into rows per cashback + conversion pair, sorted by cashback % then effective rate (highest first), and print the effective rate.

This is a **discardable feature** under `features/rewardConversion/` (same shape as cashback cap / SMS payee aliases). Turning the flag off restores today’s app without touching data. Deleting the folder and reverting the numbered host hooks leaves today’s app compiling and behaving as before.

---

## Discardable module (must stay detachable)

Live product code for this feature belongs under **`features/rewardConversion/`**, not a new top-level architecture and not a second cashback engine.

### Why a feature folder

- Owner can hide it (`REWARD_CONVERSION_ENABLED = false`) or **delete it** later without a rewrite of money, ledger, or Analysis.
- AGENTS.md §4: optional/discardable work gets `features/<name>/` + README with integration points to remove.
- Core cashback **formula identity at ₹1.00** stays in `domain/money` as a defaulted argument so missing hosts cannot invent a second `% × amount` function.

### Layer rules

| Lives in `features/rewardConversion/` | Stays in core (host hook only) |
|--------------------------------------|--------------------------------|
| `config.ts` flag | Additive columns on `accounts` / `transactions` (DEFAULT 100 — safe if unused) |
| List filter, input parse, apply predicate, pair keys, sort-when-on, pill/well formatters | `domain/money`: optional `rewardPointValuePaise` **default 100** on converted helpers; 2-arg `cashbackAmountMinor` **unchanged** |
| Account-value write + apply restamp + create/update stamp helper | `storage/local/accounts.ts` `mapRow` / `Account` type reads the column |
| Screen, editor sheet, header ring | Thin route `app/settings/reward-conversion.tsx`; `cashback-rates` header; `settings/_layout` title |
| Pair-key / sort-when-on / stacked labels (pure) | Existing `buildCashbackReport` / `buildCashbackRatesReport` / `filterAnalysisLinesForCashbackRate` (extend, **do not import this feature** from `domain/analysis` or `domain/money`) |
| `README.md` + `hostHooks.test.ts` | `SelectField` `closedValueLabel` (generic chrome — **safe to keep** after discard) |

**`domain/**` must not import `features/rewardConversion`.** Money helpers take a number (default 100). Analysis builders take `line.rewardPointValuePaise` (default 100) and an optional sort/filter option from the **UI host** (the host reads the flag). Feature domain is imported from `storage/local/*`, `ui/*`, and `importExport/*` hosts only.

**`storage/**` must not import `ui/**`.** Feature `storage/` may import `@/storage/local` db helpers (copy `features/cashbackCap/storage`).

**Barrel:** `features/rewardConversion/index.ts` exports config + domain + storage. It does **not** export UI (avoids pulling RN into storage). Screens import `features/rewardConversion/ui/*`.

### Product knobs (`features/rewardConversion/config.ts`)

| Constant | Meaning | Default |
|----------|---------|---------|
| `REWARD_CONVERSION_ENABLED` | Master switch | `true` |

**false** = doorway ring omitted, route redirects away, every display/math/sort uses neutral 100, **no** `*value` text. Writes may still stamp the live account value (data stays). Columns, backup, Excel Accounts column stay.

### Two-level detach (must not break the existing app)

**A. Kill switch (day-to-day):** set `REWARD_CONVERSION_ENABLED` to `false`. No migration down. Stored paise untouched. App matches pre-feature: pills `5% CB`, form/detail `5%`, cashback ₹ = amount × %, By-rate sort `|₹|` first, matrix `%` desc then count. Ring gone; `/settings/reward-conversion` redirects to cashback rates.

**B. Discard (delete the module):** follow `features/rewardConversion/README.md` “Integration points” + “Discard recipe”. After revert, `npm.cmd test` and `npm.cmd run typecheck` must pass. Columns may remain (`DEFAULT 100` is identity). Do **not** write a down migration. 2-arg money helpers and percent-only report code paths must still exist (flag-off **is** those paths).

Discard must **not** require rewriting ledger cards, Analysis engines, or transaction CRUD from scratch — only removing listed host lines.

### Host hooks (README must list these; `hostHooks.test.ts` asserts the strings)

1. `storage/local/schema.ts` — `SCHEMA_VERSION` 36 comment; `reward_point_value_paise` on accounts + transactions CREATE
2. `storage/local/db.ts` — v36 migrate (`ALTER` if missing) + `advanceSchemaVersion(db, 36)`
3. `storage/local/accounts.ts` — `Account.rewardPointValuePaise`; `mapRow` reads the column; **do not** add it to `accountInputSchema` / Account form
4. `storage/local/transactionTypes.ts` — `TX_SELECT` + `TxRow` + `mapRow` + `Transaction.rewardPointValuePaise`; **do not** add it to `transactionInputSchema`
5. `storage/local/transactionCrud.ts` — create/update stamp via feature helper
6. `storage/local/transactionCashbackApply.ts` — bulk-apply stamp
7. `importExport/excel/commitImport.ts` — Excel insert stamp (this is **not** `createTransaction`)
8. `storage/local/analysis.ts` — `listAnalysisLines` selects + maps `rewardPointValuePaise` (default 100)
9. `storage/local/creditCardStatus.ts` — slim SELECT + `CreditCardStatusTxInput`
10. `ui/cards/accountLedgerLineToAnalysisLine.ts` + `ui/analysis/analysisLineToLedgerCard.ts` + ledger/global row types
11. `domain/creditCardStatus/buildCreditCardStatus.ts` + `features/cashbackCap/host/lines.ts` — pass resolved paise into signed cashback helpers
12. `domain/money/cashback.ts` — optional `rewardPointValuePaise` **default 100**; 2-arg helpers remain identity
13. `ui/analysis/AnalysisCashbackReport.tsx` + `AnalysisStackScreen.tsx` + `AnalysisCashbackRatesReport.tsx` + `cashbackRatesCell.ts` + `analysisTransactionSheetQuery.ts` — read the flag; pass pair tap + sort option into existing builders; **nominal** `%` filter sheet unchanged. `domain/analysis/*` stays feature-import-free.
14. `importExport/fullBackup/tableColumns.ts` — columns + `RESTORE_COLUMN_DEFAULTS` 100
15. `importExport/excel/masterHeaders.ts` + `exportMasters.ts` — Accounts `Reward Point Value` (export-only)
16. `importExport/excel/exportWorkbook.ts` — calculated cashback amount uses converted helper
17. `app/settings/cashback-rates.tsx` — ring left of shield (omitted when flag false)
18. `app/settings/reward-conversion.tsx` + `app/settings/_layout.tsx`
19. `ui/components/SelectField.tsx` — optional `closedValueLabel` (generic; **safe to keep**)
20. `ui/components/transactionLedgerRow.ts` + `transactionFormDerived.ts` + `useTransactionFormOptions.ts` + `TransactionFormMetaSection.tsx` + `TransactionDetailView.tsx` + `ui/recurring/RecurringTemplateForm.tsx` — well/pill hosts
21. `docs/IMPLEMENTATION.md` + `AI_LEDGER.md`

Wipe local data: **no extra hook** — `DELETE FROM accounts` / `transactions` already drops the rows (`storage/local/wipeLocalData.ts`).

---

## User Stories

### Door and screen

1. As an owner, I want a **Reward conversion** ring on the Cashback rates header beside the shield, so the conversion lives next to the other cashback rules.
2. As an owner, I want the screen titled **Reward conversion**, so I know what it manages.
3. As an owner, I want one row per account, so I can see every card’s value at a glance.
4. As an owner, I want rows to show `1 pt = ₹0.25`, so I can read the value without opening it.
5. As an owner, I want an account on the default value to show `1 pt = ₹1.00` muted, so unset accounts are obvious but quiet.
6. As an owner, I want a tap on a row to open a small edit sheet, so setting a value is one step.
7. As an owner, I want the sheet to show the account name as its title, so I know which card I am editing.
8. As an owner, I want a `1 point = ₹` field with a decimal pad, so `0.25` is easy to type.
9. As an owner, I want an empty field (or clearing it) to mean ₹1.00, so a card can be reset without a special “clear” button.
10. As an owner, I want Cancel to close without saving, so I can back out.
11. As an owner, I want Save to leave the screen silently, so saving stays as quiet as every other editor.
12. As an owner, I want an invalid value (zero, negative, more than 2 decimals, junk) to show a short error and stay on the sheet, so I can fix it.
13. As an owner, I want a failed first load to show Try again, so I am not stuck on a spinner.
14. As an owner, I want a later refresh failure to keep the last list with an inline error, so my values do not vanish.

### Which accounts are listed

15. As an owner, I want all live accounts when the cashback master is Global, so any card can get a value.
16. As an owner, I want only accounts with at least one scoped rate when the master is Account-wise, so cards that cannot use cashback do not clutter the list.
17. As an owner, I want archived accounts hidden, so the list matches every other picker.
18. As an owner, I want accounts grouped by type when **Group accounts by type** is on (type headers and counts, same chrome as the account-wise master picker), so the list stays scannable.
19. As an owner, I want an empty list (Account-wise, no scoped rates) to say so plainly, so I know why nothing is there.

### Apply to existing cashback

20. As an owner, I want an **Apply to existing cashback…** button on the sheet, so I can choose whether history changes.
21. As an owner, I want the button hidden when nothing is affected, so I am not offered a no-op.
22. As an owner, I want the button label to carry the count (`Apply to existing cashback (12)`), so I can see scope before tapping.
23. As an owner, I want tapping it to open a warning, not to apply immediately, so a rewrite of history is always confirmed.
24. As an owner, I want the warning to state the count and the new value (`12 transactions on HDFC Card will be updated to 1 pt = ₹0.50`), so I know exactly what will change.
25. As an owner, I want the warning to say cashback amounts will change, so the ₹ consequence is explicit.
26. As an owner, I want **Keep editing** to dismiss the warning with the sheet still open, so I can back out.
27. As an owner, I want confirming to save the value and restamp in one write, so I never get a half-applied state.
28. As an owner, I want every transaction on that account with a cashback % set (including 0%) restamped, so pairs stay consistent.
29. As an owner, I want each restamped transaction to keep its own %, so only the point value changes.
30. As an owner, I want recurring templates untouched by this button, so future posts follow the card’s current value (see 33).
31. As an owner, I want the list, ledger, cards, and reports to refresh after an apply, so I see the new amounts immediately.

### New transactions — live at creation

32. As an owner, I want a new manual, SMS, Excel, copied, or recurring-posted transaction to snapshot the card’s value at that moment, so new entries always use the current conversion.
33. As an owner, I want recurring templates to store no value, so posts after a value change automatically use the new value.
34. As an owner, I want editing an old transaction to keep its stored value, so fixing a category never silently revalues cashback.
35. As an owner, I want editing to re-snapshot only when I change the cashback % or the account, so re-picking a rate is an explicit revalue.
36. As an owner, I want the bulk-apply screen to stamp each transaction’s card value while it applies the %, so bulk does not create neutral-value cashback on a points card.
37. As an owner, I want the transaction’s value stored on the transaction, so later card changes cannot rewrite the ₹ I already saw.

### Display — pill, detail, form

38. As an owner, I want the ledger pill to read `5%*0.25 CB` (asterisk, no ₹ on the point number) when the value is not ₹1, so the conversion is visible in the list itself without the double-dot look of a middle dot plus decimal point.
39. As an owner, I want the pill to read `5% CB` at ₹1, so normal cards look exactly as before.
40. As an owner, I want `0% CB` to stay bare, so zero-cashback spends do not grow.
41. As an owner, I want the transaction detail to show the **stored snapshot** as `5%*0.25`, so the exact number behind the cashback is always inspectable.
42. As an owner, I want the form’s Cashback % well to show `5%*0.25` (no ₹): **New** (blank, SMS Add, copy) uses the **selected account’s live** value; **Edit** uses the **stored snapshot**, and switches to the new account’s live value only if I change the account or the cashback % in that session. Recurring template form is always live (no snapshot on the template).
43. As an owner, I want the signed ₹ cashback to stay the **accent of the Cashback % field itself** (`SelectField` `valueAccent`, line reads `5%*0.25 · +₹25.00`) and no caption under the amount, so the form matches how it works today.
44. As an owner, I want no star/superscript marker anywhere, so nothing has to be decoded.

### Reports

45. As an owner, I want the Cashback amount report’s “By rate” panel to have one row per cashback + conversion pair, sorted by cashback % then effective rate (highest first), so `5% @ ₹0.50` leads `5% @ ₹0.25` and the two never merge.
46. As an owner, I want each row to stack `5%` with `1 pt = ₹0.25 · effective 1.25%`, so the row shows both parts and the outcome.
47. As an owner, I want each row to keep its ₹ amount and transaction count, so the report still answers “how much at this rate”.
48. As an owner, I want a neutral (₹1.00) row to stay a single line (`5%`), so unchanged cards do not grow taller.
49. As an owner, I want `0%` and `No cashback` rows unchanged and last — `0%` below every positive rate, `No cashback` at the very bottom — so those buckets stay out of the way.
50. As an owner, I want tapping a pair row to filter the list to exactly that pair, so the drill-down matches the row.
51. As an owner, I want the Cashback rates matrix cell to show `5%` over `₹0.25 → 1.25%`, so each effective rate is its own entry.
52. As an owner, I want cell entries keyed by pair and ordered nominal % desc, then effective desc, then txn-count desc, so two conversions of the same % are separate tappable entries and at ₹1.00 the matrix still matches today.
53. As an owner, I want tapping a cell entry to open the transactions of that pair only, so the sheet matches what I tapped.
54. As an owner, I want the Analysis % filter sheet to keep filtering by **nominal %** only (one `5%` chip, not one chip per conversion), so the global filter still reads like the cashback master.
55. As an owner, I want card-statement cashback sheets to inherit all of the above, so statement and Analysis agree.

### Money and caps

56. As an owner, I want cashback ₹ = amount × % × point value everywhere (ledger captions, cashback-report day totals, card cycle box, caps, Excel calculated amount), so one formula rules the app.
57. As an owner, I want the cap feature to keep matching cap rules by card + nominal %, so my existing cap rules still apply.
58. As an owner, I want caps to cap the converted ₹, so a cap is a real rupee ceiling.

### Data safety and detach

59. As an owner, I want existing accounts and transactions to default to ₹1.00 silently, so upgrading changes nothing until I set a value.
60. As an owner, I want full backup to carry the new values and restore them, so a phone migrate keeps my conversions.
61. As an owner, I want an old backup without values to restore as ₹1.00, so older files still restore.
62. As an owner, I want wipe local data to clear values with the accounts, so reset is complete.
63. As an owner, I want the Excel **Accounts** sheet (export-only) to show the value column, so an export tells the truth; Excel transaction import headers are unchanged and stamps the card’s current value.
64. As an owner, I want IMPLEMENTATION and the agent ledger to describe the conversion after ship, so the next session does not rebuild it.
65. As an owner, I want one master switch that turns the whole conversion off — doorway hidden, maths back to `amount × %`, reports back to pre-feature order — so I can back out instantly without touching my data.
66. As an owner, I want the implementation to follow the `clean-maintainable-code` workflow on **every ticket** (start + end) and a **sub-agent audit** after each ticket, so the change stays small, tested, and reversible.
67. As an owner, I want to delete `features/rewardConversion/` later and, after reverting the numbered host hooks, still have the same app I had before this feature — no broken imports, no second cashback formula, no missing screens.

---

## Implementation Decisions

### Persistence

- **One value per account.** Column `accounts.reward_point_value_paise` INTEGER NOT NULL DEFAULT 100. Cashback rate master and its account-wise scope are unchanged. **Do not** add this field to `accountInputSchema` or the Account add/edit form. Feature storage: `updateAccountRewardPointValue`.
- **Snapshot on the transaction.** Column `transactions.reward_point_value_paise` INTEGER NOT NULL DEFAULT 100. **Do not** add this field to `transactionInputSchema`. Storage ignores any client-sent snapshot.
- **No `recurring_templates` column.** Templates keep `%` only. Posts stamp the account’s live value inside `createTransactionInWrite`. Template form preview uses the selected account’s live value.
- **Primary account** (stamp, apply count, apply UPDATE) — same rule as `listAnalysisLines` (`storage/local/analysis.ts` ~125–129):
  - expense → `outflow_account_id`
  - income → `inflow_account_id`
  - transfer → not restamped / not counted (transfers cannot have a cashback %)
- **There is no `transactions.account_id`.** Apply SQL must not use that identifier.

### Writes (storage stamps; screens do not)

On **create**, resolve the primary account’s current `reward_point_value_paise` and INSERT it. Paths that must all call the same helper:

1. `createTransactionInWrite` — manual New, SMS `saveSmsTransaction`, copy Save, recurring catch-up
2. `importExport/excel/commitImport.ts` — **separate INSERT**, not `createTransaction`

On **update**: keep the stored snapshot unless **cashback %** or **primary account** changed; then stamp the (new) account’s current value.

On **bulk apply** (`updateTransactionsCashbackPercentBp`): while writing the %, stamp each writable row’s primary account’s **current** value.

On **Apply to existing**: one `runDbWrite` / `withDbTransaction`:

1. UPDATE the account value
2. `UPDATE transactions SET reward_point_value_paise = ? WHERE user_id = ? AND cashback_rate_set = 1 AND ((type = 'expense' AND outflow_account_id = ?) OR (type = 'income' AND inflow_account_id = ?))`
3. `invalidatePaintsForAccounts` for that account

Button/warning count = the same WHERE (no extra filters). Hidden at 0. Templates untouched.

Writes **continue while the flag is off** (stamp live values). Display ignores them until the flag is on.

### Formula (core money, default = today’s app)

```
NEUTRAL_REWARD_POINT_VALUE_PAISE = 100

convertedCashbackMinor = round(amountMinor × percentBp × rewardPointValuePaise / 1_000_000)
```

- `cashbackAmountMinor(amount, percent)` **stays 2-arg** and equals `converted…(amount, percent, 100)` — this is the detach/kill-switch path.
- Converted helpers take `rewardPointValuePaise` **required on the converted name**, or optional 4th arg on `signedCashbackAmountMinor` **default 100**.
- Round **once** in that formula. Do not `cashbackAmountMinor` then `× value / 100` (double round).
- Neutral 100 reproduces `round(amountMinor × percentBp / 10_000)` exactly.
- **Effective rate (display only, never stored):** `effectiveBp = round(percentBp × rewardPointValuePaise / 100)` via existing `formatPercentLabel`.

`features/rewardConversion/domain/resolveValue.ts`:

```
resolveRewardPointValuePaise(stored): number {
  if (!REWARD_CONVERSION_ENABLED) return 100;
  if (stored == null || !Number.isInteger(stored) || stored < 1) return 100;
  return stored;
}
```

Every production **display/math** host passes `resolveRewardPointValuePaise(snapshot)` into the converted helper. Missed hosts stay at default 100 (safe, not converted). Ticket 03’s `hostHooks.test.ts` must list every production cashback-₹ call site that needs the 4th arg so detach and “did we miss Excel/caps/status?” stay honest.

### Analysis / cards / caps mapping

Add `rewardPointValuePaise: number` (default 100) to:

- `Transaction` (`TX_SELECT`, `TxRow`, `mapRow`)
- `AnalysisLine` (`listAnalysisLines` SELECT + map)
- `CreditCardStatusTxInput` + slim SELECT in `storage/local/creditCardStatus.ts`
- Ledger / global row presentation
- `StatementAnalysisLedgerLine` + `accountLedgerLineToAnalysisLine`
- `analysisLineToLedgerCard`

Caps: still match `accountId` + **nominal** `percentBp` (`features/cashbackCap/domain/apply.ts`). Cap **₹** uses converted `cashbackMinor`.

### Reports

- Cashback amount **By-rate panel** keys: `{ percentBp, rewardPointValuePaise } | 'none'`. Neutral (resolved 100) rows stay a **single line** `5%`.
- **By-rate row tap** filters that pair.
- **Analysis % filter sheet** (`CashbackRateFilterSheet`, title `Cashback %`): still **nominal %** keys (`CashbackReportRateKey = number | 'none'`). Keep a **separate** nominal rollup for that sheet. Do **not** feed pair rows into it (would show two `5%` chips).
- Matrix cells: pair-key `CashbackRateUsage`. `CashbackRatesCellPress`, `CashbackRateLineFilter`, `CashbackRateSheetQuery`, `filterAnalysisLinesForCashbackRate` gain optional `rewardPointValuePaise`. Exact-% tap matches the pair; row tap (percentBp null) unchanged; `noRateOnly` unchanged.
- **Sort when flag on:** nominal % desc, then effective desc, then txn-count desc; `0%` below every positive rate; `No cashback` last. Applies even when every value is ₹1.00 (By-rate panel). Matrix at ₹1.00 still matches today because pairs merge and count is the last tie-break.
- **Sort when flag off:** restore today’s `compareCashbackRateRows` (`|₹|` first, then %); matrix `usagesFrom` stays `%` desc then count. Builders take an option (e.g. `rewardConversionSort: boolean`) from the UI host that reads the flag. Do **not** import the feature from `domain/analysis`. Do not copy a second report engine.

Statement cashback reports reuse the same builders via `accountLedgerLineToAnalysisLine` (no statement-only formula).

### Display

- Pill (`ledgerPills` in `ui/components/transactionLedgerRow.ts`): feature formatter. `5%*0.25 CB` when resolved value ≠ 100; else `5% CB`; bare `0% CB`. Flag off → always the else/bare path.
- **SelectField today** sets the closed well from `selected.label` (`SelectField.tsx:273`). Sheet options stay `5%` (`cashbackRateOptionsFromBp` / `mergeCashbackSelectOptions`). Add optional **`closedValueLabel?: string`**: when set, the closed well uses it instead of `selected.label`; sheet rows still use `option.label`. `valueAccent` still appends `  ·  {signed ₹}`.
- Well text from feature formatter: New/copy/SMS → live account value; Edit → stored snapshot unless account or % changed this session; Recurring template → live; Detail → stored snapshot.
- No `*` / conversion on picker sheet rows, including the selected row.

### Reward conversion screen

- Route: `app/settings/reward-conversion.tsx` (thin) → `features/rewardConversion/ui/RewardConversionScreen`.
- `app/settings/_layout.tsx`: `Stack.Screen name="reward-conversion" options={{ title: 'Reward conversion' }}` beside `cashback-rates`.
- Doorway: `HeaderIconButton` `icon="swap-horizontal"` `accessibilityLabel="Reward conversion"` **left of** `shield-outline` in `app/settings/cashback-rates.tsx` `headerRight` (`stackHeaderActionsStyle.row`). Omit the ring when flag is false.
- Flag false on the screen: `router.replace('/settings/cashback-rates')` (Expo file routes cannot be unregistered).
- List: `listAccounts` (archived hidden). `getMasterScope(..., 'cashback_rate')`: Global → all live; Account-wise → live accounts that have ≥1 `cashback_rates` row with that `account_id`. Empty: plain empty copy. Group with `groupAccountsByTypeOrder` when `profile.groupAccountsByType`. Prior art: `MasterAccountPicker` grouping + `listRefreshPaint` / `useSoftRefreshLoading` / `LoadErrorState`.
- Editor: **not** `MasterEditorModal`. `CenteredOverlay` `bodyStyle={selectSheetStyles.sheet}` + `selectSheetStyles.sheetTitle` (account name) + `FormFooter` `safeArea={false}` `onSave={handleSubmit}` (exclusive lock). Field: `TextField` `keyboardType="decimal-pad"` — **not** `AmountField` (blank must stay distinct from typed `0`).
- Validation: integer paise in `[1, 100000]` (₹0.01–₹1,000.00), max 2 decimals; **blank/clear → 100**; typed `0` / negative / junk / too many decimals → error, stay on sheet. Zod in feature storage.
- Apply warning: `WarningDialog` (CenteredOverlay) stacked on the still-open editor — same pattern as `MasterEditorModal` + `UnsavedChangesDialog`. Confirm label may be `Update N`. `onConfirm` is the async write.

### Migration

- `SCHEMA_VERSION` 35 → 36. One additive step: `ALTER TABLE accounts ADD COLUMN reward_point_value_paise INTEGER NOT NULL DEFAULT 100` if missing; same on `transactions`. Idempotent (v30 `cashback_rate_set` pattern in `db.ts:418-429`). Stamp `advanceSchemaVersion(db, 36)` **after** success. CREATE statements gain the columns. **No backfill. No wipe. No CHECK rewrite.** Ticket 01 does **not** change `TX_SELECT` (DEFAULT 100 is enough until ticket 03).

### Backup / Excel

- `TABLE_COLUMNS` accounts + transactions gain the column. `RESTORE_COLUMN_DEFAULTS` both tables `reward_point_value_paise: 100`.
- Excel transaction **headers** unchanged. `commitImport` stamps live. Export calculated cashback **amount** uses converted helper (identical at 100).
- Excel Accounts (export-only) column `Reward Point Value` (rupees, e.g. `0.25` / `1`). Not imported.

### Agent workflow (binding)

Every ticket **starts** with `clean-maintainable-code` Phases 0–4 (Before Checklist in the ticket thread) and **ends** with Phases 6–7 plus the **sub-agent audit** in `AGENT-WORKFLOW.md`. A ticket is not done if the spec auditor reports a missing requirement or a standards auditor reports an AGENTS.md layering/hazard break. Do not start the next ticket until the current one is audited and green.

### Kill switch vs unconditional sort

- Flag **on** + all values ₹1.00: new By-rate sort (locked). Matrix still matches today (pairs merge).
- Flag **off**: pre-feature formula, strings, and By-rate `|₹|`-first sort.
- Only the doorway/route may `if (REWARD_CONVERSION_ENABLED)` in UI. Math, pills, form, reports, caps, Excel call `resolveRewardPointValuePaise` + existing builders.

---

## Tickets (dependency order)

| # | File | Blocked by | Demo |
|---|------|------------|------|
| 01 | Foundation: flag, schema, account value, screen, ring | — | Set `1 pt = ₹0.25` on a card; list shows it |
| 02 | Backup + Excel Accounts column | 01 | Backup round-trips account value; old file → ₹1.00 |
| 03 | Stamp + formula + row mapping | 01 | New txn (and Excel import) stores the card’s value; ₹ math in helpers |
| 04 | Pill, form, detail, recurring well | 03 | Ledger/form show `5%*0.25 CB` / `5%*0.25 · +₹` |
| 05 | Reports: pair rows, sort, tap-through | 03 | By-rate splits `5%` @ ₹0.50 vs ₹0.25; % filter still nominal |
| 06 | Apply to existing | 01, 03 | Warning + one write restamps; pills/reports follow after 04/05 |
| 07 | Off switch end-to-end | 04, 05 | Flag false = pre-feature app; data intact |
| 08 | Docs + README host list freeze | 02, 06, 07 | Ledger/IMPLEMENTATION/README match the phone |

---

## Testing Decisions

Good tests assert **external behaviour**: given amounts, percents, and point values, what ₹ is shown/returned; given an account value and a write path, what snapshot lands on the row; given lines, what the reports group. No stylesheet, React-state, or SQL-column-order assertions.

**Feature tests** live under `features/rewardConversion/__tests__/` (hostHooks, list filter, parse, apply predicate, resolve/flag, formatters). Extend existing core tests at the seams below.

**Money:** `domain/money/__tests__/cashbackAmount.test.ts` — 2-arg identity unchanged; converted helper; rounding; flag-off resolve → 100.

**Reports:** `domain/analysis/__tests__/cashbackRatesReport.test.ts` + `analysis.test.ts` (`buildCashbackReport`) — pair keying, nominal filter keys vs pair tap, sort on/off, neutral single-line, statement mapper carries paise.

**Pills / form:** `ui/components/__tests__/transactionLedgerRow.test.ts`; `transactionFormDerived.test.ts`; SelectField closed-label if a sibling test exists.

**Storage:** `storage/local/__tests__/transactions.test.ts` create/update/bulk; `recurringStorage.test.ts` catch-up; Excel `commitImport.test.ts`; `migrations.test.ts` default 100; account-value validation in the feature.

**Backup / Excel:** `importExport/fullBackup/__tests__/roundTrip.test.ts`, `tableColumns.*`; `exportWorkbook.test.ts` Accounts column. Snapshot round-trip of a **non-default** txn value is ticket 03 (not 02).

**Detach proof (ticket 07 + hostHooks):** flag false restores pre-feature strings/sort/₹. `hostHooks.test.ts` lists every core file that imports the feature so discard stays a checklist, not archaeology.

Seam check: **one** converted formula, **one** stamp helper, **one** line mapping, **one** resolve (flag). No second report engine, no second cache, no Account-form field.

---

## Out of Scope

- A points wallet/balance: earning, redeeming, expiry, milestone bonuses.
- Per-transaction point value override.
- Value history (the app cannot answer “what was a point worth in June”).
- Multiple reward programs or values per card.
- Changing the cashback rate master, its account-wise scope, or the cap-rule matching.
- A new Excel **transactions** column.
- Down migration / dropping columns on discard.
- The star/superscript rate marker (`*` is the multiplication join).
- SMS parsing changes.
- Restamping recurring templates from Apply.
- Putting the flag in `domain/money` (that would make discard a core edit). Core money stays default-100.

---

## Further Notes

- Restore point `3222887` is the rollback if implementation goes wrong (kill switch is for day-to-day off; discard recipe is for deleting the module).
- Prototype `prototype/reward-conversion/index.html` is chrome lock only — do not paste HTML into Expo. Spec wins over prototype copy where they differ (stacked report rows, not `5% @ ₹0.50 (2.50%)` as the only line).
- Card statement, Analysis, and global ledger reuse the same pill/report components — conversion at the line/presentation source, never per screen.
- File-format extras at ₹1.00 (backup column, Excel Accounts column) are **required** for round-trip; they are not a UI leak.
- Neutral UI leak that **is** locked: By-rate sort when the flag is on.
