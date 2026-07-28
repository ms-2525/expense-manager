# 09 — Excel template + import wizard + full export

**What to build:** Official **template** (Instructions + Data + sample row). **Import:** pick file ≤1000 rows; validate all rows; on any error block entire import and show count + few examples with column names; on OK show preview → confirm → insert all, assign new `T-…`, recalc, status manual. **Export:** all transactions, include Reconciled, dates YYYY-MM-DD, share from Android. Headers exact per PRD §14.5. Free-tier remaining creates block whole import when over limit (counter may be stub until ticket 12 — then wire for real).

**Blocked by:** 05 — Transactions + running balances + transfers; 04 — Masters (Global) + Others + Settings CRUD

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** all-or-nothing; bad category name fails whole file; good file inserts row order sort_key; cashback amount not authoritative from file.
- **You:** Export sample; open on laptop; re-import; break one row → entire import blocked with clear errors; fix → preview → balances correct.

**Acceptance criteria**

- [ ] Template downloadable from app
- [ ] Import wizard steps per PRD
- [ ] Canonical headers only; forbidden columns ignored/rejected as specified
- [ ] Export all txs + Reconciled; Android share
- [ ] Masters must already exist (name match); no create-on-import for masters
