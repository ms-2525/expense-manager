# Excel masters + transactions — format samples (PRD §14)

Product name: **Expense Manager** only (never “Expanager”).

## Files

| File | Purpose |
|------|---------|
| **[`ExpenseManager-excel-template-v4.21.xlsx`](./ExpenseManager-excel-template-v4.21.xlsx)** | **Documented** template with Export? / Import? legend rows |
| **[`ExpenseManager-excel-template-import-ready-v4.21.xlsx`](./ExpenseManager-excel-template-import-ready-v4.21.xlsx)** | **Import-ready** — headers on row 1 only |

In-app **Download template** = import-ready shape (`templateWorkbook.ts`) and is the authority for headers (including optional **Time** after **Date**). Sample `.xlsx` files here may lag; prefer regenerating from the app when documenting.

---

## One transactions sheet

| Sheet name | Role |
|------------|------|
| **`Transactions`** | **Only** sheet for money rows — used by **Import transactions** and **Export** |

There is **no** separate `Data` sheet and **no** `Export Data (example)` sheet in the official product shape.  
(Older samples that had both were documentation-only; they are obsolete.)

- **Import template / Import:** fewer columns (§14.8) on sheet `Transactions` — includes optional **Time** after **Date**.  
- **Export:** more columns on the **same** sheet name `Transactions` (§14.4.1).  
- Re-import of an export file: use §14.8 columns; export-only columns are ignored.

---

## Legend rows (documented file only)

| Row | Label (col A) | Meaning |
|-----|----------------|---------|
| **1** | `Export?` | Yes/No — appears on export? |
| **2** | `Import?` | Yes/No — on import template / used on import? |
| **3** | `(header →)` | Exact headers |
| **4+** | | Sample data |

For real import: use the **import-ready** file, or strip legend rows so headers are row 1.

---

## Master sheets

Categories · Subcategories · Payment Modes · Tags · Payees · Cashback Rates  
(Icon as its own column where the app has icons.)

**Not on import template:** `Accounts` (export-only when Include masters is ON).

## Caps

- Masters: ≤ 150 rows per sheet  
- Transactions: ≤ 1000 data rows  

Canonical: **`PRD/PRD.md` §14**. Prototype: **`prototype/excel-masters/`**.
