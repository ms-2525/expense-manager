# Bank check — locked behaviour

Owner-approved from the phone preview. Do not relitigate this. The preview HTML is not production chrome.

## Where it lives

On every account (bank, cash, wallet, and credit card), the account page gains one **Bank check** button. It is the same kind of dashed button as **Recent Transactions**. It sits at the **end of the page, after the month list**. Recent Transactions stays where it is.

The button opens a **Bank check** list for that account only.

## A saved day

- The owner types one bank amount for one calendar day.
- Saving the same day again updates that amount.
- A saved day can be changed or deleted.
- A date before that account’s opening date is refused, and the screen says the account starts on its opening date.
- The app’s figure for that day is the same signed balance the account already shows for that date: opening balance plus every transaction on or before that day. Do not invent a second balance formula. A credit card uses the same sign the owner already sees on that account.

## The day card

- The bank date is the heading.
- **Same date:** a small mark under that date when the app balance is from the bank date.
- **Earlier balance:** one gold line, “App balance is from {date}, the last transaction.” When nothing is posted on or before the bank date, the line names the opening-balance date instead.
- **Match:** green-tinted card. The word **Reconciled** is centered. No transaction name on that line.
- **Mismatch:** red-tinted card. The gap is centered, in everyday words (the app is a stated amount more, or a stated amount less). The app figure is shown in red. Do not write “Reconciled off”.
- No “Transactions up to this day” link.
- Tints use the app’s existing income-green and expense-red washes, not new colours.

## The add / edit popup

- Date and bank amount, same field chrome as the rest of the app.
- Under the bank amount, a read-only **App** figure for the selected date. It is the same signed balance the account already shows. Positive is green, negative is red. Changing the date updates it. The first open shows that date’s figure, not another day’s.
- Changing the date replaces the bank amount with that date’s saved figure, or clears it when the date has none. The App figure becomes that day’s balance. The bank amount uses the same +/−, currency, and green or red as the App figure.
- If that day already has a figure, two centered lines say “This day already has a figure of {amount}.” and “Save updates it.” The amount is green or red by its sign. Save updates that day.
- While typing, a match shows centered **Reconciled**. A mismatch shows the centered gap. A mismatch does not say “Reconciled off”.
- Edit can delete the day.
- Save cannot be double-tapped into two rows.

## The automatic tick (ticket 03 only)

When a saved day **matches**, the green reconciled tick turns on for **one** transaction:

- It is on **this account only**.
- If that calendar day has a transaction, it is the transaction at the **top of that day’s section** in the account transaction list (latest time that day sits above earlier times; a transaction with no time sits at the bottom of that day, same as today).
- If that calendar day has no transaction, it is the top transaction of the **latest earlier day** that has one. The card still says **Reconciled**. A transaction dated after the bank day does not take this tick; it needs a hand tick or its own matching bank day. A bank day before every transaction ticks nothing.

A transfer is one transaction shared by two accounts. The automatic tick shows only on the account whose bank day matched. The other account’s lists do not gain that tick.

## Hand tick vs Bank check tick

These are two reasons a row can show the green tick. The row shows the tick when **either** reason applies.

1. **Hand tick** — the owner turned Reconciled on themselves. This is today’s flag. Bank check never writes it.
2. **Bank check tick** — this account has a matching saved day that points at this row (that day’s top transaction, or the latest earlier day’s top transaction when the bank day is empty).

Deleting a bank amount, or editing it so the day no longer matches, removes only reason 2 for the transaction that day pointed at. Reason 1 stays. If the tick was visible only because of Bank check, it disappears. If the owner had already ticked it by hand, it stays on.

With **no** saved bank days, every screen that shows the reconciled tick behaves exactly as it does today, including a hand-ticked transfer showing on both accounts.

Unticking the checkbox on the transaction turns off the hand tick only. A matching bank day can still show the tick on that account’s lists.

## Out of scope

- Excel columns (do not add bank days; do not change how reconciled import/export works today).
- Red or green amounts on the transaction list. Colour stays on the Bank check cards.
- A second running-balance helper.
- Treating the HTML preview as the UI to copy pixel-for-pixel. Copy shipped components.

## Must survive

Saved bank days are part of the ledger. A full backup and restore brings them back. An existing phone keeps its transactions when this is added. New installs work too.
