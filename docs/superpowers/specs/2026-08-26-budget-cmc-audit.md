# Budget / Wayfinder — clean-maintainable-code audit backlog (to-spec)

**Date:** 2026-08-26  
**Status:** ready-for-agent  
**Labels:** `maintenance`, `documentation`, `ready-for-agent`  
**Issue:** [`.scratch/budget-cmc-audit/spec.md`](../../../.scratch/budget-cmc-audit/spec.md)  
**Tickets:** [`.scratch/budget-cmc-audit/issues/`](../../../.scratch/budget-cmc-audit/issues/) (`01`–`04`)  
**Product spec:** [`.scratch/budget-wayfinder/spec.md`](../../../.scratch/budget-wayfinder/spec.md)

This file mirrors the agent-ready spec. **Canonical:** `.scratch/budget-cmc-audit/spec.md`.

---

## Problem Statement

Budget already works. A clean-maintainable-code audit found no money, leftover, overlay, or layering bug that must be fixed before the next Budget change. Future AI sessions can still regress spend colours from old spec text, treat Budget as “not built,” merge period engines, or miss host splices when discarding. The owner needs one locked backlog to plan small tickets later — not a rewrite.

---

## Solution

Four tickets, docs/tests first. Phone behaviour stays as shipped. Original Wayfinder tickets 01–08 stay historical.

1. **Docs freeze** — as-built tones (expense 75/90, income 90%), leftover = derived inner card, tab / category default / ⋮, IMPLEMENTATION “not built” reword, discard list, keep-separate map, AGENTS hazards.
2. **Host-hook tests** — bill-tracker strictness + wider parked-over-check walk.
3. **Filter wiring** — Categories X attach and Linked-unhide live in the existing category-filter helper, with tests.
4. **Agent map** — extra-care list + short ledger. **Do not split the Budget screen.**

Opportunistic copies (period well, `%` well, pace grid, FY-start-year) fold only when already in that file.

---

## User Stories

The numbered list (105 stories: owner planning, product locks, architecture locks, docs sediment, host hooks, filter wiring, agent map, opportunistic folds, never-as-cleanup) lives in the canonical spec. Summary of the locks:

1. Code + tests win over 2026-08-20 Implementation Decisions that still say expense 90% close or parent % uses leftover fill.
2. Leftover stays derived; parent fill is the typed amount; no leftover row.
3. Time view hides empty wells **only** when a category filter is on.
4. Do not merge Home / Analysis / Budget period engines.
5. Do not wire the parked over-check. Do not restyle the Analysis Budget pill. Do not restore on-card +/Linked.
6. Tickets are pickable later; this is not one cleanup PR.

---

## Implementation Decisions

- Maintenance backlog only. No schema, route, or npm package.
- No new domain engine. Only seam added: two functions on the existing category-filter helper (ticket 03).
- Ticket 01 rewrites contradicting Wayfinder Implementation Decisions and IMPLEMENTATION §9 “charts/budgets.”
- Ticket 02 extends existing host-hook / unwired scans (bill-tracker prior art).
- Ticket 04 shortens the ledger; does not split the screen.
- Opportunistic folds are catalogued, not scheduled.

---

## Testing Decisions

Prove an agent cannot silently undo a lock. Dummy-data helpers and source scans — no Budget screen snapshots. Engine tests (leftover, 75/90, income 90%) stay green. Ticket 03 must not break bill-tracker title-chip well parent tests.

---

## Out of Scope

Save warnings · prorate · leftover row · merge period engines · Budget Excel/PDF/charts · paint cache · persist view/filter · restyle Analysis pill · restore on-card +/Linked · dedicated 500-line split · near-duplicate merge pass · prototype HTML.

---

## Further Notes

Owner 5-step phone check is in the canonical spec. Run it after ticket 03 (and after 04 only if the error header is touched).

> Published from `/to-spec` after the 2026-08-26 Budget clean-maintainable-code audit. Seams: existing project / match / category-filter / host-hook scans. No rewrite.
