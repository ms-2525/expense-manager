# PROTOTYPE — Budget category view (throwaway)

**Not production.** Do not copy this HTML into the Expo app. Tokens mirror `ui/theme/tokens.ts` + `docs/UI.md` so you can judge density. The real screen is rewritten from a spec after you pick.

**Question:** Budget today is **time first** (Week / Month wells, then category cards). We add a header ring **left of +** that flips to **category first** (Groceries, then its time buckets). What should that category page look like?

## Open

Double-click `index.html`, or:

```powershell
Start-Process "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\budget-category-view\index.html"
```

`←` `→` or the floating bar cycles **A–C**. Letter keys **A–C** jump. URL keeps `?variant=A&view=category`.

Tap the **grid / calendar** ring (left of **+**) to flip Category ↔ Time. Time is today’s shipped grouping, for contrast only.

## Variants (category view only)

| Key | Name | Idea |
|-----|------|------|
| **A** | Category wells | Same chrome as now, inverted. Groceries is the outer well (like Week). Inner cards are Week / Month / Year, with Fruit leftover nested on that grain. |
| **B** | Scan list | One dense row per category (emoji, name, worst %, box count). Tap to expand stacked grain bars. Built to scan many categories. |
| **C** | One grain at a time | Category header + grain chips (Day · Week · Month · …). Only the selected bucket’s fill (and subs) show. Built to compare boxes of one category. |

Header lock on all three: **view ring** then **+**, both `HeaderIconButton` rings. Expense / Income / Investment chips stay.

## Verdict to capture

**C — One grain at a time** (2026-08-26). Shipped as `BudgetCategorySection` + header grid/calendar ring. A and B were not built. Do not paste this HTML into production.
