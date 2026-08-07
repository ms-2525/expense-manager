# PROTOTYPE — Analysis redesign v2 (throwaway)

**Not production.** Do not copy this HTML into the Expo app. Product flow + density only.

Answers: *What should the redesigned Analysis tab look like under the locked product scope?*

**Shipped app UI / theme:** [`docs/UI.md`](../../docs/UI.md) · tokens `ui/theme/tokens.ts`  
**Older exploration:** [`prototype/analysis/`](../analysis/) (keep as history)

---

## Locked product scope (from product discussion)

| Decision | Value |
|----------|--------|
| IA | **Option A** — hub + focused report screens |
| Default period | **This month** |
| Density | **CA-style** — dense tables, right-aligned amounts |
| Keep reports | Categories · Cash-flow calendar · Tags · Payees · Payment modes · Top spends · Compare |
| Remove from UI | Trends · Accounts · Transfers |
| Compare | **Totals + Categories** only (not tags/payees/modes) |

---

## How to open

```powershell
Start-Process "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\analysis-redesign\index.html"
```

Or double-click `index.html`.

---

## Variants (bottom switcher · ← → keys)

| Key | Name | Structure (radically different) |
|-----|------|----------------------------------|
| **A** | Statement hub | Period control · expandable top cats (+ View all) · report list **without amounts** |
| **B** | Report portal | Almost no overview — 2× grid of report tiles with live mini-stats |
| **C** | In-place slices | Hub = P&amp;L line table · chip rail swaps Categories/Tags/Payees/Modes/Top inside hub; Calendar + Compare still push |
| **D** | Workbook tabs | Excel-like tab strip · all surfaces as ruled worksheets · sticky first column |

Each variant opens the **same report mocks as production** (not reinvented):

| Report | Production shape preserved |
|--------|----------------------------|
| Categories | Multi-period matrix + Total · category filter · N periods · expand subcats · zeros as — |
| Cash-flow calendar | Monthly grid · category filter · E / I / T per day |
| Tags / Payees / Modes | Ranked list with share % + bars |
| Top spends | Ledger-card list (largest expenses) |
| Compare | Period pickers · Metric P1/P2/Δ · category dual bars |

**Hub-only** changes: no I/E metric cards, expandable top cats + View all, report list without amounts.

---

## How to give feedback

Pick a winner, or mix: e.g. *“Hub from A, matrix from D, calendar from B.”*  
After a lock, production code is rewritten against app tokens/components — this HTML is not ported line-for-line.

---

## Cleanup later

Delete `prototype/analysis-redesign/` once the design is locked into a spec + implemented. Do not leave a variant switcher in the shipped Analysis tab.
