# PROTOTYPE — Cashback report revamp (throwaway)

**Not production.** Do not copy this HTML into the Expo app.

Answers: *What should Analysis → Cashback (earn ₹) look like after adding a date-wise list, a no-rate bucket, and a cashback % filter?*

This is **not** the Cashback rates matrix (`cashback-rates`). That report stays.

**Shipped app UI / theme:** [`docs/UI.md`](../../docs/UI.md) · tokens `ui/theme/tokens.ts`  
**Shipped report:** `ui/analysis/AnalysisCashbackReport.tsx` + `domain/analysis` `buildCashbackReport`

---

## Locked (owner answers)

| Decision | Value |
|----------|--------|
| Layout | **A** — % summary on top, date-wise list below. Tap a % row filters that list. |
| Blank vs 0% | **Split.** Blank = no rate. 0% = 0% applied. Old saved 0s become no rate. |
| No cashback bucket | Spends + income + investments with no rate. Transfers stay out. |
| Extra filter | **Type** (All / Expense / Income / Investment) next to Account + Cashback %. |
| Under amount when no rate | Muted **No CB** |
| Day header | Global **Net** **plus** that day’s cashback total |
| Type chip | All / Expense / Income / Investment. **No Transfer.** |
| Apply % | Same header **gift ring** as Cashback rates → existing Apply cashback % screen. Period = this report’s window. |

Blank vs 0% is a Save-path change, not only this screen.

---

## Variants (bottom switcher · ← → keys)

| Key | Name | Structure |
|-----|------|-----------|
| **A** | One page | Summary on top. Date list always below. Tap a rate = filter the list to that rate. Closest to the last paragraph. |
| **B** | Accordion | Tap a rate to expand its date-wise txns under that row. No always-on full list. |
| **C** | Two views | Pills By rate / By date. Tap a rate opens a popup of those txns, grouped by day. |

---

## Known product catch (not decided)

Today the books store cashback as a number, default **0**. Blank on the form and **0%** save as the same 0. The prototype **pretends they are different** so you can feel the buckets. Splitting them for real needs a Save-path change.

---

## How to open

```powershell
Start-Process "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\cashback-report-revamp\index.html"
```

Or double-click `index.html`.

---

## What to try

1. Stay on **A**. Type chip → **Expense** — salary and SIP drop.
2. Purple **All cashback** chip → pick **5%** only, then **5% + No cashback**.
3. Tap the **5%** summary row — date list filters; tap again to clear.
4. Day header: **Net** plus **CB** for that day.
5. Compare **0%** (Netflix `+₹0`) vs **No CB** (Fuel, Salary, SIP).

---

## Cleanup later

Delete `prototype/cashback-report-revamp/` once a variant is chosen and the real report is rewritten against app tokens.
