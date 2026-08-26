# 04 — Agent map (god-file list + short ledger)

**What to build:** Future agents can find the large Budget screen and a short ledger map. **Do not split the screen in this ticket.**

**Blocked by:** **01** (same docs; 01 owns as-built freeze first).

**Status:** ready-for-agent

**Parent spec:** `.scratch/budget-cmc-audit/spec.md` (stories 81–85)  
**Code standard:** `/clean-maintainable-code` + issues README agent checklist — mandatory.

---

## Clean-maintainable-code (this ticket)

**Before:** Read AGENTS god-file table and the ledger “keep this file short” rule. Read Budget screen overlay wiring (editor, filter sheet, ⋮, Linked, pace, Analysis txn sheet). Ticket 01 must already have frozen tones and discard docs.

**During:** Documentation. Optional one-line error-header trailing actions if you are already in the screen for a comment — prefer **not** to touch the screen at all in this ticket.

**Do not repeat:** do not extract overlays “to get under 500 lines.” Do not dump IMPLEMENTATION into the ledger again.

**After:** Typecheck (docs-only is enough). If you touched the screen for the error header, run tests + owner step 1.

---

## What to write

**AGENTS extra-care list**

- Budget screen: overlay wiring (filter, editor, Linked scroll, pace, txn sheet). Read the relevant section fully; do not mid-file rewrite.
- Budget page-data hook: load + project + paint join. Do not extract a second store.

**Ledger Budget cell**

Replace the changelog-style paragraph with a **short map**:

- Door: tab + Analysis pill; discardable feature; README host hooks
- Leftover SSOT in match; parent fill = typed amount; leftover inner card derived
- Spend 75/90; income 90% flipped; parked over-check unwired
- Session-only view + category filter; time view hides empty wells only when filtered
- Chrome: FilterChip strip + Categories sheet; ⋮ not on-card +; do not restyle Analysis pill
- Pointer: IMPLEMENTATION shipped row + this CMC backlog for docs/tests

**Optional chrome (only if already in the screen)**

- Load-error header should keep the same trailing **+** / view ring as the loading header. No restyle.

---

## Acceptance criteria

- [ ] AGENTS extra-care list names the Budget screen and page-data hook
- [ ] Ledger Budget cell is a map, not a paste of IMPLEMENTATION
- [ ] Ledger still says leftover is derived, 75/90 vs income 90%, parked warning, no paint cache
- [ ] Budget screen **not** split
- [ ] `npm test` and `npm run typecheck` green
- [ ] Ticket 01 as-built freeze not reverted

---

## Validation audit — Logic

- [ ] No domain/storage behaviour change
- [ ] Parked over-check still unwired
- [ ] No new global store / URL filter

## Validation audit — UI

- [ ] No restyle of Analysis Budget pill, leftover slate, or chip kit
- [ ] If error header was changed: error state still shows + and view ring
- [ ] If the screen was not touched: UI audit is “no UI change”
