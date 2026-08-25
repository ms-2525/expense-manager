# 04 — Save and load budgets + Settings delete + backup

**What to build:** Thin storage CRUD that writes budget cards through **`assertWrite`** + Zod at the write boundary. Category / sub delete in Settings already moves books to Others / clears the sub — those same writes must also delete matching budget rows. **Master-scope conversion deletes every budget row** (after Settings warns). Investment flag is not stored — Settings **warns** if that category has budgets, then saves as today. Wipe and full backup round-trip the table. **Still no Budget page.** Rename works later because names are not stored.

**Blocked by:** 02 — Project engine; 03 — Save rules + parked over-check

**Status:** ready-for-agent

**Parent spec:** `.scratch/budget-wayfinder/spec.md` (stories 84–94b, 98–100)  
**Code standard:** `/clean-maintainable-code` + issues README agent checklist — mandatory.

---

## Clean-maintainable-code (this ticket)

**Before:** Read SMS Autofill storage + full-backup table-columns tests + `deleteCategory` / `deleteSubcategory` + wipe list + master-scope conversion. Hook **inside existing writes** — do not fork a second delete API.

**During:** Feature storage module; host files only gain the same kind of one-line imports as SMS Autofill (schema already in 01; now backup columns, wipe if not done, delete hooks, master-scope orphan cleanup). CRUD calls `assertWrite` then SQLite. No UI. No paint cache. No stored names.

**Do not repeat:** copy-paste backup column lists in three shapes that disagree; a Budget Settings manage screen; re-implementing assert rules in SQL CHECK that contradict domain (prefer domain assert + Zod).

**After:** Storage/feature tests for CRUD + a backup column test like SMS Autofill. Confirm category delete still reassigns txs to Others. Update `AI_LEDGER.md` hook list if needed. Audit.

---

## Host hooks (README must list all of these after this ticket)

1. Schema version + create statements (ticket 01)
2. Database migrate ensure (ticket 01)
3. Wipe table list
4. Category delete + sub-category delete **inside the existing delete write**
5. Full backup table columns / restore order
6. Master-scope conversion: **delete all budget rows** inside the existing conversion write + Settings warning (budget count)
7. Settings Investment toggle: **warn** if that category has any budget rows, then save; cards stay and move tab later (live join)
8. Analysis pill + thin route — **not this ticket**
9. As-built inventory — ticket 08

Deleting a **parent** budget row must delete its sub rows (ticket 05/06 UI will call this). Deleting a category deletes all budget rows for that category (parents + subs). Deleting a sub-category deletes only that sub’s budget rows so Groceries leftover grows.

---

## Acceptance criteria

- [ ] create / update / delete / list budget cards via feature storage; Zod + `assertWrite` at write
- [ ] Parent delete cascades to its sub cards
- [ ] `deleteCategory` removes budget rows for that category; txs still go to Others
- [ ] `deleteSubcategory` removes that sub’s budget rows; txs still clear sub and stay on parent
- [ ] Wipe includes the table; full backup round-trips columns + rows
- [ ] Master-scope conversion **deletes all** budget rows (no re-point, no per-account duplicates); Settings warns first with a count
- [ ] Investment flag save: if budgets exist for that category, `WarningDialog` first; rows stay; no kind column on budgets
- [ ] Names not stored; no Budget page
- [ ] `/clean-maintainable-code` followed; tests and typecheck green

---

## Validation audit — Logic

- [ ] Invalid overlap / open-ended / sub-cap payloads never persist (assertWrite runs)
- [ ] Open-ended overlap still does not auto-end the first row
- [ ] Category delete: budget rows gone; existing Others reassign still works (regression)
- [ ] Sub delete: only that sub’s budget rows gone; leftover would grow at project time
- [ ] Parent budget delete removes child budget rows; sibling Groceries Year remains if Month deleted
- [ ] Full backup restore restores amounts as integer minor units and nullable end
- [ ] Wipe after create leaves zero budget rows
- [ ] Master-scope conversion: after convert, **zero** budget rows remain; category rewrite still works (regression)
- [ ] Investment toggle does **not** delete budget rows
- [ ] Cancel on either Settings warning leaves budgets and the switch unchanged
- [ ] Storage does not import UI
- [ ] `wouldExceedBudgets` still not called from this CRUD (Save warning parked)

## Validation audit — UI

- [ ] Settings → Categories: extra **warning dialogs only** (scope convert if any budgets; Investment flip if that category has budgets). No Budget fields on the form
- [ ] Warnings use `WarningDialog` + `confirmPaint`, not `Alert.alert`
- [ ] No Budget pill or route yet
- [ ] Backup / restore / wipe screens have no new Budget-only chrome (table is silent cargo)
- [ ] Home / Analysis / transaction form unchanged
- [ ] Prototype HTML not copied
