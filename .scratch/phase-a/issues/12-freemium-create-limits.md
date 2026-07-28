# 12 — Freemium create limits + paywall stubs

**What to build:** Count **creates**: manual save, each import row, each recurring occurrence. Do **not** count edits, deletes, reconcile toggle, master CRUD. At limit: block creates; allow views/edits. Config constant for N (e.g. 100); **dev flag to disable limits**. Paywall UI stub only; live **RevenueCat** later. Import and recurring catch-up: if batch would exceed remaining → post **none** of that batch / block entire import.

**Blocked by:** 05 — Transactions + running balances + transfers; 09 — Excel template + import wizard + full export; 10 — Recurring templates + catch-up

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** block create at limit; import whole-file block; catch-up batch none if over.
- **You:** Set limit low in dev (e.g. 3); create 3 txs → 4th blocked; edits still work; with limit disabled, unlimited creates.

**Acceptance criteria**

- [ ] lifetime_creates_used / limit / plan_tier behaviour
- [ ] Correct what counts vs does not
- [ ] Import and catch-up over-limit rules
- [ ] Dev disable flag
- [ ] Paywall placeholder (no real billing required)
