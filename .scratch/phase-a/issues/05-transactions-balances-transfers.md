# 05 — Transactions + running balances + transfers

**What to build:** User can add/edit/delete **income, expense, transfer**. Display ids `T-000001`… never reused. **Running balance** after each line per account; recalculates after any change. **Transfer** is one record affecting both accounts. **Refund** = negative expense amount (link UI is ticket 07). Form uses searchable master dropdowns + free remarks only.

**Blocked by:** 04 — Masters (Global) + Others + Settings CRUD

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** insert/edit/delete mid-chain recalculates; transfer dual-account effects; card spend increases outstanding; payment transfer to card reduces outstanding; overpay can go negative.
- **You:** Opening bank 10,000 → income 5,000 → expense 500 → transfer 1,000 to cash; check running balances on both accounts; create expense −200 as refund amount; ids look like T-000001.

**Acceptance criteria**

- [ ] Income / expense / transfer field rules per PRD
- [ ] Amounts as minor units; one amount role per type
- [ ] Display id sequence; never reuse after delete
- [ ] Running balance computed by domain/money only (not freehand in UI)
- [ ] Sort order: date, then created_at / sort_key
- [ ] Transfer: no category; both accounts required and different
- [ ] Delete one txn with confirm → recalc
