# 01 — Discardable Budget folder + empty table

**What to build:** Budget exists as a discardable feature folder (same shape as SMS Autofill). The database can create an empty budgets table. Wipe knows the table. A README lists the host hooks. The rest of the app looks and behaves exactly as today — **no Budget pill, no route, no editor.**

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**Parent spec:** `.scratch/budget-wayfinder/spec.md` (stories 98–100)  
**Code standard:** `/clean-maintainable-code` + issues README agent checklist — mandatory.

---

## Clean-maintainable-code (this ticket)

**Before:** Read `AI_LEDGER.md`. Copy the **folder + create-statements + README** pattern from SMS Autofill. Inspect schema version bump, `PHASE_A_TABLES` / create-if-not-exists, wipe list, db migrate ensure. Do not invent a new migration style.

**During:** Smallest host edits: import create statements, bump schema version, list the table for wipe. No UI files. No engine yet. No names stored on budget rows. No new npm package.

**Do not repeat:** do not copy SMS Autofill observation/settings tables; do not duplicate money/date helpers; do not add a Budget Settings screen “for later.”

**After:** `npm test` + `npm run typecheck`. Fill the audit below. Add a short feature row to `AI_LEDGER.md` only if you register the folder/schema (keep it one line + README pointer).

---

## What the table holds (decision-rich)

One table for parent cards **and** sub rows. Integer **paise**. ISO dates. End nullable. Names live-joined later — **do not** store category name text.

Suggested columns (names may match existing style; meaning must match):

- id, user id
- category id (required)
- subcategory id (nullable)
- parent budget id (nullable; set on sub rows)
- grain (day / week / month / quarter / half-year / year)
- amount minor (integer, > 0 at write time in ticket 03)
- start ISO (required)
- end ISO (nullable = open-ended)

Additive `CREATE TABLE IF NOT EXISTS` + version bump. Hard CHECK changes follow existing schema comments (may need a dev wipe).

---

## Acceptance criteria

- [ ] `features/budget` (or equivalent name) exists with domain / storage / ui placeholders as needed, plus **README** listing host hooks (even if some hooks are “not wired yet”)
- [ ] Create statements live **in the feature**, imported by schema/migrate the same way as SMS Autofill
- [ ] Schema version bumped; existing DBs get the table via ensure
- [ ] Wipe includes the table
- [ ] No Budget route, pill, or Save-path import
- [ ] Domain folder does not import storage / ui / React
- [ ] `/clean-maintainable-code` followed; tests and typecheck green

---

## Validation audit — Logic

- [ ] Table amount column is integer minor units, not a float/text rupee
- [ ] Dates are ISO text; end may be null
- [ ] No category/sub **name** column
- [ ] Fresh migrate and existing-version ensure both create the table (same pattern as other additive feature tables)
- [ ] Wipe would drop/clear this table (list is correct even if no rows exist)
- [ ] Discarding the feature later is possible from the README hook list + dropping the folder

## Validation audit — UI

- [ ] Analysis tab is unchanged (no Budget pill)
- [ ] Home, ledger, Add/Edit transaction, SMS, recurring, Excel are unchanged
- [ ] Settings has no new Budget page
- [ ] No new colours, chips, or screens shipped in this ticket
- [ ] Prototype HTML was not copied into the app
