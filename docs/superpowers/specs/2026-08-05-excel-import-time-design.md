# Excel import Time column — design

**Date:** 2026-08-05  
**Status:** Approved  

## Goal

Excel **Import transactions** accepts an optional **Time** column so imported rows can store `transaction_time`, matching what export already writes. Blank Time remains date-only; blank Date still fails.

## Behavior

- Add **Time** to the official import header set, immediately after **Date** (same order as export).
- Time is **optional per cell**: empty → `transaction_time = null`.
- Date stays **required**.
- Accept both:
  - **Excel native time cells** (formula bar may show `09:30:00 AM` while the cell displays `09:30`).
  - **Text** via existing `parseTimeToHm` (`09:30`, `9:30`, `2:30 PM`, etc.).
- Normalize everything to storage **`HH:mm`** (24-hour, zero-padded).
- Invalid Time → row error on column Time; whole import blocked (existing all-or-nothing).
- Same-day ledger order for the import batch remains **file row order** (`sort_key`); Time is stored for display / domain sort later, not used to reorder the import batch.
- Remove Time from the forbidden-on-import list; keep ignoring other export-only columns on re-import.

## Template

- Download import template Transactions sheet includes **Time** after **Date**.
- Instructions mention: Time optional; prefer `HH:mm` 24h; Excel time cells and text both OK.
- Sample data row may leave Time blank.

## Parsing contract (`parseImportTimeCell`)

| Input | Result |
|-------|--------|
| `null` / `''` / whitespace | `null` |
| Text time | `parseTimeToHm` → `HH:mm` |
| `Date` | Clock parts → `HH:mm` |
| Excel serial number (day fraction or datetime) | Fractional day → `HH:mm` (nearest minute) |
| Invalid | Throw with clear message |

## Files (implementation)

- `importExport/excel/parseImportTime.ts` — new boundary parser + tests  
- `importExport/excel/headers.ts` — IMPORT_HEADERS / FORBIDDEN  
- `importExport/excel/types.ts` — `transactionTime` on `ValidatedImportRow`  
- `importExport/excel/validateImport.ts` — parse Time  
- `importExport/excel/commitImport.ts` — write `transaction_time`  
- `importExport/excel/templateWorkbook.ts` — instructions + sample columns  
- `PRD/PRD.md` §14.8 — allow Time on import  
- `docs/IMPLEMENTATION.md` — short note  

## Out of scope

- Changing export Time format  
- Reordering import rows by Time  
- Importing Created At / Updated At  
- Account notes / attachment bytes  
