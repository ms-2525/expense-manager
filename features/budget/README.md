# Budget / Wayfinder

**Discardable feature.** Almost all code lives under `features/budget/`.

## What it does

- Per-category (and optional sub-category) repeating envelopes: day / week / month / quarter / half-year / year.
- Sub-category slices stay inside the parent card’s dates. They can be tighter. If the parent has no end, the slice may have an end or stay blank.
- Tab **Budget** (wallet icon). Analysis has no Budget header pill.
- Header **grid** ring (left of **+**) flips to **category view** (`BudgetCategorySection`, prototype C): one board per category, `FilterChipStrip` grain chips in Year → Day order (Cards hub fill/outline; green / amber / red from that bucket’s parent bar; sideways scroll), one selected time-bucket card. **Calendar** ring switches to time boxes. Session-only; default is category. Period ‹ › is the shared `BudgetPeriodStepper` on the selected grain (same offsets as time view). Category-header ⋮ acts on that selected parent.
- Page chip row is one sideways-scroll `FilterChipStrip`: Expense / Income / Investment, then one **Categories** chip (`buildBudgetPageFilterChips`). Tap opens `BudgetCategoryFilterSheet` (CenteredOverlay + wrapping `FilterChip` boxes): only categories with budgets on this tab, multi-select, each box shows the category emoji and is green / amber / red from the worst time-bucket (`worstBudgetChipTone`). Empty selection = all. One pick: pill shows that emoji + name. Several: pill stays **Categories** with one count badge (do not also put the number in the label). Any pick: trailing X clears the filter (nested hit; does not open the sheet). Session-only; both views. Time view hides grain wells that have none of the picked categories. Linked scroll adds the target category when the filter would hide it.
- Each time box is a Home type-group panel: `surfaceAlt` header (title + period field), recessed `backgroundElevated` well, then budget cards inset below (`budgetGrainPaint` — do not fill the well with `surfaceAlt`). Grain ‹ › hide when that neighboring box is outside the saved cards on the current tab (same hide as Home, not a greyed button). Never steps into the future. Period field matches Home height (`52`); dates follow Settings. Day includes the weekday (` · Wed`); other grains do not.
- Residual leftover: a Groceries ₹15,000 card with a Fruit ₹12,000 slice still shows ₹15,000 on Groceries (all Groceries postings). Leftover ₹3,000 sits on a last inner card **All other sub-categories (N)** — only when that parent has one or more sub slices. N is unbudgeted subs on that category. That leftover card uses the same `GradientSurface` `system` slate as Settings → Categories **Others**.
- Tap a parent, sub, or leftover inner card: Analysis transaction sheet for that card’s box (leftover uses leftover matching). **Edit budget** only on stored parent/sub rows — leftover is derived. Tap the **%** (Week / Month / Quarter / Half-year / Year only) for a Budget · Spent · Safe matrix of strictly smaller boxes (`budgetPaceRows`: fill ÷ box, postings in today’s nested window, remaining ÷ days left). Day cards have no matrix.
- Parent **⋮** (`ellipsis-vertical`) opens `BudgetParentMenuSheet` → `ActionOptionSheet` (same overlay as Attach): **Add sub-category**, and **Linked (N)** when 2+ parents share the category. Linked sheet rows show a centered `BudgetPill` (grain label, no tap of its own), then the fill. Tap a row to close the sheet and scroll to that category card (opens a collapsed time box first). Same highlight as Settings → Subcategories.

**Canonical spec:** `.scratch/budget-wayfinder/spec.md`

## Integration points (remove these to discard)

1. `storage/local/schema.ts` — `SCHEMA_VERSION`, `PHASE_A_TABLES` entry, import of `getBudgetCreateStatements`
2. `storage/local/db.ts` — version migrate ensure + import of create statements
3. `storage/local/wipeLocalData.ts` — `budgets` in wipe order
4. `storage/local/categories.ts` — `deleteBudgetsForCategory` inside existing category delete
5. `storage/local/subcategories.ts` — `deleteBudgetsForSubcategory` inside existing subcategory delete
6. `importExport/fullBackup` — `budgets` table columns / restore order / integrity refs. Parent cards insert before leftover slices. Older files without the table wipe live budget rows (full replace).
6b. `importExport/excel` — Include masters ON writes **Budgets** (stored parent + sub-category cards). Not on the template; Import masters ignores the sheet. Derived leftover cards are not rows.
7. `storage/local/masterScopeConversion.ts` — `deleteAllBudgetsForUser` inside category-family conversion
8. `app/settings/master-scope.tsx` — warning + budget count when converting categories
9. `app/settings/categories.tsx` — Investment toggle warning when that category has budgets
10. Tab **Budget** (`app/(tabs)/budget.tsx` + `FloatingTabBar`)
11. `docs/IMPLEMENTATION.md` + `AI_LEDGER.md` feature row (shipped)

## Discard recipe

Delete the `features/budget` folder, then remove each numbered host hook above. Drop the `budgets` table (or wipe). Schema version can stay; `CREATE IF NOT EXISTS` is gone once the import is removed.

## Tables

- `budgets` — parent cards and sub rows in one table. Integer `amount_minor` (paise). ISO `start_iso` / nullable `end_iso`. No category or subcategory **name** columns.

## Follow-on (not started)

Clean-maintainable-code audit backlog: `.scratch/budget-cmc-audit/spec.md` (tickets `01`–`04`). Docs/tests first. **Do not** start a Budget rewrite from that folder.

## Intentionally deferred

- Save-path over-budget warning (parked forever in this spec — helper exists unwired)

## Out of scope

Save warnings on write paths · account filter · Analysis last-N · prorate · auto-end open cards · Fruit-only with no parent · transfer budgets · calendar-year Year · rollover · Budget PDF/charts · Budget paint cache
