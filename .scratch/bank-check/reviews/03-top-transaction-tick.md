# Devil’s advocate — ticket 03 (top transaction tick)

**Verdict: Clear.** Ticket 04 stays closed until you ask for it.

The account pages are safe to keep using. When a saved bank day matches, the usual green tick appears on the top transaction of that same day, on that account only. A tick you turned on yourself stays if you change the amount or delete the day. With no saved bank days, a hand-ticked transfer still shows on both accounts, and Excel is unchanged.

Each locked rule below is true in the code. The test named with it goes red if that rule is taken out.

- A matching day ticks the top transaction of that same calendar day on that account. Later time sits above earlier time. A transaction with no time sits at the bottom of that day, the same way the account list already sorts. Earlier days stay unticked. Rule tests for later-time, no-time, and “not the row under it”; ledger tests “ticks only the top row” and “does not tick transactions on earlier days”.
- A matching day with no transaction still says **Reconciled** on the card, and nothing is ticked. The card wording comes from the amount comparison, which does not look at the transaction list. The “ticks nothing when that day has no transaction” tests cover the empty day.
- Two transactions on that day: only the top one is ticked. Same top-row tests.
- A transfer ticked by Bank check on one account stays off the other account. Ledger test and Home test.
- The hand tick and the Bank check tick are two reasons for the same green tick. The row shows it when either reason applies. Bank check never writes the hand flag. One badge when either reason is on; ledger test “never writes the shared hand flag”; bank-check files are locked so they do not touch `is_reconciled`.
- Editing the amount so the day no longer matches, or deleting the day, removes only the Bank check tick. A hand tick on that same transaction stays. Ledger tests for the delete and for the amount change.
- The tick stays while any matching saved day still points at that row, and turns off when none do. Two different dates do not share one top row: each date has its own top, and the books keep one amount per account per day. Deleting one of two matching days is tested on the ledger (the other day’s tick stays). The rule also keeps the tick when two amounts are supplied for one date and either amount matches.
- Turning Reconciled off on the transaction clears the hand tick only. A matching bank day still shows the tick on that account’s lists. Ledger test after untick, and the badge test with only the bank reason.
- With no saved bank days, today’s tick is unchanged, including a hand-ticked transfer on both accounts. Search still filters on the hand flag. Home’s last-transaction tick follows that same flag. Excel has no new column. Ticket 01’s list, Home, and Search assertions are still present.
- The screen does not choose the row. That choice lives in one module (`bankCheckTickTransactionIds`), used by the account ledger and by Home. The lists draw the existing green tick. The balance is the same through-the-day balance the account already shows. There is no second tick badge and no second balance formula.
- Saved bank days and the hand flag both come back from a full backup, and an existing ledger is not wiped when the new table is added. The Bank check tick is calculated from those two, so it comes back with them. Backup round-trip and the upgrade test.

## Concerns

Concern:
Severity: Note
What I see: The Bank check tick is attached on that account’s own lists (month list, Recent, the account header, and Home when that row is the account’s latest transaction). The Transactions tab, Search, and Analysis keep the hand tick only. Excel still exports the hand flag and has no bank-check column.
What the owner would notice: After a matching day, the green tick is on that account’s list. The same transaction on the Transactions tab has no tick unless it was ticked by hand. An Excel export still says No when the tick came only from Bank check.
What to do: No code change. The locked spec keeps the tick on that account, and it keeps Excel as it is. If you want the tick on the Transactions tab as well, say so in plain words.

## Evidence

- `npm.cmd test`: 507 suites, 3564 tests passed.
- `npm.cmd run typecheck`: clean.
- `npm.cmd test -- ui/accounts/__tests__/bankCheckTickList.test.tsx` : 9 tests passed. That file hands the tick flag to the card. It would still pass if the rule that chooses the row were removed. It is not the proof. The proof is `domain/bankCheck/__tests__/bankCheckTick.test.ts` and `storage/local/__tests__/bankCheckTickLedger.test.ts`, which assert the chosen transaction and the hand flag. Those files were not edited to force a failure.
- Ticket 02’s button is still after the month list. Its list, popup, saved days, backup, and Excel tests passed in the full run.

## NOT checked

- A tap-through on a phone.
