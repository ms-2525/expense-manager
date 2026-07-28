# 08 — Home period picker + income/expense/transfer stats

**What to build:** Home per **PRD §11 + §28.3**. Account cards show **current** balances (green + / soft red −; no “owed”). Period control is a **dropdown** (Day, Week Mon-start, Month, FY Year default April, Custom ≤360 days). Remember last choice; first launch = current month. Each card shows period **Income / Expense / Transfer** with **amount + txn count**. **Search** on Home. Optional recent list.

**Blocked by:** 05 — Transactions + running balances + transfers

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** period sum filters; custom range max 360 days; per-account I/E/T counts.
- **You:** Add known txs; change period via dropdown; card mini-stats match; reopen app → period remembered; balances current not period-end; search visible.

**Acceptance criteria**

- [ ] All period options per PRD; control is **dropdown**
- [ ] Remember last period choice
- [ ] Per-account I/E/T amounts + counts for selected period
- [ ] Account cards = current balance; + green / − soft red; no “owed”
- [ ] Home search present
