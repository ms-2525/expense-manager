# Budget counted envelope, pace, drill — agent tickets

**Parent spec (canonical):** `.scratch/budget-counted-pace-drill/spec.md`  
**Docs mirror:** `docs/superpowers/specs/2026-08-29-budget-counted-pace-drill.md`  
**Shipped Wayfinder:** `.scratch/budget-wayfinder/spec.md`  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` + `AI_LEDGER.md`

Work tickets **in number order**. Do **not** run **02** and **03** in parallel (both touch the Budget screen).  
A ticket is **not done** until its **Validation audit (Logic + UI)** is checked off.

---

## Implement order

| # | Title | Blocked by | Delivers |
|---|--------|------------|----------|
| **01** | Counted envelope on the card | None | Spent = counted; Remaining not inflated; brackets; % colours |
| **02** | Pace matrix + Edit on % | **01** | This grain + smaller; Day %; averages; Edit on %; ⋮ unchanged |
| **03** | Breakup then day-sectioned list | **01** | Parent/leftover breakup; full postings; Transactions-tab day pills |

```
01 → 02
01 → 03
```

Prefer **01 → 02 → 03** in one chat. Frontier after publish: **01**.

---

## Seams (do not fork)

- One **`project`**: leftover matching unchanged; counted walk + raw net; remaining / % / tone from counted.
- One **`budgetPaceRows`**: this grain + smaller; averages from counted; today in elapsed and remaining.
- Lists: leftover matching; **not** counted-only. Day chrome = shared ledger day header + `buildDaySections`. Analysis sheet hosts stay flat.

---

## Out of scope (whole feature — never in a ticket)

Save warnings · prorate · clock time · Edit on ⋮ · leftover Edit · Analysis drill restyle · Budget paint cache · schema bump · transfer budgets · wiring `wouldExceedBudgets`.
