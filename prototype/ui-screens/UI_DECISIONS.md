# UI decisions from prototype (must match PRD §28)

**Canonical source for implementers:** `PRD/PRD.md` **§28** (and §10.4a–b, §10.12, §11, §12).  
This file is a short working mirror so the prototype folder stays self-explanatory. If anything conflicts, **PRD wins**.

## Font
- **Manrope** for all app UI.

## Home
- Search bar (payee, remarks, T-id, etc.).
- Period control = **dropdown** (not chips).
- Each **account card** shows for selected period:
  - Balance (green if +, soft red if −; no “owed” word)
  - Income amount + **txn count**
  - Expense amount + **txn count**
  - Transfer amount + **txn count**

## Add transaction
- **Account** above Income / Expense / Transfer type control.
- Category + subcategory side by side (hidden/disabled for transfer).
- Date display: `YYYY-MMM-DD` + weekday (e.g. `2026-Jul-28 · Tue`).
- Tags as pills; remarks large box.
- **Subtle full-screen background tint** by type (expense soft red, income soft green, transfer soft blue).
- **Masters show icons**: account, category, subcategory, payment mode, payee/payer.
- Icon **once** (leading) — not duplicated in option text.
- **Link to original** immediately **before** “Matched to statement”.

### Dynamic label rule (`payee_payer` field)
| Type | Label |
|------|--------|
| Expense | **Payee / Merchant** |
| Income | **Payer / Source** |
| Transfer | **Payee / Payer (Optional)** |

### Linking (refund)
- Optional **Link to original** on child; search overlay; max one linked original per child; many children → one original.
- **Original detail:** reverse section **Linked transactions** (PRD §10.8.1); omit when empty; not required on ledger list.

## Transactions list (ledger)
- Day headers: date + **weekday**.
- **Search icon** next to settings (not full-width search bar). Compact filters.
- Density: **≥10 cards** visible in list viewport.
- Leading icon: **subcategory if set, else category**; transfer → transfer icon.
- Row1: Category · Subcategory (highlight) | T-id top right  
- Row2: Payment mode · Payee (**muted**) | Amount  
- Row3: Notes 1 line | tag + running bal  
- Card tint + tags by type.
