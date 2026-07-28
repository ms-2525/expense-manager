# PROTOTYPE — UI screens (throwaway)

**Question this answers:** *What should Phase A main screens look like with our minimal dark theme?*

**Not production.** Do not copy this HTML into the Expo app. When you pick a vibe, we freeze colors into Ticket 01 (NativeWind theme) and rebuild properly.

## How to open (Windows)

1. Open File Explorer  
2. Go to:  
   `C:\Users\mayan\CascadeProjects\Expense Manager\prototype\ui-screens\`  
3. Double-click **`index.html`** (Chrome or Edge)

Or in PowerShell:

```powershell
start "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\ui-screens\index.html"
```

## Font

**Manrope** (Google Fonts) — user-selected app font for prototypes and (later) the real app theme.

## Screens (v2)

| # | Screen | Notes |
|---|--------|--------|
| 1 | Onboarding | Offline vs Online once |
| 2 | Home | Period **dropdown**; each account card has Income / Expense / Transfer; + green / − soft red; no “owed” |
| 3 | Add transaction | Account first; type pills; 2-col fields; date `YYYY-MMM-DD`; tag pills; large remarks |
| 4 | Transactions list | NEW — ledger grouped by day, T-ids, running bal, filters |
| 5 | Accounts | Colored balances only |
| 6 | Online login | Email/password |

Use the **white bar** at the bottom or the list on the right. Arrow keys work too.

## How seriously to take this HTML

| Take seriously | Don’t sweat |
|----------------|-------------|
| What appears on each screen | Exact pixel spacing |
| Order of fields (e.g. account first) | Browser’s native dropdown menu look |
| Green / red money colors | Tiny shadow or border polish |
| Period = dropdown idea | How Windows paints `<select>` arrows |
| I/E/T inside account cards | Scroll bounce, keyboard, real pickers |
| Font family (Manrope) | Anti-aliasing vs phone |

**This is a mood + layout sketch.** The real Android app uses native sheets/pickers and will look sharper.

### Suggested review (10–15 minutes)

1. Flip all screens once.  
2. For each screen ask only: *Can I do my job? Is anything missing or confusing?*  
3. Write 3–5 bullets of changes max (not a pixel audit).  
4. Stop when the *story* of the screen is right.

## After you review

Tell us what to change (e.g. denser home, larger amounts, different blue). Then we lock theme tokens and start Ticket 01.
