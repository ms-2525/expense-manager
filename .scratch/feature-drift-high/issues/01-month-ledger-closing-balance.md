# 01 — Month ledger header = that month’s closing balance

**What to build:** When the user opens an account’s calendar-month ledger, the header balance is that month’s closing balance (same figure the months hub already shows for the row), not the account’s live current balance next to a month-scoped last-txn date.

**Blocked by:** None — can start immediately.

**Status:** done

## Acceptance criteria

- [x] Month ledger header balance matches the months-hub closing balance for that `yearMonth`.
- [x] Header date / last-txn reconciled badge still reflect that month’s newest line (unchanged semantics).
- [x] Recent / full account ledger paths still show live current balance (no regression).
- [x] Copy stays honest if needed (e.g. balance at month end vs live “Bal on {date}” wording).
- [x] Unit or focused UI-data test covers: month A closing ≠ live current when later months exist.
- [x] Relevant tests / typecheck green.

## Explicit non-goals

- Changing how closing balances are computed for the months hub.
- Home period → ledger deep-link (follow-up epic).
