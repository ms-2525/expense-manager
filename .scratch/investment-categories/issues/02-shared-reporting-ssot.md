# 02 — Shared reporting SSOT (classifier + flow totals)

**What to build:** One pure domain module that both Home and Analysis will use later: given transaction **type**, **categoryIsInvestment**, and form-signed **amount**, classify into income | expense | investment | transfer and fold into flow totals (minors + counts). Proved only by unit tests in this ticket — no Settings/Home/Analysis UI required.

**Blocked by:** None — can start immediately (parallel with 01).

**Status:** ready-for-agent

**Parent design:** `docs/superpowers/specs/2026-08-08-investment-categories-design.md` (Implementation: shared SSOT, E1, R1)  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` (mandatory).

### Agent delivery notes (best output)

- **This is the single source of truth** for the expense vs investment split. Ticket 03 and 04 must call this — do not leave a “temporary” second implementation.  
- **Pragmatic, not a framework:** small pure classifier + totals fold; optional thin line shape. No DI container, no generic reporting engine, no UI imports.  
- Classification rules:  
  - `expense` + investment flag → **investment**  
  - `expense` + not flag → **expense**  
  - `income` → **income**  
  - `transfer` → **transfer**  
- Totals identity (form-signed expense lines):  
  `expenseMinor + investmentMinor === sum(all expense-type amounts)`  
- Negatives (R1): negative expense on investment reduces **investment**, never auto-income.  
- Income and transfer totals ignore the investment flag.  
- Design the public API so Home (windowed lines + transfer undouble later) and Analysis (period lines) can both feed it with a **minimal adapter** — do not force one mega DTO for the whole app.  
- Prefer placing next to existing money/analysis pure helpers; export from the natural domain barrel if that is the project pattern.  
- Tests are the demo for this ticket.

### Acceptance criteria

- [ ] Pure classifier API documented by tests (all four outcomes)
- [ ] Pure totals fold produces income / expense / investment / transfer minor + count
- [ ] E1 identity tests (including mixed investment + lifestyle expense)
- [ ] R1 negative investment reduces investment bucket
- [ ] Flag does not move income or transfer amounts
- [ ] No React / SQLite in this module
- [ ] `npm test` / `npm run typecheck` green for new coverage
- [ ] **Milestone audit — logic:** Re-read design E1/R1/math unchanged; add any missing edge cases found in audit (zero amounts, all investment, all lifestyle)
- [ ] **Milestone audit — UI:** N/A — confirm module has zero UI coupling; note public function names for 03/04 agents

### Done means

Any later ticket can import one domain API and get correct buckets. Do not merge 03/04 until this audit is complete.
