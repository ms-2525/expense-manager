# PROTOTYPE — Card statement cashback rates (throwaway)

**Not production.** Do not copy this HTML into the Expo app.

Answers: *Where should Cashback rates live on a credit-card statement, after we drop Search?*

**Shipped app UI / theme:** [`docs/UI.md`](../../docs/UI.md) · tokens `ui/theme/tokens.ts`  
**Host screen:** `app/cards/[accountId]/statement/[closeIso].tsx`  
**Report sibling:** Analysis **Cashback rates** (`ui/analysis/AnalysisCashbackRatesReport.tsx`)

---

## Locked for this mock

| Decision | Value |
|----------|--------|
| Search | **Gone** on this statement page only (account month ledger keeps Search) |
| Scope | **This card** + **this cycle** only (16 Jul–15 Aug on AXIS ACE) |
| Report | Same Cashback rates matrix (Categories \| Payees, % × count, no ₹) |
| Period / All-accounts chips | **Hidden** — already locked by the statement |

---

## Variants (flip at the bottom of the page)

| Key | Name | What it tries |
|-----|------|----------------|
| **A** | Overlay sheet | Gift ring in the header. Tap keeps you on the statement; report slides up. |
| **B** | Full-screen push | Same ring. Tap replaces the page with the report. Back returns to the statement. |
| **C** | Inline fold | **Rates** pill in the header. Tap opens the matrix **on the same page**, under Paid. |

---

## How to open

```powershell
Start-Process "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\card-statement-cashback-rates\index.html"
```

Or double-click `index.html`. Use the bottom bar or `←` `→` to switch A / B / C.

---

## What to try

1. Confirm Search is gone on all three.
2. Tap the new header control and see how the report appears.
3. Expand **Food**, tap a **%** (pretend transaction sheet).
4. Say which you want — or mix, e.g. “A’s overlay with C’s Rates label”.

---

## Cleanup later

Delete `prototype/card-statement-cashback-rates/` once a variant is picked and implemented.
