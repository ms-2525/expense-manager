# 05 — Transactions + running balances + transfers

**What to build:** User can add/edit/delete **income, expense, transfer**. Display ids `T-000001`… never reused. **Running balance** after each line per account; recalculates after any change. **Transfer** is one record affecting both accounts. **Refund** = negative expense amount (full link UI is ticket 07). Form and ledger follow **PRD §10.4a–b, §10.12, §28**.

**Blocked by:** 04 — Masters (Global) + Others + Settings CRUD

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** insert/edit/delete mid-chain recalculates; transfer dual-account effects; card spend increases outstanding; payment transfer to card reduces outstanding; overpay can go negative.
- **You:** Opening bank 10,000 → income 5,000 → expense 500 → transfer 1,000 to cash; check running balances; create expense −200 as refund amount; ids look like T-000001; Add form layout matches §28 (account first, type tint, dynamic payee label, icons once); ledger compact with cat·sub, T-id, muted mode·payee, icon rule.

**Acceptance criteria**

- [ ] Income / expense / transfer field rules per PRD
- [ ] Amounts as minor units; one amount role per type
- [ ] Display id sequence; never reuse after delete
- [ ] Running balance computed by domain/money only (not freehand in UI)
- [ ] Sort order: date, then created_at / sort_key
- [ ] Transfer: no category; both accounts set and different
- [ ] Delete one txn with confirm → recalc
- [ ] **Add form:** account above type; cat+sub side by side; date display `YYYY-MMM-DD · weekday`; tags pills; large remarks; type background tint; master icons once
- [ ] **Dynamic payee label:** Expense → Payee/Merchant; Income → Payer/Source; Transfer → optional
- [ ] **Ledger:** compact density (~10+ rows); day + weekday; T-id top right; icon = sub else cat; mode·payee muted; card tint by type; + green / − soft red
