# Budget / Wayfinder — design / to-spec

**Date:** 2026-08-20 (grill lock 2026-08-25)  
**Status:** ready-for-agent  
**Labels:** `enhancement`, `ready-for-agent`  
**Issue:** [`.scratch/budget-wayfinder/spec.md`](../../.scratch/budget-wayfinder/spec.md)  
**Tickets:** [`.scratch/budget-wayfinder/issues/`](../../.scratch/budget-wayfinder/issues/) (`01`–`08`)  
**Follow-on:** [`.scratch/budget-cmc-audit/spec.md`](../../.scratch/budget-cmc-audit/spec.md) (2026-08-26 CMC audit backlog — docs/tests; not a rewrite)

This file mirrors the agent-ready spec. **Canonical:** `.scratch/budget-wayfinder/spec.md`.

---

## Problem Statement

The user can record income, expense, and investment-marked expense, and can see where money went in Analysis, but there is no place to say “Groceries should be ₹15,000 this calendar month” (or this week, quarter, half-year, or financial year) and then see a fill bar of postings against that number.

They need a **wayfinder**, not a lock: set an amount for a category, optionally split it into sub-category slices, for a chosen time box, with a start date and optional end date. The same category may have more than one wayfinder. Analysis is only the door.

When they split Groceries ₹15,000 into Fruit ₹12,000, Fruit must count **only Fruit**, and the leftover ₹3,000 must be everything else in Groceries until they add another slice. Screens must match the rest of the app. Work must live in a **discardable folder**, like SMS Autofill.

---

## Solution

A **Budget** pill on the Analysis header opens a new Budget page (Expense / Income / Investment tabs, header outline **+**, collapsible time-box sections with own arrows and **ok / warning / red** counts). Each card is category + time box + typed amount + start + optional end; the amount repeats every box while in force. Month = calendar; week = Monday; Q / half-year / year = Settings FY.

Subs are inner cards inside the parent group. **Residual leftover:** Groceries ₹15,000 + Fruit ₹12,000 → parent fill is typed ₹15,000 (all Groceries); leftover ₹3,000 is a last inner card **All other sub-categories (N)** until another slice is added. Fruit spend does not fill leftover on a parent that already has a Fruit slice. **One** Add/Edit sheet. Not-active = dashed border. Dates and amounts follow Settings. Save paths do **not** warn in this version.

**Build order:** database + isolated engine + dummy-data tests, **then** UI.

---

## User Stories

The numbered list (100 stories: door, add, arrows, residual leftover, DRY editor, Settings delete/rename, parked warning, backup) lives in the canonical spec. Summary of the locks:

1. Analysis door is a **pill**, not title-sized text.
2. Header outline **+** is the only Add; one editor for create/edit/sub.
3. Parent leftover = typed amount minus slices on **that** card; unbudgeted subs + no-sub fill leftover.
4. Section headers show ok / warning / red, not a total.
5. Start and End on separate lines; Linked N under the parent +.
6. Open-ended overlap is an **error** (no auto end). Parked save warning stays unwired.
7. Income 90% flipped: far **red**, close **amber**, hit/over **green**.
8. Investment switch: **warn**, then cards **move tab**. Master-scope switch: **warn**, then **delete all** budget rows.
9. Edit locks category + grain. Dirty editor Keep/Discard. Delete confirms.

---

## Implementation Decisions

- Discardable feature folder (SMS Autofill shape): own domain/storage/UI + README hooks.
- Do not follow Analysis window/account/type chips. Do not add a Budget paint cache.
- **Primary test seam:** one pure **project** function (definitions + reporting lines + visible box + FY start month → spent / leftover fill / remaining / tone / percent / active) and one pure **write-assert** function (overlap, open-ended, sub cap, parent-below-subs, dates, amount). Sort helper sits next to project.
- Parked `wouldExceedBudgets` (transaction date, residual matching) — unit-tested, **not** called from Add/Edit/SMS/recurring/Excel.
- Month = calendar; week = Monday; quarter / half-year / year = Settings FY. Half-year is new: H1/H2 **only** from FY start month (April → Apr–Sep / Oct–Mar). Never calendar Jan–Jun.
- **Two money layers:** engine/SQLite/sub-cap/remaining/tones = integer paise only. Spend bar: integer % **&lt;75** green, **75–90** amber, **after 90** red. Income still `spent * 10 >= fill * 9` close / `spent >= fill` cleared. Parent **fill** = typed amount (all category postings). Leftover fill = typed − slices on **that** parent, painted as a last inner card when slices exist. On-screen **%** = `floor(spent * 100 / fillAmount)`. **Display:** Settings amount format + currency symbol. Settings key `integer` is no commas, still 2 decimals — not whole rupees. **Dates** use Settings date format. Format at the UI edge only.
- Residual leftover (from prototype): leftover inner card `fillAmount = typed − sum(slices on THAT parent)`; leftover lines skip subs that already have a slice on that card; leftover 0 + other spend → leftover card over. Parent envelope includes sliced spend.
- Expense spent = form-signed net (refunds reduce). All accounts. Transfers ignored. Income = minimum target; same 90% integer split (behind / close / cleared).
- Schema: one budget-cards table, integer minor units, ISO dates, nullable end. Version bump + create-if-not-exists. Wipe + full backup round-trip. Category/sub delete removes rows inside the existing write. Master-scope conversion **deletes all** budget rows (warn first). Investment flag live-joined (warn before flip if budgets exist). Names live-joined.
- UI last: Analysis Budget **pill**; Budget header **+**; one editor; Subcategories-shaped parent+subs; leftover last inner card **All other sub-categories (N)** (no Unallocated caption); section ok/warning/red; Start/End two lines; Linked N under +; dashed not-active; overlay sheets; never nest Modal under keyboard scroll.

---

## Testing Decisions

Test **engine behaviour** with dummy lines, not UI. Must cover: grains + FY halves (**April and a non-April** FY start); residual leftover (no slices = all category, no leftover card; Fruit 12k of Groceries 15k → parent keeps 15k, leftover inner card 3k excludes Fruit; Year without Fruit still gets Fruit; leftover 0 + other spend → leftover card over; deleting Fruit returns spend to leftover and drops the leftover card); partial first/last box not prorated; open-ended overlap error; adjacent vs same-day; integer sub cap and leftover; integer spend 75/90 tones; refunds; transfers ignored; income tones; not_active; sort helper. Prior art: Analysis aggregation tests, credit-card status engine tests, SMS Autofill feature tests.

---

## Out of Scope

Save warnings (parked), account filter, Analysis last-N, prorate, auto-end, sub dates independent of parent, Fruit-only with no parent card, transfer budgets, calendar year, rollover, charts/PDF/Excel of budgets, restyle of Analysis reports, copying prototype HTML into the app.

---

## Further Notes

Owner pull-forward of PRD “budgets.” User-visible ship updates `docs/IMPLEMENTATION.md` in the same change set. Error notices must name category and leftover rupees. Prototype at `prototype/budget-wayfinder/` is throwaway chrome lock only.

---

## Comments

> Re-published from `/to-spec` after prototype review. Residual leftover locked. Seams: project + assertWrite + parked wouldExceed. Chrome lock as in the canonical spec. Grill 2026-08-25: income 90% flipped; Settings switch warnings; editor locks / unsaved leave / delete confirm. Tickets `01`–`08` in `.scratch/budget-wayfinder/issues/`.
