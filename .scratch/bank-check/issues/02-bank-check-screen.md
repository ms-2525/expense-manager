# 02 — Bank check on the account

**What to build:** From any account, the owner scrolls to the bottom, past the months, and taps **Bank check**. They save the bank’s figure for a day and see whether it matches the balance the app already shows. Matching days are green and say **Reconciled**. Other days are red and state the gap. Nothing about the green tick on transactions changes in this ticket.

**Blocked by:** 01 — Lock today’s reconciled behaviour

**Status:** ready-for-agent

**Spec:** `.scratch/bank-check/spec.md` (everything except “The automatic tick”)  
**Workflow:** `.scratch/bank-check/AGENT-WORKFLOW.md`

## Siblings to copy

- The account page’s dashed **Recent Transactions** button, for the new button’s look. Place Bank check **after** the month list, not under Recent Transactions.
- The account’s existing balance for a date (opening plus transactions on or before that day, same sign the owner already sees, including a credit card).
- Amount and date fields, the centered popup with Cancel / Save / Delete, and the double-tap lock used by other saves.
- Full backup’s table list, so a new saved row is backed up and restored with the rest of the ledger.
- Soft refresh: a failed reload keeps the last list on screen.

## Behaviour

- Every live account type has the button: bank, cash, wallet, and credit card. Each account has its own days.
- One amount per calendar day. Saving that day again updates it. Delete removes it.
- A date before the account’s opening date cannot be saved.
- Match: green wash, centered **Reconciled**. No transaction name on that line.
- Mismatch: red wash, app figure in red, centered gap (“App is {amount} more” or “App is {amount} less”). Do not say “Reconciled off”.
- No link to the transactions of that day.
- Popup shows the saved amount when the day already has one, then “Save updates it.” While the amount is filled in, the popup centers **Reconciled** or the gap, same words as the card.
- Saved days survive full backup and restore. An existing ledger is not wiped. Excel import and export are unchanged.
- Ticket 01’s tests still pass. No transaction tick is added, removed, or rewritten.

## Tests (exhaustive for this ticket)

- Logic: match, app higher, app lower, zero, paise, opening-only day, date on the opening day, date before opening, card sign equal to the balance the screen already shows.
- Data: insert, update same day, second day, delete, reject a second row for the same account and day, backup round-trip, upgrade of an existing database without losing transactions.
- UI state: empty list, one match, one mismatch, edit pre-fills the saved amount, delete, save disabled before the opening date, button sits after the months.

## Do not

- Turn any transaction tick on or off.
- Re-sum the balance inside the screen.
- Add an Excel column.
- Copy the HTML preview as the layout source.

## Verify

- [ ] Acceptance behaviour above is true on a sample account and on a credit card.
- [ ] Ticket 01’s tests still pass without edits that weaken them.
- [ ] `npm.cmd test` and `npm.cmd run typecheck` pass.
- [ ] `docs/IMPLEMENTATION.md` describes the button, the list, and the popup.
- [ ] Devil’s-advocate verdict on this ticket is **Clear**.
