# Excel export Accounts sheet — design

**Date:** 2026-08-02  
**Status:** Approved (template excluded)

## Goal

When **Include masters** is ON, Excel export includes an **`Accounts`** sheet with account type, opening balance / card fields, and current balance. Export-only — Import masters ignores it. Download template does **not** add an Accounts sheet.

## Behavior

- Toggle **Include masters** OFF → Transactions only (unchanged).
- Toggle ON → sheets in order: **Accounts**, then existing six master sheets, then **Transactions**.
- Rows: all accounts in app `sort_order`.
- Current Balance: domain running balance (opening + ordered txs); credit cards = positive outstanding.
- Import masters / Import transactions: ignore `Accounts` sheet.

## Headers (exact)

1. Name  
2. Account Type  
3. Icon  
4. Opening Balance  
5. Opening As Of Date  
6. Current Balance  
7. Credit Limit  
8. Billing Cycle Day  
9. Payment Grace Period  
10. Archived  

Amounts: display decimals (blank if null for optional card fields). Dates: `YYYY-MM-DD`. Archived: `Yes` / `No`.

## Out of scope

- Accounts on import template  
- Importing Accounts via Import masters  
- Color / sort order columns  
