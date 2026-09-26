# Devil’s advocate — ticket 04 (whole-feature review)

**Verdict: Clear.** Bank check is safe to keep using. With no saved bank days the app behaves as it did before this feature, and every locked rule below is backed by a test that goes red if that rule is removed.

## What I re-ran on this machine, this session

- `npm.cmd test` — **507 suites, 3564 tests, all passed.**
- `npm.cmd run typecheck` — **clean.**
- Proof commands (these fail if the feature is removed):
  - `npm.cmd test -- domain/bankCheck storage/local/__tests__/bankCheckTickLedger.test.ts` — 3 suites, 62 tests passed.
  - `npm.cmd test -- storage/local/__tests__/bankCheckDays.test.ts storage/local/__tests__/reconciledTickToday.contract.test.ts` — 2 suites, 15 tests passed.
- Weak-prop command (stays green even if the tick rule, the button, or the saved day were removed — it is **not** the proof): `npm.cmd test -- ui/accounts/__tests__/bankCheckTickList.test.tsx ui/accounts/__tests__/BankCheckList.test.tsx domain/bankCheck/__tests__/bankCheck.test.ts` — 3 suites, 38 tests passed.

## Line-by-line re-check (code + a test that would fail if removed)

1. **No saved days → today’s hand tick, both transfer legs, Search/Home/Excel unchanged, ticket 01 tests intact — Agree.**
   Code: `bankCheckTickTransactionIds` returns empty with no days; `showsReconciledTick(hand, false)`; Home skips when an account has no days (`storage/local/transactionHomeMoney.ts` 210–229); Search and Excel code untouched.
   Tests: `storage/local/__tests__/bankCheckTickLedger.test.ts` “with no saved days keeps today’s hand-tick behaviour exactly” and “shows a hand-ticked transfer on both accounts when no days are saved”; `domain/transactions/__tests__/transactionSearch.test.ts` reconciled table; `importExport/excel/__tests__/*`; `ui/components/__tests__/reconciledTickToday.test.tsx`.
   Ticket 01 note: `storage/local/__tests__/reconciledTickToday.contract.test.ts` was updated **by design** when the button landed (its own header says so). It now asserts the flag stays on the transaction, no bank-check code writes `is_reconciled`, and the button sits after the months. The search and Excel files gained assertions, none were removed. Not weakened.

2. **Dashed Bank check button at the end of every account page, after the month list; Recent Transactions unmoved — Agree.**
   Code: `app/accounts/[id]/ledger.tsx:382–389` (`ListFooterComponent`) vs Recent Transactions in the list header at 282–285. Unconditional, so bank / cash / wallet / credit card all get it.
   Test: the contract test’s `recent < months < bank` source-order check fails if the button is removed or moved before the months.

3. **One amount per account per day; save again updates; delete removes; before-opening refused — Agree.**
   Code: unique index `idx_bank_check_days_account_date` (`storage/local/schema.ts:134`); `prepareWrite` / `saveBankCheckDay` / `deleteBankCheckDay` in `storage/local/bankCheckDays.ts`; editor also disables Save and limits the date picker.
   Tests: `storage/local/__tests__/bankCheckDays.test.ts` insert / update-same-day / duplicate-refused / delete / before-opening / opening-day.

4. **App figure is the balance the account already shows; the screen does not re-sum — Agree.**
   Code: `getAccountBalancesThroughDates` / `getAccountBalanceMinorOnDate` → `balanceMinorThroughDate` → `currentBalanceMinor` → `computeRunningBalances` — the same engine `getAccountLedger` uses.
   Tests: `bankCheckDays.test.ts` credit-card sign test asserts equality with `balanceMinorThroughDate` and `computeRunningBalances`; `domain/money/__tests__/balanceThroughDate.test.ts`.

5. **Green Reconciled card; red gap card with red app figure; no “Reconciled off”; no txn name / day link — Agree.**
   Code: `compareBankBalance` owns the words; `BankCheckDayCard` uses `moneyFlow` washes, centered status, `moneyNegative` on the app figure when gap.
   Tests: `domain/bankCheck/__tests__/bankCheck.test.ts` table (incl. `not.toContain('Reconciled off')`); `ui/accounts/__tests__/BankCheckList.test.tsx` washes, red figure, absent link text.

6. **Popup uses the app’s date/amount fields, Cancel/Save/Delete, same double-tap lock, existing-figure line, card-identical preview — Agree.**
   Code: `BankCheckEditor` composes `DateField`, `AmountField`, `FormFooter` (shared `createExclusiveActionLock`), `WarningDialog`; preview label is the same `compareBankBalance` output as the card.
   Tests: `ui/accounts/__tests__/BankCheckEditor.test.tsx`; `bankCheck.test.ts` editor-model cases; the lock itself is covered by `ui/recurring/__tests__/exclusiveActionLock.test.ts`, and the storage unique index makes a duplicate row impossible regardless.

7. **Top-of-day tick only, that account only; later time above earlier; no-time last; earlier days untouched; empty day ticks nothing; two rows → top only — Agree.**
   Code: `topTransactionIdByDate` (`sortLedgerInputs`, same order as `TX_ORDER`); `bankCheckTickTransactionIds`.
   Tests: `domain/bankCheck/__tests__/bankCheckTick.test.ts` (later time, no time, only row, earlier days, empty day, two rows); `storage/local/__tests__/bankCheckTickLedger.test.ts` ledger-level equivalents.

8. **A transfer ticked by Bank check stays off the other account — Agree.**
   Code: per-account deltas and per-account days; the flag is on the ledger line, not the transaction.
   Tests: domain transfer case; ledger transfer case; Home transfer case.

9. **Two reasons, one green tick; bank never writes the hand flag; delete/mismatch remove only the bank reason; unticking clears the hand reason only — Agree.**
   Code: read-time `bankCheckTick` + `showsReconciledTick`; no file under the bank-check paths writes `is_reconciled` (locked by the contract test).
   Tests: ledger “never writes the shared hand flag”, “keeps a hand tick when the bank day is deleted”, “removes only the Bank check tick when the amount stops matching”, “leaves the hand tick visible after the owner unticks it”; `ui/accounts/__tests__/bankCheckTickList.test.tsx` one-badge table.

10. **Two saved days sharing a top transaction: tick stays while any matches — Agree.**
    Code: days are unioned; storage enforces one row per account per day (unique index), so a shared top only arises on the same date, which the union handles.
    Tests: `bankCheckTick.test.ts` union case; ledger two-days-one-deleted case.

11. **Backup/restore keeps days; existing ledger not wiped; Excel unchanged; failed reload keeps last list — Agree.**
    Code: backup column list / insert order / orphan check; migration v37 `CREATE IF NOT EXISTS`; `listRefreshPaint` in the list.
    Tests: `importExport/fullBackup/__tests__/bankCheckRoundTrip.test.ts`; `storage/local/__tests__/migrations.test.ts` v37; `BankCheckList.test.tsx` soft-refresh cases; the Excel source-walk test in `bankCheckDays.test.ts`.

12. **One rule module; no second balance formula, tick badge, or dashed style — Agree.**
    Code: `domain/bankCheck` owns match, gap, and top-of-day; `balanceMinorThroughDate` is the single balance helper; one `ReconciledCheckBadge`; `DashedFieldButton` reused. Nothing parallel found in `ui/`, `storage/`, or `features/`.

## Concerns

Concern:
Severity: Note
What I see: Editing a saved day and moving its date onto a date that already has a figure updates the **other** day’s amount and leaves the edited day behind instead of moving it (`saveBankCheckDay`, covered by the “updates the day in the date field and leaves the other day” test).
What the owner would notice: Two days are saved; they open one, change its date to the other’s date, save, and the day they were editing still exists with its old amount.
What to do: No code change now. If the owner wants a date change to move the day, that is a ticket 02 decision, not a ticket 04 fix.

Concern:
Severity: Note
What I see: The Bank-check tick is drawn on that account’s own lists (month hub card, month list, Recent, card statement, Home last txn). The Transactions tab, Search, Analysis, and Excel keep the hand flag only, so a tick that came only from Bank check shows as “Reconciled: No” in Excel.
What the owner would notice: The green tick appears on the account’s list but not on the same transaction in Search, and an export says No.
What to do: No code change. This matches the locked spec (“this account only”, “Excel columns out of scope”). If the owner wants the tick on global lists, that is a new request in plain words.

Concern:
Severity: Note
What I see: The popup’s own “This account starts on …” line uses the display format (01-08-2026), but the storage refusal message thrown at the write boundary uses the raw ISO date (`bankCheckStartsOnMessage('2026-08-01')`).
What the owner would notice: In the rare case the save boundary rejects the date, the error line reads the date the other way round from the rest of the app.
What to do: No code change now. If it is ever seen, format the message at the display boundary in a return to ticket 02.

Concern:
Severity: Note
What I see: Tickets 01–03 exist only as uncommitted working-tree changes, mixed with unrelated feature edits (cashback suggestions, tray summary, remarks, etc.). The workflow asked for a start SHA per ticket and an undo path; there is none.
What the owner would notice: Nothing today — but a future reset or branch switch would silently lose Bank check along with the other uncommitted work.
What to do: When the owner asks, commit the Bank check feature as its own commit so it has a rollback point.

## Tap steps (bank account plus a transfer)

1. Home → tap the bank account (for example HDFC). The account page opens on the months list.
2. Scroll past the month cards to the bottom. Tap the dashed **Bank check** field.
3. Tap **+** (top right). Keep the date on a day that has a transaction.
4. Type the bank’s figure for that day. If the centered line says “App is ₹… more / less”, change the amount by that difference until it says **Reconciled**. Tap **Save**.
5. The list shows a green card with **Reconciled** centered.
6. Tap the back arrow, tap that month, and find that day. The top row of that day (the latest time) now carries the usual green tick.
7. Home → tap the transfer’s **other** account → open its list. The same transfer row has **no** new tick.
8. Now make the hand reason visible: open the ticked transaction → **Edit** → turn **Reconciled** on → **Save**. The row still shows one tick.
9. Back to the bank account → **Bank check** → tap the saved day card → **Delete** → confirm **Delete**. The row still shows the tick — that is the hand tick, with the Bank check reason gone.
10. To prove the Bank check tick really went: open that transaction → **Edit** → turn **Reconciled** off → **Save**. The tick disappears.

## NOT checked

- No on-device tap-through (the steps above are from the code and tests, not a phone run).
- No real bank statement / real-money amount.
- Performance with a very large ledger and many saved days.
