# 03 — Tick the top transaction of that day

**What to build:** When a saved bank day matches, the green tick appears on the one transaction at the top of that day’s section, and only on the account the owner checked. If they change the amount so the day no longer matches, or they delete the day, that Bank check tick goes away. A tick they turned on themselves stays on.

**Blocked by:** 02 — Bank check on the account

**Status:** done — devil’s-advocate verdict **Clear** (`../reviews/03-top-transaction-tick.md`)

**Spec:** `.scratch/bank-check/spec.md` (“The automatic tick” and “Hand tick vs Bank check tick”)  
**Workflow:** `.scratch/bank-check/AGENT-WORKFLOW.md`

## Siblings to copy

- The account transaction list’s existing day order. The top row of a day is the one that list already puts first (later time above earlier time; a row with no time at the bottom of that day).
- The existing green tick badge. Do not draw a second style of tick.
- Ticket 02’s match rule. The screen does not decide which row is ticked.

## Behaviour

- A matching day ticks the top transaction **of that calendar day** on **this account**. Transactions on earlier days are not ticked just because they fall before the bank date.
- A matching day with no transaction still says **Reconciled** on the card and ticks nothing.
- Two transactions on that day: only the top one is ticked. The one under it is not.
- A transfer ticked by Bank check on account A does not show that tick on account B.
- A hand tick is never written by Bank check. Visible tick = hand tick **or** this account’s Bank check tick.
- Edit the bank amount so the day no longer matches → the Bank check tick for that day’s top transaction turns off. A hand tick on that same transaction stays.
- Delete the bank amount → same as an edit that stops matching. Only the Bank check tick is removed.
- Two saved days that share the same top transaction: the Bank check tick stays while **any** of those days still matches. It turns off when none of them match.
- With no saved bank days, ticket 01’s behaviour is unchanged, including a hand-ticked transfer on both accounts.
- Turning the checkbox off on the transaction clears the hand tick only. A matching bank day can still show the tick on that account’s list.

## Tests (exhaustive for this ticket)

- Logic: top of a day, two times on one day, date-only row under a timed row, no row that day, transfer leg only on the checked account, hand tick preserved when the bank day is deleted, hand tick preserved when the amount stops matching, Bank check tick removed in both of those cases, two days sharing one top transaction.
- Data: the Bank check tick is stored so it can be told apart from the hand tick; deleting the day does not clear the hand flag; backup restore keeps both.
- UI state: list shows one tick when either reason applies; the other account’s transfer row does not gain the Bank check tick; Home’s last-transaction tick follows the same visible rule and does not light up for the wrong account.

## Do not

- Set the shared hand-tick flag to express a Bank check match (that would light a transfer on both accounts and would erase a hand tick on delete).
- Tick every transaction on or before the day.
- Change Excel.

## Verify

- [ ] The cases above pass, and they fail if the Bank check tick is removed.
- [ ] Ticket 01’s tests still pass without weakened assertions.
- [ ] `npm.cmd test` and `npm.cmd run typecheck` pass.
- [ ] `docs/IMPLEMENTATION.md` describes the tick rule in the owner’s words.
- [ ] Devil’s-advocate verdict on this ticket is **Clear**.
