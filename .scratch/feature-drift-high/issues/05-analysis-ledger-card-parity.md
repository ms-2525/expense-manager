# 05 — Analysis drill cards match Global ledger chrome

**What to build:** Analysis transaction lists (top spends, transfers, drill sheet) render the same meaningful ledger-card signals as Global Transactions: reconciled mark, cashback %, source icon, and account icons on multi-account paths. The “lockstep with Global” claim becomes true.

**Blocked by:** 04 — Tags + attachment marks on ledger cards; Tags in filters

**Status:** done

## Acceptance criteria

- [x] Analysis line model + storage load include the fields needed for card parity (at least reconciled, cashback %, source status; account icon metadata as Global uses).
- [x] Shared analysis→card mapper passes real values (no forced nulls for cashback/status; reconciled wired).
- [x] Top spends, transfers report, and analysis transaction sheet all pick up the parity (one mapper).
- [x] Tag pills appear when tags exist (via shared card from 04).
- [x] Prefer reusing the global multi-account card adapter/mapper rather than a second divergent mapping path.
- [x] Unit tests for mapper field pass-through; analysis load includes new fields in fixtures.
- [x] Relevant tests / typecheck green.

## Explicit non-goals

- Raising the drill-sheet row cap / “Open in ledger” deep-link (follow-up).
- New analysis reports or ranking changes.
- Changing analysis aggregation math.
