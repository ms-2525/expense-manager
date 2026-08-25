# PROTOTYPE — Budget / Wayfinder (throwaway)

**Not production.** Do not copy this HTML into the Expo app. Chrome copies `ui/theme/tokens.ts` + `docs/UI.md` so you can judge density; the real screen will be rewritten from the spec.

**Question:** Does the Budget page feel like the shipped app (Analysis pill, header +, subcategory group cards, dashed inactive, Settings date/amount formats), and do the locked examples behave as specified?

**Spec:** `.scratch/budget-wayfinder/spec.md`

## How to open

Double-click `index.html`, or:

```powershell
Start-Process "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\budget-wayfinder\index.html"
```

## What to try

Left rail loads **spec examples** into the phone. The phone is free-play (tabs, arrows, header +, tap a card, Linked, parent +).

Settings stand-ins sit **outside** the phone (amount format, date format, FY start). They are not Budget chrome.

### Chrome copied from the app

| Prototype | Shipped source |
|-----------|----------------|
| Analysis **Budget** pill | `AnalysisChrome` scope chips (pill, 1.5 border, `primarySoft`) |
| Budget header **+** | `HeaderIconButton` `add-outline` (Home / Transactions / manage lists) |
| Expense / Income / Investment | `FilterChipStrip` + money-flow / investment orange |
| Parent + inner sub cards | `SubcategoryGroupCard` |
| Grey / not active | `DashedFieldButton` dashed 1.5 `strokeStrong` |
| Dates | Settings `dateDisplayFormat` via `formatIsoForDisplay` |
| Amounts | Settings `amountDisplayFormat` |
| One Add/Edit sheet | DRY — header +, empty Add, parent +, tap card |

### Examples (15)

1. Analysis door — Budget pill  
2. Lived-in month · % sort (Shopping 120% first)  
3. Sub cards + parent +  
4. Fruit ₹20,000 blocked (same editor)  
5. Linked Month + Year  
6. Open-ended overlap error  
7. Raise amount from July  
8. Dotted / not active (Feb)  
9. Start mid-month  
10. Income = minimum (sort lowest %)  
11. Investment tab  
12. Refund reduces spent  
13. Half-year follows FY  
14. Empty + header add  
15. Tap card to edit (no Edit button on the card)
16. Whole envelope on Fruit — leftover ₹0, other spend is over
17. Groceries 15k · Fruit 12k — leftover ₹3k is all other until another sub is added

Section headers show **ok / warning / red** counts (not a total). Start and End are separate lines. **Linked N** sits under the parent +.

## Verdict to capture

If something looks wrong (chip, %, sort, dashed grey, sub cards, date format), say so — we change the spec. We do **not** copy this HTML into the app. Next after you’re happy: **`/to-tickets`**, then the real calculator + tests.
