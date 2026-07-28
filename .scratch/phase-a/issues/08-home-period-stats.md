# 08 — Home period picker + income/expense/transfer stats

**What to build:** Home shows account cards with **current** balances (not period-end). Period picker: Day, Week (Mon start), Month, Year (FY start from settings, default April), Custom (single day or range, max 360 days). Remembers last choice; first launch = current month. Stats: total income, total expenses (incl. negative refunds as net), total transfers (separate).

**Blocked by:** 05 — Transactions + running balances + transfers

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** period sum filters; custom range max 360 days enforced.
- **You:** Add known txs; switch Month vs Week; stats match hand calc; reopen app → period remembered; account cards still show current balance.

**Acceptance criteria**

- [ ] All period options per PRD
- [ ] Remember last period choice
- [ ] Stats formulas per PRD (transfers not mixed into income/expense)
- [ ] Account cards = current balance
