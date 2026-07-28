# 07 — Refund link + reconcile checkbox

**What to build:** Optional **linked original transaction** (at most one). Search overlay keeps form draft; filter by remarks, date, amount, tags, payment mode, payee; show `T-…`. “Add refund” from original pre-fills link. On Add form, **Link to original** sits **immediately before** “Matched to statement” (reconcile). **Reconcile** is a checkbox only (no lock); default false; not on import.

**Blocked by:** 05 — Transactions + running balances + transfers

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** max one linked original; link is reference only.
- **You:** From an expense, Add refund → form prefilled with link; link control appears above Matched; toggle reconcile on/off; edit still allowed when reconciled.

**Acceptance criteria**

- [ ] Optional single linked_transaction_id
- [ ] Search overlay UX as PRD §10.8
- [ ] Add refund shortcut from original
- [ ] Link control placement: before reconcile (§28.4)
- [ ] is_reconciled boolean; no edit lock
