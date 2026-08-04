# 02 — Possible duplicate rule rewrite

**What to build:** “Possible duplicate” uses one clear rule against open SMS and saved transactions: date within ±1 day, amount same size and same money direction (outflow↔outflow, inflow↔inflow — including negative expense ↔ income-style and negative income ↔ expense-style), and account match. No account match → never flag. Multiple account matches → any of those accounts. Both matching open SMS show the badge. Against a saved transfer, use absolute amount only (no direction). SMS are never treated as transfer for this check. Badge remains warning-only; UI chrome unchanged.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**Standards:** Follow clean-maintainable-code principles (KISS/YAGNI, separate UI from logic, prefer established libraries, no over-engineering).

- [ ] ±1 calendar day date window is applied for open SMS and ledger compares
- [ ] Non-transfer amount match uses direction + absolute size (not abs-only ignore-sign)
- [ ] Saved transfer compares use absolute amount only, plus date window and account rules
- [ ] No account match → `possibleDuplicate` is false (no date+amount-only fallback)
- [ ] Multiple matched accounts → match if any account intersects the other side
- [ ] Two matching open SMS both show “Possible duplicate”
- [ ] Add remains allowed when flagged; badge label/placement unchanged
- [ ] Domain duplicate seam tests cover the above behaviours (including mutual open-SMS flagging)
