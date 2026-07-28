# 13 — Delete account / wipe cloud / PIN polish

**What to build:** **Delete account** (bank/card/etc.): two warnings, urge Excel backup, deletes account and all its transactions (including transfers that touch it), recalculate remaining accounts. **Delete cloud account** (Online): urge export, strong confirm (e.g. type DELETE), wipe server data, note local cache may remain. **Delete all local data** (Offline or wipe): two warnings. Optional **PIN** lock/unlock for app open.

**Blocked by:** 03 — Accounts end-to-end; 05 — Transactions + running balances + transfers; 11 — Online auth + view-only offline cache + one active device

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** cascade delete transfers touching deleted account; balances on remaining accounts correct.
- **You:** Export first; delete an account after two confirms → gone; set PIN → kill app → PIN required; Online wipe path dry-run or test project only if safe.

**Acceptance criteria**

- [ ] Account delete nuclear + 2 warnings + balance recalc
- [ ] Cloud wipe path + messaging
- [ ] Local wipe path + 2 warnings
- [ ] Optional PIN hashed storage + lock UX
- [ ] Polish pass: English UI, ₹ default, dark theme consistency
