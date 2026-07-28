# 03 — Accounts end-to-end

**What to build:** User can create/edit/list **bank, credit card, cash, wallet** accounts with **opening balance** and **as-of date**. Credit card opening is **amount currently owed** (positive outstanding in storage). **Display:** signed amount only — **no “owed” word**; + green / − soft red (PRD §28). Optional **icon**. Current balance equals opening when there are no transactions yet.

**Blocked by:** 02 — Local database + money helpers (minor units)

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** opening balance stored as minor units; card outstanding convention.
- **You:** Add “HDFC” bank opening ₹1,000.00 as of today; add a card “owed” ₹12,000.00; both show correct balances with ₹ and 2 decimals; edit name; delete later paths not required yet (full nuclear delete is ticket 13).

**Acceptance criteria**

- [ ] CRUD for four account types
- [ ] Opening balance + as-of date required
- [ ] Card copy: positive number = outstanding owed
- [ ] Display: currency symbol + 2 decimals; + green / − soft red; no “owed” label
- [ ] Current balance = opening when no transactions
- [ ] Optional icon on account
- [ ] Optional card fields (credit limit, billing/due day) can be stored for later Phase C
