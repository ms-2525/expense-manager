# PROTOTYPE — Apply cashback % (Search-style) · throwaway

**Not production.** Do not copy this HTML into the Expo app.

Answers: *Does bulk-apply belong on a Search-like page, opened from a header ring next to Hide archived on Cashback rates?*

**Shipped chrome copied:** Search (`app/transactions/search.tsx`) · `TransactionSearchActiveChipStrip` · `TransactionFilterSheet` · `HeaderIconButton` rings · `AnalysisTransactionSheet` / ledger cards · `WarningDialog` · `FormFooter`.

---

## Locked for this mock

- Entry: **header ring to the left of Hide archived** on Cashback rates.
- Page chrome = **Search** (well, funnel, chips, day list) plus tick boxes, that account’s **% chips**, Apply.
- **Cashback rates master = Account-wise** (your setup): **one account at a time**. Chips are that card’s list, same as Add transaction.
- Pre-seed: **Time frame = Analysis window**, **Type = Expense**, **Cashback = No rate**.
- Confirm = `WarningDialog`. Write = same Cashback % as Edit.

---

## How to open

```powershell
Start-Process "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\cashback-rates-bulk-apply\index.html"
```

---

## What to try

1. On Cashback rates, tap the **%** ring (left of the eye).
2. You land on a Search page. Funnel shows a badge (pre-seeded filters).
3. Tap the funnel → pick **HDFC Millennia** (and/or Dining) → Apply.
4. Tick spends (or Select all) → **5%** → Apply → confirm.

---

## Cleanup later

Delete this folder once a spec exists and the real screen is built.
