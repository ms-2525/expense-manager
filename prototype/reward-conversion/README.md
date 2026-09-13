# PROTOTYPE — Reward point conversion (throwaway)

**Not production.** Do not copy this HTML into the Expo app. Tokens mirror `ui/theme/tokens.ts` + `docs/UI.md`. The real screens are rewritten from `.scratch/reward-conversion/spec.md`.

**Question:** Does the locked conversion model read right on the phone — one value per account (`1 pt = ₹0.25`), the ledger pill `5%*0.25 CB` (point number without ₹), the Apply-to-existing path with its count warning, and report rows split per cashback + conversion pair, sorted by % then effective rate, with the effective rate printed?

## Open

Double-click `index.html`, or:

```powershell
Start-Process "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\reward-conversion\index.html"
```

URL keeps `?screen=` (`rates`, `conversion`, `edit`, `apply`, `txn`, `ledger`, `detail`, `report-earn`, `report-rates`). Bottom phone bar / aside list flips screens.

## Screens

| Screen | What it shows |
|--------|----------------|
| **Cashback rates** | Header now has the ⇄ **Reward conversion** ring beside the 🛡 cap-rules shield. Tap ⇄. |
| **Reward conversion** | One row per account: `1 pt = ₹0.25` (₹1.00 muted). Grouped by type when the preference is on. Tap HDFC Millennia. |
| **Edit value** | Sheet: `1 point = ₹` field, blank = ₹1.00, and **Apply to existing cashback (12)**. |
| **Apply warning** | WarningDialog with the count and the new value before anything is rewritten. |
| **New transaction** | Real hero (Amount · Date/Time · Account). Cashback % field reads `5%*0.25` with `+₹25.00` as the field accent — cashback ₹ lives inside that field, never under the amount. |
| **Ledger** | Pills: `5%*0.25 CB` (new), `5% CB` (snapshot from before the value existed), `0% CB`. |
| **Detail** | Same hero as the form; the read-only Cashback % field reads `5%*0.25` with `+₹6.25` as its accent. |
| **Cashback report** | “By rate” rows split per pair, sorted by % then effective rate: `5% @ ₹0.50 (2.50%)`, `5% @ ₹0.25 (1.25%)`, then neutral `2%`, then `0%`. |
| **Cashback rates report** | Matrix cells stack `5%` over `₹0.50 → 2.50%` / `₹0.25 → 1.25%`, one entry per pair, same order. |

## What to try

1. Cashback rates → tap the ⇄ ring → conversion list. Toggle **Group accounts by type** in the aside.
2. Tap **HDFC Millennia** → type `0.50` → **Apply to existing cashback (12)** → warning says 12 transactions → **Update 12**.
3. Back on the list, HDFC now reads `1 pt = ₹0.50` and a note says 12 transactions were updated.
4. Flip to **Ledger** — the new-snapshot card still shows ₹0.25 until re-applied; the `5% CB` card is a neutral snapshot.
5. Flip to **Cashback report** — two `5%` rows sorted by effective rate: ₹0.50 (2.50%) first, ₹0.25 (1.25%) second.

## Verdict to capture

Does one value per account + copy-on-save + Apply-with-count feel right? Do the pill and the pair-split report rows read clearly? Then build from the spec — not from this HTML.

## Cleanup later

Delete this folder once the spec exists and the real screens are built (the spec at `.scratch/reward-conversion/spec.md` is the source).
