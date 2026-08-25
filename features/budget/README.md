# Budget / Wayfinder

**Discardable feature.** Almost all code lives under `features/budget/`.

## What it does

- Per-category (and optional sub-category) repeating envelopes: day / week / month / quarter / half-year / year.
- Analysis header **Budget** pill opens the Budget page.
- Residual leftover: a Groceries ₹15,000 card with a Fruit ₹12,000 slice uses leftover ₹3,000 for every other Groceries posting.

**Canonical spec:** `.scratch/budget-wayfinder/spec.md`

## Integration points (remove these to discard)

1. `storage/local/schema.ts` — `SCHEMA_VERSION`, `PHASE_A_TABLES` entry, import of `getBudgetCreateStatements`
2. `storage/local/db.ts` — version migrate ensure + import of create statements
3. `storage/local/wipeLocalData.ts` — `budgets` in wipe order
4. `storage/local/categories.ts` — `deleteBudgetsForCategory` inside existing category delete
5. `storage/local/subcategories.ts` — `deleteBudgetsForSubcategory` inside existing subcategory delete
6. `importExport/fullBackup` — `budgets` table columns / restore order / integrity refs. Parent cards insert before leftover slices. Older files without the table wipe live budget rows (full replace).
7. `storage/local/masterScopeConversion.ts` — `deleteAllBudgetsForUser` inside category-family conversion
8. `app/settings/master-scope.tsx` — warning + budget count when converting categories
9. `app/settings/categories.tsx` — Investment toggle warning when that category has budgets
10. Analysis title pill (`app/(tabs)/analysis.tsx`) + thin Budget route (`app/budget.tsx` + `app/_layout.tsx`)
11. `docs/IMPLEMENTATION.md` + `AI_LEDGER.md` feature row (shipped)

## Discard recipe

Delete the `features/budget` folder, then remove each numbered host hook above. Drop the `budgets` table (or wipe). Schema version can stay; `CREATE IF NOT EXISTS` is gone once the import is removed.

## Tables

- `budgets` — parent cards and sub rows in one table. Integer `amount_minor` (paise). ISO `start_iso` / nullable `end_iso`. No category or subcategory **name** columns.

## Intentionally deferred

- Save-path over-budget warning (parked forever in this spec — helper exists unwired)

## Out of scope

Save warnings on write paths · account filter · Analysis last-N · prorate · auto-end open cards · independent sub dates · Fruit-only with no parent · transfer budgets · calendar-year Year · rollover · Budget Excel/PDF/charts · Budget paint cache
