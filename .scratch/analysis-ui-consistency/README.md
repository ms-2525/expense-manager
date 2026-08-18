# Analysis UI consistency

Un-park Analysis chrome so the tab matches Home / ledger / Cards / Settings. No new reports. No PDF.

**Spec:** `spec.md`  
**Docs mirror:** `docs/superpowers/specs/2026-08-18-analysis-ui-consistency.md`  
**Tickets:** `issues/` (01 → 08)

## How to run

Work the frontier. 01 and 03–07 can start independently except **02 is blocked by 01** (same scope-chrome file). **08 is blocked by 01–07**.

After each ticket: logic audit + UI audit on that ticket’s surfaces, then mark the ticket done. Do not start the next ticket until those two audits pass.

## Hard locks (every ticket)

- Do not merge Home vs Analysis period engines.
- Do not change aggregation / cash-flow math / sheet paging.
- Do not revert the calendar Type KPI matrix or merge it with the Categories matrix.
- Do not merge calendar Type / Cash-flow pills with Investments Outflows / Inflows / Net pills.
- Do not sign Analysis `MoneyText` or calendar month chips.
- Do not add PDF / print / export-this-report.
- Do not restyle Home, Cards, or Settings “while here.”
