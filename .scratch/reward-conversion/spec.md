# Reward point conversion — locked spec

**Date:** 2026-09-14  
**Status:** ready-for-agent  
**Labels:** `enhancement`, `ready-for-agent`  
**Tracker:** local markdown (this folder)  
**Prototype (chrome lock — do not copy HTML):** `prototype/reward-conversion/`  
**Source:** Owner grilling session (2026-09-14); every decision below was confirmed round by round.

---

## Problem Statement

Many credit cards earn **reward points**, not rupees. One point may be worth ₹0.25, ₹0.50, or ₹1. The app only speaks percentages: cashback ₹ = amount × %. A card that pays “5% in points” where 1 point = ₹0.25 is really paying 1.25%. Today the owner has to do that translation in their head on every transaction, and then the Analysis reports claim a 5% cashback rate when the real value is a quarter of it. There is nowhere in the app to say what one point is worth, and nothing remembers it for the next transaction.

## Solution

One reward point value per account: **1 pt = ₹X** — default **₹1.00**, so every account without points keeps behaving exactly as today. Cashback ₹ = amount × cashback % × point value. The existing cashback % quick-picks are untouched.

Values are managed on a new **Reward conversion** screen, opened from a new ring on the **Cashback rates** header (beside the cap-rules shield). The list shows live accounts: all of them when the cashback master is Global; only accounts with at least one scoped rate when it is Account-wise; grouped by account type when the **Group accounts by type** preference is on. Rows read `1 pt = ₹0.25` (`₹1.00` muted as the default).

Transactions **snapshot** the card’s value when they are created — exactly how the cashback % is copied onto each transaction today — so changing a card’s value never restamps history. Every new transaction (manual, SMS Add, Excel import, recurring post, copy) reads the card’s **current** value at creation. Recurring templates store no value: their posts read the card live.

When a value changes, the editor offers **Apply to existing cashback…**, which first shows a warning with how many transactions (and recurring templates, none) will be affected, then restamps every existing transaction on that account that has a cashback % set (0% included).

Display: the ledger pill becomes `5%*0.25 CB` (plain `5% CB` at ₹1.00); the form’s Cashback % field reads `5%*0.25` with the signed ₹ cashback as its field accent (no caption under the amount); the detail prints the same field snapshot; both cashback reports split into rows per cashback + conversion pair, sorted by cashback % then effective rate (highest first), and print the effective rate.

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
41. As an owner, I want the transaction detail to show `5%*0.25`, so the exact number behind the cashback is always inspectable.
42. As an owner, I want the form’s Cashback % field to show `5%*0.25` (no ₹) for the selected account, so I understand the point maths before saving.
43. As an owner, I want the signed ₹ cashback to stay the **accent of the Cashback % field itself** (the app’s `SelectField` value accent, `5%*0.25 · +₹25.00`) and no caption under the amount, so the form matches how it works today.
44. As an owner, I want no star/superscript marker anywhere, so nothing has to be decoded.

### Reports

45. As an owner, I want the Cashback amount report’s “By rate” panel to have one row per cashback + conversion pair, sorted by cashback % then effective rate (highest first), so `5% @ ₹0.50` leads `5% @ ₹0.25` and the two never merge.
46. As an owner, I want each row to stack `5%` with `1 pt = ₹0.25 · effective 1.25%`, so the row shows both parts and the outcome.
47. As an owner, I want each row to keep its ₹ amount and transaction count, so the report still answers “how much at this rate”.
48. As an owner, I want a neutral (₹1.00) row to stay a single line (`5%`), so unchanged cards do not grow taller.
49. As an owner, I want `0%` and `No cashback` rows unchanged and last — `0%` below every positive rate, `No cashback` at the very bottom — so those buckets stay out of the way.
50. As an owner, I want tapping a pair row to filter the list to exactly that pair, so the drill-down matches the row.
51. As an owner, I want the Cashback rates matrix cell to show `5%` over `₹0.25 → 1.25%`, so each effective rate is its own entry.
52. As an owner, I want cell entries keyed by pair and ordered the same way (cashback % then effective rate, highest first), so two conversions of the same % are separate tappable entries.
53. As an owner, I want tapping a cell entry to open the transactions of that pair only, so the sheet matches what I tapped.
54. As an owner, I want the Analysis % filter sheet to keep filtering by nominal %, so the global filter still reads like the cashback master.
55. As an owner, I want card-statement cashback sheets to inherit all of the above, so statement and Analysis agree.

### Money and caps

56. As an owner, I want cashback ₹ = amount × % × point value everywhere (ledger, day totals, cards, caps, exports), so one formula rules the app.
57. As an owner, I want the cap feature to keep matching cap rules by card + nominal %, so my existing cap rules still apply.
58. As an owner, I want caps to cap the converted ₹, so a cap is a real rupee ceiling.

### Data safety

59. As an owner, I want existing accounts and transactions to default to ₹1.00 silently, so upgrading changes nothing until I set a value.
60. As an owner, I want full backup to carry the new values and restore them, so a phone migrate keeps my conversions.
61. As an owner, I want an old backup without values to restore as ₹1.00, so older files still restore.
62. As an owner, I want wipe local data to clear values with the accounts, so reset is complete.
63. As an owner, I want the Excel **Accounts** sheet (export-only) to show the value column, so an export tells the truth; Excel transaction import is unchanged and stamps the card’s current value.
64. As an owner, I want IMPLEMENTATION and the agent ledger to describe the conversion after ship, so the next session does not rebuild it.
65. As an owner, I want one master switch that turns the whole conversion off — doorway hidden, maths back to `amount × %` — so I can back out instantly without touching my data.
66. As an owner, I want the implementation to follow the `clean-maintainable-code` workflow, so the change stays small, tested, and reversible like every other feature.

## Implementation Decisions

- **One value per account.** Stored on the account (`reward_point_value_paise`, integer minor units, default 100 = ₹1.00). The cashback rate master and its account-wise scope are unchanged.
- **Snapshot on the transaction.** `transactions` gains `reward_point_value_paise` (default 100). The value is stamped by the **storage write path**, not by screens: on create (manual/SMS/Excel/recurring post/copy) it resolves the transaction account’s current value; on update it keeps the stored value unless the cashback % or the account changes; bulk apply stamps each account’s current value while applying the %.
- **No recurring template column.** Templates keep storing only the %; posts resolve the account value at posting time. Template previews use the account’s current value.
- **Formula (pure domain, integer money only):** `cashbackMinor = round(amountMinor × percentBp × rewardPointValuePaise / 1_000_000)`. Neutral 100 reproduces today’s `amountMinor × percentBp / 10_000` exactly.
- **Effective rate (display only):** `effectiveBp = round(percentBp × rewardPointValuePaise / 100)` formatted with the existing percent formatter. It is never stored.
- **Analysis line carries the value.** The analysis line mapping adds `rewardPointValuePaise` (default 100), so every domain report builder and card-status computation derives converted ₹ without touching SQLite.
- **Report keys become pairs.** The Cashback amount report rate key becomes `{ percentBp, rewardPointValuePaise } | 'none'`; the Cashback rates matrix map is keyed by percent + value; both tap-through filters accept the pair so the drill-down matches the tapped row/cell exactly. **Sorting (replaces the old largest-|₹|-first order):** nominal % descending, then effective rate descending; `0%` sits below every positive rate and `No cashback` is last.
- **Display rules.** Transaction surfaces print the point value as a plain number, no currency, joined with `*` (never a middle dot — it reads as two dots next to the decimal): ledger pill `{percent}*{value} CB` (`5%*0.25 CB`) when value ≠ 100, else `{percent} CB`; bare `0% CB`. This applies to preset and free-typed % alike (the value is the account’s, not the rate’s). The form’s Cashback % value line reads `5%*0.25`, and the signed ₹ cashback stays the field’s value accent (inside the Cashback % field — `SelectField` `valueAccent`, line reads `5%*0.25 · +₹25.00`) — never a caption under the amount; the picker **sheet options stay plain percentages** (`5%`). Detail uses the same read-only field (`5%*0.25 · +₹6.25`). The Reward conversion screen and sheet keep the rupee definition (`1 pt = ₹0.25`). Reports print `₹0.25 → effective 1.25%`. Neutral rows/cells keep their current single-line shape. No star/superscript anywhere; the only `*` is the multiplication join.
- **Reward conversion screen and sheet.** New route `settings/reward-conversion` registered beside `settings/cashback-rates`; doorway is a new `HeaderIconButton` ring (conversion glyph) on the Cashback rates header, left of the shield. Screen uses the standard soft-refresh paint + inline error pattern; sheet is an overlay editor (CenteredOverlay + sheet title style + `FormFooter safeArea={false}`), never a nested Modal under scroll. Apply confirmation uses `WarningDialog`.
- **Apply write.** One transaction (single exclusive write) updates the account value and `UPDATE transactions SET reward_point_value_paise = ? WHERE account_id = ? AND cashback_rate_set = 1`, then invalidates that account’s paints. The count shown in the button/warning is the same `cashback_rate_set = 1` count read when the sheet opens.
- **Validation.** Written value must be an integer in `[1, 100000]` paise (₹0.01–₹1,000.00), max 2 decimals in the input; blank/reset = 100. Zod at the storage boundary; storage computes the snapshot itself and ignores client-sent snapshots.
- **Migration.** One additive step (SCHEMA_VERSION 35 → 36): `ALTER TABLE accounts ADD COLUMN reward_point_value_paise INTEGER NOT NULL DEFAULT 100` and the same on `transactions`; idempotent, stamped after success; `CREATE` statements gain the columns for new installs. No backfill. No `recurring_templates` column.
- **Backup / Excel.** Full backup column lists gain both columns; restore falls back to 100 when absent (older files). Excel transaction export/import is unchanged (import stamps live). The export-only Excel **Accounts** sheet gains a `Reward Point Value` column for visibility; it is not imported.
- **Docs.** `docs/IMPLEMENTATION.md` (cashback + schema rows) and `AI_LEDGER.md` (cashback section) update in the same change set. No PRD change required (PRD is intent, this is as-built).
- **Clean-maintainable-code skill.** The implementation follows the `clean-maintainable-code` workflow: parse intent, match the existing patterns named here, make surgical changes through the right layers, add the regression tests below, run `npm test` + `npm run typecheck` before claiming done, and keep `AI_LEDGER.md` honest. No drive-by refactors and no parallel systems.
- **Kill switch (one flag, module-shaped).** One exported boolean in the money domain (`REWARD_CONVERSION_ENABLED`, default `true`) gates the whole feature. When `false`: the Cashback rates doorway ring and the Reward conversion route are hidden, and every cashback ₹ / percentage display resolves with the neutral value (100 paise), so the app behaves exactly as before this feature. Stored columns stay untouched — no data revert and no migration down. The flag lives in the money domain (not a `features/` folder) so domain, storage and UI can all read it without a features→core cycle. No screen adds its own conditional.

## Testing Decisions

Good tests assert **external behaviour**: given amounts, percents, and point values, what ₹ is shown/returned; given an account value and a write path, what snapshot lands on the row; given lines, what the reports group. No stylesheet, React-state, or SQL-column-order assertions.

**Primary seam — one resolver, pure:** the cashback money helpers (amount, effective rate, formatting, snapshot read/write pair) and the analysis report builders are where every decision is visible. Extend the existing tests:

- `domain/money/__tests__/cashbackAmount.test.ts` — conversion math, neutral-default identity, rounding, effective bp, form/signed/ledger helpers. Flag off: cashback equals the pre-feature formula and the doorway is not rendered.
- `domain/analysis/__tests__/cashbackRatesReport.test.ts` and `analysis.test.ts` (`buildCashbackReport`) — pair keying, effective labels, sort order (% then effective, both descending; `0%` and no-rate last), neutral single-line, filtering by pair.
- `ui/components/__tests__/transactionLedgerRow.test.ts` — pill `5%*0.25 CB`, `5% CB`, `0% CB`.
- Reward conversion list filter + grouping (prior art: `ui/masters/__tests__/MasterAccountPicker.scroll.test.tsx`): Global shows all live accounts; Account-wise hides accounts with zero scoped rates; grouped headers follow the profile preference.

**Storage seam — snapshot rules (prior art: `storage/local/__tests__/transactions.test.ts`, `payeesAndCashback.test.ts`):**

- Create stamps the account’s current value; update keeps it unless %/account change; bulk apply stamps; recurring catch-up posts the value current at post time; Excel import stamps.
- Account value CRUD + validation (0, negative, >2 decimals, max) and the apply-to-existing update in one write.
- Migration default 100 on both tables (`storage/local/__tests__/migrations.test.ts`).

**Backup / export (prior art: `importExport/fullBackup/__tests__/roundTrip.test.ts`, `tableColumns.*` tests, `exportWorkbook.test.ts`):** new columns round-trip; old files restore as 100; Accounts sheet column present.

**Screen-level:** only where an existing test already covers the surface (rate report component tests, `transactionFormDerived.test.ts` hint/caption). UI tests must not re-implement the math.

Seam check for the owner: the rule lives in **one resolver** (pure money + storage stamp) and **one line mapping**; screens and reports only format. No new report engine, no second cache.

## Out of Scope

- A points wallet/balance: earning, redeeming, expiry, milestone bonuses.
- Per-transaction point value override.
- Value history (the app cannot answer “what was a point worth in June”).
- Multiple reward programs or values per card.
- Changing the cashback rate master, its account-wise scope, or the cap-rule matching.
- A new Excel transactions column (import stamps the card’s current value).
- The star/superscript rate marker (dropped in favour of printing the value; the `*` in `5%*0.25` is the multiplication join, not a marker).
- SMS parsing changes.
- Restamping recurring templates from the Apply button (they read live).

## Further Notes

- Owner decisions worth preserving: copy-on-save (not live read) for transactions; one value per account; Apply is a button + count warning, never a silent tick; templates untouched; pill prints the value; report rows are flat per pair; one master switch turns the feature off cleanly.
- Restore point: the app is committed and pushed **before** this change, so an implementation that goes wrong can be reverted with a single revert of the feature commit (the kill switch is for day-to-day off, the checkpoint is for rollback).
- The prototype `prototype/reward-conversion/index.html` is a **chrome lock only** — screens and copy may be lifted, HTML must not be pasted into Expo.
- Card statement, Analysis, and global ledger all reuse the same pill/report components, so the conversion must be applied at the line/presentation source — never per screen.
