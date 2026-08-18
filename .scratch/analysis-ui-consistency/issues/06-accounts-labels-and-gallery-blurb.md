# 06 — Accounts mini-bars say Inc / Exp / Inv / Trf; gallery cash-flow blurb matches the calendar

**What to build:** On the Accounts report, the four mini-bar labels read **Inc / Exp / Inv / Trf** (same words as catch-up / Excel). The hub gallery tile for Cash-flow calendar describes Type vs Cash flow — it no longer says **E / I / T per day**.

**Blocked by:** None — can start immediately.

**Status:** done

**Parent:** `.scratch/analysis-ui-consistency/spec.md`  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` (mandatory).

### Agent delivery notes

- Change only the four short mini-bar labels on the Accounts report. Full words on the stat cells (Income / Expense / Investment / Transfer) stay.
- Do not change mini-bar colours, fractions, net cash-flow, or tap → account category matrix.
- Update the cash-flow entry in the Analysis report catalog `desc` so the hub gallery matches the live calendar.
- Extend `ui/analysis/__tests__/analysisReports.test.ts`: cash-flow `desc` must not contain `E / I / T` and must mention Type or Cash flow.

### Do not touch

- Accounts net math (`analysisCashflowNetMinor`).
- Calendar grid copy or Type KPI labels.
- Other gallery titles / descriptions.

### Acceptance criteria

- [x] Mini-bar labels are Inc / Exp / Inv / Trf (not I / E / Inv / T)
- [x] Stat cell full words unchanged
- [x] Hub gallery cash-flow tile no longer says E / I / T
- [x] Catalog unit test asserts the new blurb
- [x] `npm test -- ui/analysis/__tests__/analysisReports.test.ts` green

### After this ticket — logic audit

- [x] Account card tap still routes to that account’s category matrix with the current scope
- [x] Totals / counts / net unchanged
- [x] Report id `cashflow` still opens the calendar; `showFlow` still false

### After this ticket — UI audit

- [x] Analysis hub: cash-flow gallery line matches Type / Cash flow language
- [x] Open Accounts: four mini-bars readable as Inc / Exp / Inv / Trf
- [x] Nearby regression: Top / breakdown gallery tiles unchanged

### Done means

Owner no longer sees letter-code gibberish on Accounts or on the cash-flow gallery tile.
