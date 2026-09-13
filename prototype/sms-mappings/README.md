# PROTOTYPE — SMS mappings (throwaway)

**Not production.** Do not copy this HTML into the Expo app. Tokens mirror `ui/theme/tokens.ts` + `docs/UI.md`. The real screens are rewritten from a spec after you pick.

**Question:** Two Settings screens. **Live mappings** are what the app actually uses (Category / Subcategory / Payee on separate lines). A header **sparkle** opens **SMS suggestions**, empty until **Analyse**. Already-mapped keywords sit in a **collapsed** block with a rule count and tick/cross vs the live rule. New suggestions are A–Z. Overlapping groups cannot both be saved; unique groups can.

## Open

Double-click `index.html`, or:

```powershell
Start-Process "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\sms-mappings\index.html"
```

URL keeps `?screen=live` or `?screen=suggestions`.

## Screens

| Screen | Header | Body |
|--------|--------|------|
| **Live mappings** | Back · **SMS mappings** · sparkle · **+** | Only mappings you added. These would fill the next SMS. Tap a row to edit. |
| **SMS suggestions** | Back · **SMS suggestions** | Dropdown **At least N SMS** + **Analyse**. No scan until Analyse. Then evidence cards. |

Demo starts with one mapping: `(netflix)` → Category / Subcategory / Payee on **separate lines**. After Analyse at 2, **Already mapped · 1** is collapsed at the top (NETFLIX, tick/cross vs the live rule). New suggestions below are **A–Z**.

## What to try

1. Live list — Category, Subcategory, Payee each on their own line. No Live pill.
2. Sparkle → suggestions. Dropdown + **Analyse**. Already mapped stays collapsed with a count.
3. Expand already mapped — a tick only when it matches (no extra “Live Netflix” line). Mixed values are one per line; more than 3 uses **Show more**.
4. Tap **6 SMS** on a card to see those transactions.
5. **Add mapping** on a mixed word (SWIGGY subcategory) lists mixed + the options on the form.
6. Save `(swiggy)` while `(swiggy+upi)` exists → overlap error, not saved.
7. Save `(swiggy+neft)` next to `(swiggy+upi)` → allowed (unique groups).

## Verdict to capture

Does the split feel right (live first, analyse on demand, already-mapped collapsed with tick/cross, overlap blocked)? Then we build the real Settings screens from that spec — not from this HTML.
