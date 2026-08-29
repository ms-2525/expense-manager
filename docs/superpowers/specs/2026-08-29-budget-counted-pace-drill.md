# Budget — counted envelope, pace averages, and category drill (to-spec)

**Date:** 2026-08-29  
**Status:** ready-for-agent  
**Labels:** `enhancement`, `ready-for-agent`  
**Issue:** [`.scratch/budget-counted-pace-drill/spec.md`](../../../.scratch/budget-counted-pace-drill/spec.md)  
**Tickets:** [`.scratch/budget-counted-pace-drill/issues/`](../../../.scratch/budget-counted-pace-drill/issues/) (`01`–`03`)  
**Parent:** [`.scratch/budget-wayfinder/spec.md`](../../../.scratch/budget-wayfinder/spec.md)

This file mirrors the agent-ready spec. **Canonical:** `.scratch/budget-counted-pace-drill/spec.md`.

---

## Problem Statement

Credits on a Budget card inflate Remaining (₹5,000 + ₹2,654.65). The owner wants the typed envelope to stay the max, Spent to match Remaining, leftover credit visible in brackets when the signed net is negative, % in fill-bar colours, a pace matrix for **this** box plus smaller ones (including Day), Edit on the **%** sheet not ⋮, parent/leftover tap to a sub breakup then **all** postings in the time box (not counted-only), day-grouped like the Transactions tab.

## Solution

One `project` walk: counted never below 0; card Spent = counted; brackets = negative calendar net when it differs. Pace averages from counted; Edit on %. Breakup then leftover-matched lists with shared day headers. Three tickets. Analysis drills unchanged.

## User Stories

The numbered list (59 stories: envelope honesty, date order, pace, tap/list, chrome/reuse, worked examples) lives in the canonical spec. Summary of the locks:

1. Counted walk, date then id, all three tabs; no clock time.
2. Spent = counted; Remaining = fill − counted; brackets only if signed net is negative and different.
3. % / bar = counted + existing tones; tappable % is not primary blue.
4. Pace = this grain + smaller; Day has %; elapsed/remaining include today; Edit on %; no Edit on ⋮.
5. Parent/leftover → breakup (plain nets) → full lists; budgeted sub → list; day pills like Transactions; refunds included.

## Implementation Decisions

- No schema, no time field, no ⋮ Edit, no Analysis restyle, parked over-check stays unwired.
- `project` owns counted + raw net. `budgetPaceRows` owns matrix rows. Lists keep leftover matching.
- Overlay chrome: select-sheet pad, dashed Show all, overlay-footer Edit chip, shared ledger day header inside overlay scroll (no nested SectionList).

## Testing Decisions

Dummy `project` / pace / fill-copy / menu / card-lines tests. Prior art: existing Budget engine tests + `ledgerDaySections`. No full-screen snapshots.

## Out of Scope

Save warnings · prorate · time · ⋮ Edit · Analysis day groups · paint cache · schema · transfer budgets.

## Further Notes

Owner 5-step phone check is in the canonical spec. Run it after ticket **03**.

> Published from `/to-spec` after the 2026-08-29 Budget grill. Seams: `project` · `budgetPaceRows` · existing Budget UI edges.
