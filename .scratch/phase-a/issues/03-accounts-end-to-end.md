# 03 — Accounts end-to-end

**PRD:** A2 · §§9, 18, 27.4, 28 (display colors)

## Problem Statement

Users need bank, card, cash, and wallet buckets with opening balance and as-of date before any transactions make sense.

## Solution

Full create/edit/list for four account types; opening balance + as-of required; credit card opening = amount currently owed (positive outstanding). Display signed amount only (no “owed” word); green/soft red; optional icon. Current balance = opening when no transactions.

## User Stories

1. As a user, I want to add a bank account with opening balance and date, so that my starting point is clear.
2. As a user, I want to add a credit card with outstanding amount, so that card balances follow the product sign rules.
3. As a user, I want cash and wallet accounts, so that I can track all personal buckets.
4. As a user, I want to edit account name and opening fields, so that I can fix mistakes.
5. As a user, I want balances in ₹ with 2 decimals and clear colors, so that I can scan quickly.
6. As a user, I want an optional account icon, so that lists are easier to recognize.
7. As a future Phase C user, I want credit limit / billing / due day stored, so that statement viz can use them later.

## Implementation Decisions

- Types: `bank` | `credit_card` | `cash` | `wallet` only.
- Opening: `opening_balance_minor` + `opening_as_of_date` required.
- Card convention §9.3: positive = outstanding owed.
- Display: currency symbol from profile (default ₹); 2 decimals; + green / − soft red; **no “owed” label**.
- Optional: `credit_limit_minor`, `billing_cycle_day`, `payment_due_day`, `icon`, color.
- Nuclear account delete with two warnings → ticket **13** (may offer simple delete later or defer entirely).
- **Save honesty:** success only after SQLite write OK; visible error on failure.
- UI calls storage + domain; no inline balance invention beyond opening when zero txs.

## Testing Decisions

- Store/retrieve opening as minor units; card outstanding convention.
- Phone: create bank and card; verify display and reopen persistence.

## What to build (demoable)

User can manage accounts and see current balances from opening (no txs yet).

**Blocked by:** 02 — Local database + money helpers (minor units)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] CRUD for four account types (list + form)
- [ ] Opening balance + as-of date required
- [ ] Card: positive number = outstanding owed (§9.3)
- [ ] Display: currency symbol + 2 decimals; + green / − soft red; no “owed” label
- [ ] Current balance = opening when no transactions
- [ ] Optional icon on account
- [ ] Optional card fields (limit, billing/due day) storable for Phase C
- [ ] Save success only after SQLite confirms write

## Out of Scope

Transactions, transfers, period stats on home, nuclear multi-warning delete polish (13), Online cloud writes (11).

## Further Notes

Account delete cascade rules are product-complete in §9.4; implement fully in **13** if not done here.
