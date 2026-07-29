# 05 — Transactions + running balances + transfers

**PRD:** A4 · §§10.1–10.7, 10.10–10.12, 9.3, 28.4–28.5

## Problem Statement

Users need to record income, expense, and transfers with trustworthy running balances and stable `T-…` ids. Refunds are negative expenses (link UI is ticket 07).

## Solution

Full transaction CRUD; one amount role per type; display ids never reused; running balances via `domain/money` only; transfer is one record on both ledgers; form and ledger match §10.4a–b / §10.12 / §28.

## User Stories

1. As a user, I want to add income into an account, so that my balance increases correctly.
2. As a user, I want to add expenses with category, so that spending is tracked.
3. As a user, I want negative expense amounts for refunds, so that money back is modeled without a separate refund type.
4. As a user, I want transfers between my accounts as one record, so that I do not double-count income/expense.
5. As a user, I want a running balance on each ledger line, so that I can audit the book.
6. As a user, I want `T-000001` style ids, so that I can refer to transactions.
7. As a user, I want edit/delete with recalculation, so that mid-chain fixes stay consistent.
8. As a user, I want the Add form layout and colors per design, so that entry is fast and clear.
9. As a user, I want dynamic payee labels by type, so that wording matches income vs expense.
10. As a user, I want a compact ledger with day headers and icons, so that I can scan many rows.
11. As a user, I want optional payment mode, tags, remarks, cashback %, so that details are complete when needed.
12. As a user, I want save failures to be visible, so that I never think data saved when it did not.

## Implementation Decisions

- Types and field matrix §10.1–10.3; amounts minor units; one role non-zero per type.
- Refund = negative `expense_amount_minor`; full link UI in **07**.
- Display id sequence from `user_profile.next_display_txn_seq`; never reuse after delete.
- Sort: date/time, then created_at / sort_key (§10.6).
- Transfer: no category; both accounts required and distinct; appears on both account ledgers with each side’s running balance.
- Running balance: **only** `domain/money` from opening + ordered txs; UI displays result.
- Form §28.4 / §10.4b: account above type; cat+sub side by side; date display `YYYY-MMM-DD · weekday`; tags pills; large remarks; type tint; icons once; dynamic payee labels §10.4a.
- Ledger §10.12 / §28.5: density, day+weekday, T-id, muted mode·payee, icon = sub else cat.
- Searchable master dropdowns + Manage links; **no create-on-type**; remarks free text + optional past suggestions.
- Optional cashback % stored as basis points; amount always calculated when needed.
- Reconcile + link blocks may appear as disabled placeholders or land fully in **07** — prefer ship form structure now, complete link/reconcile in 07 if time-boxed.
- **Save honesty:** success only after SQLite write OK; error keeps user on form.
- Status: `manual` for user creates.

## Testing Decisions

- **Must:** insert/edit/delete mid-chain recalculates; transfer dual-account effects; card spend increases outstanding; payment transfer to card reduces; overpay can go negative (§9.3, §19.4).
- Test domain, not private UI state.

## What to build (demoable)

Full Offline ledger: CRUD income/expense/transfer, running balances, T-ids, form + list UX.

**Blocked by:** 04 — Masters (Global) + Others + Settings CRUD

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Income / expense / transfer field rules per §10.1–10.3
- [ ] Amounts as minor units; one amount role per type
- [ ] Display id sequence; never reuse after delete
- [ ] Running balance computed by domain/money only
- [ ] Sort order per §10.6
- [ ] Transfer: no category; both accounts set and different; dual ledger lines
- [ ] Delete one txn with confirm → recalc
- [ ] Negative expense (refund amount) allowed without link requirement yet
- [ ] Add form layout per §10.4b / §28.4
- [ ] Dynamic payee labels §10.4a
- [ ] Ledger compact per §10.12 / §28.5
- [ ] Searchable master dropdowns; Manage → Settings; no create-on-type
- [ ] Optional: mode, tags, remarks, cashback %
- [ ] Save success only after SQLite confirms; failures visible

## Out of Scope

Refund **link** search + reverse list (07), reconcile checkbox complete (07), Excel (09), recurring (10), Online push (11), freemium blocks (12).

## Further Notes

Largest Offline vertical slice — keep domain pure; avoid god-screen files (§19).
