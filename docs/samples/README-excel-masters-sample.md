# Excel masters + transactions — format samples (PRD §14)

Product name: **Expense Manager** (app short mark **WM$G**).

> **Legacy sample files — do not use as current import format.**
> The `.xlsx` files in this folder are historical v4.21 samples (with legend rows on the documented file). They predate the current in-app template/export columns below. The authority for current headers is `buildTemplateWorkbook()` (in-app **Download template**) and `buildExportWorkbook()` / `PRD/PRD.md` §14. Prefer downloading a fresh template from the app rather than using these samples.

## Files

| File | Purpose |
|------|---------|
| [`ExpenseManager-excel-template-v4.21.xlsx`](./ExpenseManager-excel-template-v4.21.xlsx) | **Legacy** documented sample with `Export?` / `Import?` legend rows (out of date — headers row 3) |
| [`ExpenseManager-excel-template-import-ready-v4.21.xlsx`](./ExpenseManager-excel-template-import-ready-v4.21.xlsx) | **Legacy** import-ready sample (out of date — headers row 1) |
| `excel-masters-import-export-sample.xlsx` / `Expanager-excel-template-v4.21.xlsx` | Older obsolete samples — ignore |

In-app **Download template** is the current import-ready shape (`templateWorkbook.ts`). It is import-only (no export-only sheets or columns).

---

## Current import template (Download template)

Sheets, in order:

1. `Instructions` — never imported
2. `Categories` — `Name`, `Kind`, `Icon`, `Investment`
3. `Subcategories` — `Category Kind`, `Category`, `Name`, `Icon`
4. `Payment Modes` — `Name`, `Icon`
5. `Tags` — `Name` (no icon; no comma or semicolon)
6. `Payees` — `Name`, `Icon`, `Aliases` (optional aliases on create only)
7. `Cashback Rates` — `Percent`
8. `Transactions` — canonical import headers (§14.8):
   `Date`, `Time`, `Type`, `Income Amount`, `Expense Amount`, `Transfer Amount`, `Outflow Account`, `Inflow Account`, `Category`, `Subcategory`, `Payment Mode`, `Tags`, `Payee Payer`, `Remarks`, `Cashback Percent`, `Linked Transaction Id`

- Only **Date** and **Type** headers are always required. Optional columns and unused type-specific columns may be blank or omitted; a row still needs the columns its `Type` requires.
- `Icon` is always its own column — never inside `Name`.
- **Not on the template:** `Accounts`, `Account Types`, `Bill Trackers`, `Recurring`, `Budgets`, and export-only Transactions columns (`Transaction Id`, `Linked Parent Id`, running balances, `Reconciled`, `Status`, `Cashback Amount`, `Reward Point Value`, `Recurring Template`, `SMS Text`, `Attachments`, `Attachment Size (MB)`, `Created At`, `Updated At`).
- Import masters reads only the six importable master sheets above and ignores Account Types / export-only columns such as `Sort Order`.

---

## Export (Include masters ON)

Sheets, in order: `Accounts`, `Account Types`, `Bill Trackers`, six importable master sheets (`Categories`, `Subcategories`, `Payment Modes`, `Tags`, `Payees`, `Cashback Rates`), `Recurring`, `Budgets`, then `Transactions`.

- Master export adds export-only **`Sort Order`** on every master sheet; `Accounts` also has **`Color`** (plus Reward Point Value, Minimum Balance, Notes, Attachments); `Payees` export is `Name`, `Icon`, `Aliases`, `Sort Order`.
- `Account Types`: `Name`, `Credit Card`, `System`, `Sort Order`.
- `Transactions` export is the superset in PRD §14.4.1 (includes `Transaction Id` and export-only `Linked Transaction Id`, `Linked Parent Id`, running balances, cashback amount, reward point value, recurring template, status, SMS text, attachments, timestamps).
- Re-importing an export file is supported: only §14.8 columns + `Transaction Id` / `Linked Parent Id` (for file-local link direction) are read; other export-only columns are ignored.

---

## Legacy legend rows (documented v4.21 sample only)

| Row | Label (col A) | Meaning |
|-----|----------------|---------|
| **1** | `Export?` | Yes/No — appears on export? |
| **2** | `Import?` | Yes/No — on import template / used on import? |
| **3** | `(header →)` | Exact headers |
| **4+** | | Sample data |

The official product template has **no legend rows** — row 1 is headers. For real import with a legacy file, strip legend rows so headers are row 1.

---

## Caps

- Masters: ≤ 150 data rows per sheet
- Transactions: ≤ 1000 data rows

Canonical: **`PRD/PRD.md` §14**. Prototype: **`prototype/excel-masters/`**.
