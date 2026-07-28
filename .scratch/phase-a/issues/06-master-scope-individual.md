# 06 — Master scope Global ↔ Individual

**What to build:** Five independent switches (category, subcategory, payment mode, tag, payee). **Global → Individual** clones masters to each account and re-points transactions. **Individual → Global** merges unique names and re-points. Dropdowns resolve by outflow (expense/transfer) or inflow (income) account when Individual.

**Blocked by:** 05 — Transactions + running balances + transfers

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** conversion re-points FKs; new account with Individual masters starts empty (except Others).
- **You:** With two accounts, switch Categories to Individual → each account has its own list; add “Coffee” only on account A; expense on B cannot pick Coffee; switch back to Global with warning.

**Acceptance criteria**

- [ ] Five scope switches in Settings
- [ ] Both conversion directions with clear warnings
- [ ] Dropdown resolution per PRD by txn type
- [ ] New account behaviour under Individual scopes
- [ ] Others always available
