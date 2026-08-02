# PROTOTYPE — Link transaction screen (throwaway)

**Question this answers:** *Notes search + filter button for linking a transaction on a full screen (not a popup).*

**Not production.**

## How to open

```powershell
start "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\link-transaction\index.html"
```

## Single design

| Piece | Behaviour |
|-------|-----------|
| **Search** | Free-text on notes **and** transaction id (`T-1042` or `1042`) |
| **Filter button** | Opens bottom sheet for type, time frame, account, category, subcategory, payee, payment mode, amount min~max — chips show emoji icons where the master has one |
| **Apply / Cancel** | Apply commits filters; Cancel discards draft |
| **Active chips** | Applied filters show under the search; ✕ removes one |
| **List** | Ledger-style rows; tap to link |

**Inspiration used:** filter *fields* (notes vs everything else) from the expense-manager search screen; filter *sheet UI* (chips + Apply) from the second screenshot. App chrome stays our dark ledger look.

## Filter details

| Field | Behaviour |
|-------|-----------|
| **Account** | Multi-select when the screen needs it (e.g. Home). Hidden/fixed when already inside one account. |
| **Time frame** | Start date ~ end date (user display format). Same date in both = that one day. |
| **Category → subcategory** | Subcategory chips only appear after categories are selected; union of children for multi-select. Deselecting a category drops its orphaned subcategory picks. |
