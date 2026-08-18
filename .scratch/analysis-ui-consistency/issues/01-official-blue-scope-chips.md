# 01 — Official action blue on Analysis filter chips

**What to build:** On Analysis (hub and every report that shows Account / Type chips), the **All accounts** chip and the **All** type chip use the same action blue as Home / Cards. Expense / Income / Transfer keep their money colours. Investment stays orange. Category stays purple. Period-count stays orange.

**Blocked by:** None — can start immediately.

**Status:** done

**Parent:** `.scratch/analysis-ui-consistency/spec.md`  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` (mandatory).

### Agent delivery notes

- Touch only Analysis scope-chip tone definitions (the leftover `61, 139, 255` borders on account + “all” type).
- Official RGB is `28, 108, 255`. Prefer an existing token (`settingsSectionAccents.data.border`, `primaryGlow`, or the same official rgba already used on Compare / Investments selected pills). Do not invent a third blue.
- Do **not** replace these chips with `FilterChipStrip` — they are independent sheet triggers, not a single-select strip.
- Do **not** change chip layout, labels, or which sheets they open.
- Do **not** restyle purple / orange / money-flow chip colours in this ticket.

### Do not touch

- Period field geometry, grain sheet, custom-range overlay (ticket 02).
- Domain aggregation, period engines, calendar grid, report bodies.

### Acceptance criteria

- [x] Account chip border uses official action-blue RGB (`28, 108, 255`), not leftover `61, 139, 255`
- [x] Type chip **All** uses the same official blue
- [x] Expense / Income / Transfer / Investment / Category / period-count chip colours unchanged
- [x] Tapping a chip still opens the same SelectField sheet
- [x] Targeted tests for any extracted tone helper; otherwise no new test required
- [x] `npm test` for any new/changed unit test file + `npm run typecheck` if public types changed

### After this ticket — logic audit

- [x] Chip → sheet mapping unchanged (account / flow / category / period count)
- [x] `isAnalysisFlow` / FLOW_OPTIONS order unchanged (do not map `ANALYSIS_FLOWS` at module load)
- [x] No change to `useAnalysis` setters or scoped lines

### After this ticket — UI audit

- [x] Analysis hub: All accounts + All type chips match Home/Cards blue on the dark canvas
- [x] Open Categories (or Top): type chip still reads as the selected type colour when not All
- [x] Investment type chip still orange
- [x] Nearby regression: period field and other chips still sit on one row and still open sheets

### Done means

Owner opens Analysis and the default chips no longer look like a lighter leftover blue. Ticket 02 may start.
