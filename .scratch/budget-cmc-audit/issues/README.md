# Budget CMC audit — implement tickets

**Parent spec (canonical):** `.scratch/budget-cmc-audit/spec.md`  
**Docs mirror:** `docs/superpowers/specs/2026-08-26-budget-cmc-audit.md`  
**Product spec (do not reopen 01–08):** `.scratch/budget-wayfinder/spec.md`

This is a **docs/tests backlog** for a shipped feature. It is **not** a Budget rewrite.

Work tickets in number order unless **01** and **02** run in parallel (both are independent).  
A ticket is **not done** until its **Validation audit (Logic + UI)** is checked off.

---

## Implement order

| # | Title | Blocked by | Delivers |
|---|--------|------------|----------|
| **01** | Docs freeze (as-built + keep-separate + hazards) | None | Spec sediment, IMPLEMENTATION not-built line, discard list, near-duplicate keep-separate, AGENTS hazards |
| **02** | Host-hook tests to bill-tracker level | None | Source-scan tests for every Budget splice + wider parked-over-check walk |
| **03** | Category-filter wiring helpers + tests | None (easier after 01) | Clear-X attach and Linked-unhide live in the filter helper, not only the screen |
| **04** | Agent map (god-file list + short ledger) | 01 (same docs) | Extra-care list; shorter ledger Budget cell. **No screen split.** |

```
01 → 04
02 (parallel with 01)
03 (parallel; uses existing filter tests)
```

**Do not** add a ticket 05 that “folds all opportunistic copies.” Those folds are listed in the parent spec and happen only while already editing that module for a real user request.

---

## Agent checklist (every ticket)

### Clean-maintainable-code (Before / During / After)

**BEFORE**

1. Read `AI_LEDGER.md`, `AGENTS.md`, the **parent CMC spec**, this README, and **this ticket**.
2. Read the shipped Wayfinder spec only for leftover / grains / parked warning — **not** for expense 90% close or Analysis stack sheet.
3. Inspect only the files this ticket names. Do not scan the whole app.
4. **Consolidation gate:** reuse the existing category-filter helper, host-hook test, and bill-tracker host-hook pattern. Do not invent a docs linter or a second leftover matcher.

**DURING**

1. Smallest change that meets **this** ticket only.
2. No product redesign. No restyle. No schema bump. No new npm package.
3. Domain stays pure. Do not wire `wouldExceedBudgets`. Do not merge period engines.
4. Do not split the Budget screen unless the ticket explicitly says to (ticket 04 says **do not**).

**AFTER**

1. Run the tests this ticket owns, then `npm test` and `npm run typecheck`.
2. Complete **Validation audit — Logic** and **Validation audit — UI** on the ticket file.
3. Update `AI_LEDGER.md` only if ticket **04** (short map) or if you added a host hook (ticket 02 should not add hooks, only tests).
4. Owner 5-step phone check in the parent spec if the ticket touched UI (03, optional 04 header). Docs-only tickets skip the phone check and still fill the UI audit as “no UI change.”

### Out of scope (whole backlog — never in a ticket)

Save warnings · prorate · leftover row · merge Home/Analysis/Budget periods · Budget Excel/PDF/charts · paint cache · persist view/filter · restyle Analysis Budget pill · restore on-card +/Linked · pace-matrix navigation · dedicated 500-line split · near-duplicate merge pass · prototype HTML · new hex / chip kit / overlay pad.

---

## Validation audit protocol

- **Logic:** tests or file-scan assertions for **this** ticket. Engine tests (`project`, leftover, 75/90) must stay green.
- **UI:** docs tickets prove no accidental screen change. Ticket 03 proves X and Linked on a device or with helper tests + the parent spec’s 5-step check.
- Failures are bugs in **this** ticket, not notes for later.
