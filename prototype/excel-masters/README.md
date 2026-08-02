# PROTOTYPE — Excel masters + transactions (PRD §14 v4.21)

**Throwaway HTML.** Product rules: **`PRD/PRD.md` §14**.  
**Workbook sample:** `docs/samples/ExpenseManager-excel-template-v4.21.xlsx`.

Open `index.html` in a browser. Use ← →, the side panel, or `?screen=1` … `?screen=12`.

## Screens

| # | Screen | Notes |
|---|--------|--------|
| 1 | **Excel hub** | Template header · Import transactions · Import masters · Export |
| 2–5 | **Import transactions** | Data only; all-or-nothing |
| 6–9 | **Import masters** | Create-missing; **Icon** separate column; counts preview |
| 10–11 | **Export** | Include masters **off** by default · on + Account-wise tip |
| 12 | **Share** | System share mock |

## Product locks reflected

- One multi-sheet template (masters + Data); **Icon** never inside Name  
- Two import buttons; sheet name + header match; random sheets ignored  
- Masters: create-missing, dedupe uniques, Icon on create only  
- Tags / Cashback: no Icon column  
- Export Data: Transaction Id, Time, running balances, SMS, Attachments, Size (MB 0.22), timestamps, …  
- Tags/Attachments lists: `Tag1, Tag2`  
- Global only; Account-wise empty sheet + inform  

## Not this prototype

- Full backup (ticket 15)  
- Live ExcelJS / document picker (static UI)  
