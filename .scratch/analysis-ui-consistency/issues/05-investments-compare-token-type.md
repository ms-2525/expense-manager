# 05 — Investments KPI / pills and Compare selected border use official type

**What to build:** Investments Inflow / Outflow chips and Outflows / Inflows / Net pills use official Manrope bold (not raw `fontWeight: '700'`). Selected pill / Compare period-chip borders use official action blue. The two Investments KPI amounts and the three view pills stay; they are not replaced by count wells or calendar pills.

**Blocked by:** None — can start immediately.

**Status:** done

**Parent:** `.scratch/analysis-ui-consistency/spec.md`  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` (mandatory).

### Agent delivery notes

- Replace raw `fontWeight: '700'` with `fonts.bold` on Investments KPI labels and view pills.
- Selected Investments pill border: official `28, 108, 255` (same family as Compare’s existing selected border). Reuse one token if both files already hardcode the same official rgba.
- Keep local pill rows. Do **not** merge with calendar Type / Cash-flow pills. Do **not** swap KPI chips onto `CountCell`.
- Money stays `MoneyText` with profile amount format. Inflow green / outflow orange unchanged.
- Compare picker chips: token-align selected border only if it is not already official blue. Do not restyle the compare table or dual bars.

### Do not touch

- Investment matrix math / `investmentMatrixView` values (`outflows` / `inflows` / `net`).
- Calendar chrome (ticket 04).
- Categories `AnalysisMatrix` (ticket 07).

### Acceptance criteria

- [x] No raw `fontWeight: '700'` on the Investments report
- [x] Selected Investments pill uses official action-blue border
- [x] Inflow / Outflow still show `MoneyText` amounts
- [x] Switching Outflows / Inflows / Net still changes the matrix
- [x] Compare period chips still single-select per column
- [x] `npm run typecheck` if needed

### After this ticket — logic audit

- [x] `setInvestmentMatrixView` still the only view switch
- [x] `displayFlow` mapping (inflows → income heat, else investment) unchanged
- [x] Compare `setCompare` still independent for P1 / P2
- [x] Compare Δ colouring unchanged

### After this ticket — UI audit

- [x] Open Investments: two KPI chips + three pills + matrix
- [x] Selected pill reads as official blue, not leftover light blue
- [x] Open Compare: period chips select; table and category bars unchanged
- [x] Nearby regression: calendar Type / Cash-flow pills (if you glance at Cash-flow) still look like their own control

### Done means

Investments and Compare look like the rest of the app’s type tokens without sharing the calendar’s pill row.
