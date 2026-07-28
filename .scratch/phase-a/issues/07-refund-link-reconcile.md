# 07 — Refund link + reconcile checkbox

**What to build:** Optional **linked original transaction** for refunds (at most one). Search overlay keeps form draft; filter by remarks, date, amount, tags, payment mode, payee; show `T-…`. “Add refund” from original pre-fills link. **Reconcile** is a checkbox only (no lock); default false; not on import (later ticket).

**Blocked by:** 05 — Transactions + running balances + transfers

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** max one linked original; link is reference only.
- **You:** From an expense, Add refund → form prefilled with link; toggle reconcile on/off; edit still allowed when reconciled.

**Acceptance criteria**

- [ ] Optional single linked_transaction_id
- [ ] Search overlay UX as PRD
- [ ] Add refund shortcut from original
- [ ] is_reconciled boolean; no edit lock
