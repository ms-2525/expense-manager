# 01 — Credit card status (Cards tab) — final to-spec

**Labels:** `ready-for-agent`  
**Date:** 2026-08-03  
**Docs mirror:** `docs/superpowers/specs/2026-08-03-credit-card-status-design.md`  
**Final UI prototype:** `prototype/credit-card-status/ui.html` (hub C + detail A, no switcher)  
**Logic prototype:** `npm run prototype:cc-status`

---

## Problem Statement

Users already store credit-card accounts (billing cycle day, payment grace days, optional credit limit, opening outstanding) and a full transaction ledger. Home only shows **Outstanding**. There is no place to see current statement period, last bill due/paid/pending, due urgency, cycle history (open / unpaid / paid / paid late), or cashback per cycle. The data exists; the app does not visualize it.

## Solution

Add a **Cards** bottom tab (before Settings): a **read-only** visualization of credit-card accounts.

1. **Hub** — compact list (name | outstanding, current statement block, last statement line + amounts, limit strip). Archive collapsed until expanded.
2. **Detail** — statement cycle cards (open + last 12 closed): blue open, red payment pending, green paid (late marker when applicable).

Money derived from settings + ledger + calendar. **No new statement tables for v1.** No add/edit/pay on Cards.

**UI lock:** Hub = compact **C** · Inside account = statement cards **A**.

---

## User Stories

### Navigation & scope

1. As a user, I want a **Cards** tab before Settings, so that credit-card status is one tap away.
2. As a user, I want Cards to be visualization-only (no add/edit/pay here), so that I do not mix setup with status.
3. As a user, I want only accounts with **credit-card behaviour** on Cards, so that bank/cash/wallet stay out of this tab.
4. As a user, I want active cards in my usual account **sort order**, so that order matches Home/manage.
5. As a user, I want archived cards behind a collapsed **Archive** control at the end of the hub, so that live bills stay primary.
6. As a user, I want to expand Archive to see archived cards, so that history is available without clutter.
7. As a user, when I have no credit cards, I want an empty state with **no Add button**, so that Cards stays viz-only.
8. As a user, when billing cycle day **or** grace is missing, I want name + outstanding + **Set billing details** badge and **no drill-down**, so that incomplete cards do not open empty history.
9. As a user, I want limit stats still visible when billing is incomplete (if limit is set), so that utilization does not depend on cycle setup.

### Hub — card chrome

10. As a user, I want **card name (with emoji) on the left and outstanding amount on the right** on one row, so that identity and balance scan quickly without an “Outstanding” label.
11. As a user, I want outstanding to use the app’s display sign rules (debt as negative / red), so that Cards matches Home.
12. As a user, I want optional **Limit · Used · Avail** in one compact strip, so that utilization is visible without a long header.
13. As a user, I want limit omitted when unset, so that empty limits do not fake zeros.

### Hub — current statement block

14. As a user, I want a **Current statement** section header on the open cycle block, so that I know it is the ongoing bill window.
15. As a user, I want three columns: **Period**, **Statement date**, **Due date**, so that open-cycle facts are side by side.
16. As a user, I want Period as **two lines** (start date, end date) in the **same font color and weight**, so that both ends of the cycle read equally.
17. As a user, I want Statement date to show the next close date with a grey pill **in next N days**, so that statement urgency is clear.
18. As a user, I want Due date (close + grace) with a grey pill **in next N days**, so that payment planning starts before the bill closes.
19. As a user, I do **not** want a separate “Expected statement” column, so that the block stays three fields only.

### Hub — last statement block

20. As a user, I want one title line: **`Lst stmt` · period range · status pill**, so that last bill identity and urgency fit one scan line.
21. As a user, when last bill is not overdue and still pending, I want status **Due in N days** (grey pill), so that I know time left.
22. As a user, when last bill is overdue and still pending, I want status **Overdue N days** (red pill), so that lateness is obvious.
23. As a user, when last bill is fully paid, I want status **Paid** (green pill), so that settled bills are calm.
24. As a user, I want one amounts row under that line: **Due · Paid · Pending**, so that bill progress is numeric.
25. As a user, when no statement has closed yet, I want `Lst stmt` · **None yet**, so that layout stays stable.
26. As a user, I want dotted vertical separators between amount columns, full column height, so that columns read as a bank strip.

### Detail — cycle list

27. As a user, I want tap on a configured hub card to open statement history for that account, so that I can inspect cycles.
28. As a user, I want cycles newest first: open on top, then prior closes, so that the list reads like a bank app.
29. As a user, I want **open + last 12 closed** cycles only, so that history is bounded.
30. As a user, I want **Open cycle** (blue), **Payment pending** (red), **Paid** (green), **Late** (paid late chip), so that status is color-coded.
31. As a user, I want each cycle to show period + status pill in the title, so that the window is labeled.
32. As a user, I want Carry-forward, cycle charges (or “Current cycle”), Due amount, and for closed: Paid + Pending lines, so that bill math is visible.
33. As a user, I want open cycle to show **Balance position**, so that I see where the open bill is heading.
34. As a user, I want open cycle to have **no payment pot**, so that unbilled spend is not treated as a payable statement yet.
35. As a user, I want a date strip **without** section titles like “Due & payments”, so that space is saved (column labels only).
36. As a user, on open cycle I want Statement date and Due date with grey pills **in next N days**, so that detail matches hub countdown style.
37. As a user, on closed cycles I want three columns: Statement date · Due date · Last payment / Fully paid on, with full-height dotted dividers.
38. As a user, when payment is pending and overdue, I want a red pill under Due date: **Overdue N days**, so that lateness is local to due.
39. As a user, when payment is pending but not overdue, I want a grey pill under Due date: **Due in N days**.
40. As a user, when fully paid on time, I want no days pill under due and Fully paid on in **green**.
41. As a user, when fully paid late, I want Fully paid on in **red** and under it a red pill **Late by N days** (not under Due date).
42. As a user, while a cycle is still payment-pending, I want **Last payment** date in **yellow**, so that partial pay is not mistaken for settled green.
43. As a user, I want cashback as its own compact box (net), so that rewards are separate from due/paid.
44. As a user, I want cashback on open cycles too (through today), so that open windows are complete.
45. As a user, when a bill was covered only by prior excess, I want covered-by-prior copy with the covering payment date, so that I can trace the ledger.

### Domain / money behaviour

46. As a user, I want statement period for cycle day C to be **day after previous close through close day inclusive** (e.g. C=15 → 16 Jul–15 Aug), so that close day is in the period.
47. As a user, I want the open cycle to stay open through the entire **statement close civil day**, so that spends on close day belong to that statement.
48. As a user, I want Due = **carry-forward + current cycle activity** (full amount, not minimum due), so that the bill total is honest to our ledger.
49. As a user, I want carry-forward shown as its own row (prior unpaid **or** excess credit), so that brought-forward is not hidden inside “charges.”
50. As a user, I want opening outstanding to seed the initial prior pot, so that debt before the first window is not ignored.
51. As a user, I want **activity** to include positive expenses and transfer-out from the card, so that spends and cash advances raise the bill.
52. As a user, I want **payments** to be inflows: transfer in, income, negative expense (refund), so that all credits count.
53. As a user, I want payments applied **FIFO** to the oldest unpaid **closed** obligation first, so that behaviour matches banks.
54. As a user, I want inflows during the open cycle to pay closed unpaid bills only (excess → credit CF on open), so that open has no payment pot.
55. As a user, I want cashback net via existing signed rules (expense follows amount; income flips; transfer 0), so that Cards matches the rest of the app.
56. As a user, when I change billing cycle or grace, I accept v1 **re-lenses** all windows from current settings, so that we ship without settings history.
57. As a developer, I want one pure domain seam building hub + cycle snapshots from account + txs + today, so that UI stays thin and tests stay deterministic.

---

## Implementation Decisions

### Product IA

- Tab order: Home · Transactions · Analysis · **Cards** · Settings.
- Tab label: **Cards**.
- Routes: hub tab root; detail stack for one account’s cycles.
- Visualization only: no create/edit/delete, no pay-from-Cards.

### Eligibility

- `is_credit_card` accounts only.
- Archive collapsed by default at end of hub.
- Drill-down only if **both** billing cycle day and grace are set.

### UI lock (final prototype)

**Hub**

- Name | outstanding one row (no “Outstanding” label).
- Current statement: header + Period (2 lines, same color) · Statement date + grey pill “in next N days” · Due date + grey pill “in next N days”. No separate Expected column.
- Last statement: one line `Lst stmt` · period · status (`Due in N days` | `Overdue N days` | `Paid`); amounts row Due · Paid · Pending.
- Limit strip optional: Limit · Used · Avail.
- Full-height dotted column separators.

**Detail**

- Blue / red / green shells; title period + status pill.
- CF · charges · Due; open: Position; closed: Paid + Pending.
- Date boxes without section titles; open: statement/due + grey in-next pills; closed: statement · due · last/fully paid.
- Pending last payment date **yellow** until fully paid; on-time fully paid **green**; late fully paid **red** + **Late by N days** under Fully paid on.
- Overdue pending: **Overdue N days** under Due date.
- Cashback net separate box.

### Calendar & money

- Period: day after previous close → close inclusive; open through close civil day.
- Due date = close + grace.
- Windows: open + 12 closed, newest first.
- Due = CF + activity (full); CF separate (unpaid or credit); opening pot C1.
- Activity: +expense, transfer out. Payments: transfer in, income, −expense. FIFO on closed only; open no payment pot.
- Cashback: existing signed net; open ≤ today.
- v1 cycle/grace change: re-lens with current settings.
- **No new DB columns/tables for v1.**

### Primary seam

`buildCreditCardStatus(account, txs, today) → hub + cycles`  
Pure domain; UI/storage thin. Do not put FIFO in React.

### Prototype snapshot shape (decision-rich)

```text
HubCard {
  name, emoji, outstandingDisplayMinor,
  current: { periodStart, periodEnd, statementDate, statementDays, dueDate, dueDays },
  last: null | {
    periodLabel, dueMinor, paidMinor, pendingMinor,
    status: { kind: 'due_in'|'overdue'|'paid', days?: number }
  },
  limit: null | { total, used, available },
  incomplete: boolean, archived: boolean
}

CycleSnapshot {
  color: 'blue'|'red'|'green',
  periodLabel, statementDate, dueDate,
  cfMinor, activityMinor, dueMinor,
  paidMinor?, pendingMinor?, balancePositionMinor?,
  cashbackMinor,
  lastPaymentDate?, fullyPaidDate?,
  paidLate?, lateByDays?,
  daysPending?, daysPendingKind?,
  coveredByPrior?
}
```

---

## Testing Decisions

- Pure domain tests with injected `today` and fixture txs.
- Cover: windows, FIFO, open-no-pay, CF, opening pot, hub status pills, late-by vs overdue placement, payment date color (yellow/green/red), cashback, incomplete gate.
- Prior art: `domain/dates` grace/statement tests; `domain/money` balance/cashback; analysis aggregation tests.
- Good tests assert external builder behaviour only, not React layout.

---

## Out of Scope

Minimum due; statement overrides; settings history; PDF/bank sync; mutate from Cards; limit on detail cycles; non-card accounts; charts/budgets.

---

## Further Notes

- **Outstanding** not “owed”; grace column `payment_due_day` = days after close.
- **Lst stmt** abbreviation intentional on hub.
- Final UI prototype is visual source of truth; reimplement in app, do not ship HTML.
- Logic TUI optional for FIFO/CF feel checks.
