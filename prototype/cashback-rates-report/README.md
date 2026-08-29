# PROTOTYPE — Cashback rates report (throwaway)

**Not production.** Do not copy this HTML into the Expo app.

Answers: *Does the locked Cashback rates matrix feel right in Analysis chrome?*

**Shipped app UI / theme:** [`docs/UI.md`](../../docs/UI.md) · tokens `ui/theme/tokens.ts`  
**Sibling chrome:** Analysis Categories matrix (`ui/analysis/AnalysisMatrix.tsx`)

---

## Locked product (from owner discussion)

| Decision | Value |
|----------|--------|
| Place | **New** gallery tile **after** existing **Cashback** (earn ₹ stays) |
| What it shows | **%** large + **×count** small on the **same line** (e.g. `5% ×12`) — no ₹ |
| Period | Same Analysis window (this mock: Aug 2026) |
| Rows | Category → expand Subcategory (incl. **No subcategory**). Payees tab: payee rows (incl. **No payee**) |
| Columns | **Accounts** that have at least one cashback % in the window |
| Multi-% | Same cell, **next line** (`5% ×12` then `1% ×3`) |
| Same % on two subs | Merges on the parent |
| Chips | **Categories \| Payees** on one page |
| Scope | Each tab follows its own master: Global = shared matrix; Account-wise = stacked single-account blocks |
| Account chip | All accounts / one account (existing Analysis chip) |
| Tap cell | Same transaction sheet as other Analysis reports, filtered to that cat/sub (or payee) × account × % |

---

## How to open

```powershell
Start-Process "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\cashback-rates-report\index.html"
```

Or double-click `index.html`.

---

## What to try

1. Hub gallery → tap **Cashback rates** (after Cashback).
2. Expand **Dining** — subcats, including **No subcategory**.
3. Tap `5% × 12` on HDFC Dining → transaction sheet.
4. Switch **Payees**.
5. Outside the phone: flip **Categories** or **Payees** to Account-wise (pretend Settings → Master scope). All accounts should **stack** per card, not share columns.
6. Account chip → **HDFC Millennia** (one column) or **ICICI Savings** (empty — no cashback this month).

---

## How to give feedback

Approve this layout, or say what to change (e.g. extra-% as a full extra row instead of a taller cell; Total column; category filter chip). Production is rewritten against app tokens — this HTML is not ported line-for-line.

---

## Cleanup later

Delete `prototype/cashback-rates-report/` once the design is in a spec and implemented.
