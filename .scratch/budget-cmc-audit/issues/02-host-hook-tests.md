# 02 — Host-hook tests to bill-tracker level

**What to build:** Source-scan tests so discarding Budget or wiring the parked over-check cannot happen silently. **No product behaviour change.**

**Blocked by:** None — can start immediately. Safe to run in parallel with **01**. If 01 already added README discard names, assert those same files.

**Status:** ready-for-agent

**Parent spec:** `.scratch/budget-cmc-audit/spec.md` (stories 71–75, 10)  
**Code standard:** `/clean-maintainable-code` + issues README agent checklist — mandatory.  
**Prior art:** `features/billTracker` host-hook tests (schema import, wipe, backup keys, thin route).

---

## Clean-maintainable-code (this ticket)

**Before:** Read the current Budget host-hook test and the bill-tracker host-hook test. Diff feature README integration points vs actual `from '@/features/budget'` imports. Do not move cascade deletes onto the barrel unless the ticket is already touching those hosts for another reason (it is not).

**During:** Extend the existing Budget host-hook test (and the parked-over-check walk). Do not add a second scan framework. Do not add host hooks that do not already exist.

**Do not repeat:** do not copy bill-tracker assertions that do not apply (Cards hub cycle, name uniqueness). Do not import Budget CRUD into `storage/local` barrel “to make the test prettier.”

**After:** Targeted host-hook + unwired tests, then `npm test` + `npm run typecheck`.

---

## What the tests must lock

Budget host-hook test should fail if any of these lose the Budget splice:

- schema create-statements import
- db migrate ensure
- wipe list includes `budgets`
- full-backup table key `budgets` (types or columns map — match how backup tests already speak)
- tab route mounts the Budget screen
- tab layout registers the budget tab
- tab bar includes the budget item
- tab-colour map includes budget
- Analysis tab imports the Budget pill / path
- Settings categories investment warning uses Budget copy
- Settings master-scope warning uses Budget copy
- category / subcategory / master-scope writes still call the Budget delete helpers

Parked-over-check walk should also scan the transaction form and transaction storage (today it can miss a wire there). Still must **not** appear on Add / Edit / SMS / recurring / Excel / transaction form / transaction storage.

---

## Acceptance criteria

- [ ] Budget host-hook test covers the list above (bill-tracker strictness, Budget files)
- [ ] Parked-over-check test fails if `wouldExceedBudgets` is imported from the transaction form or transaction storage
- [ ] Product screens unchanged
- [ ] `npm test` and `npm run typecheck` green
- [ ] README discard list still matches what the test asserts (coordinate with ticket 01 if both run)

---

## Validation audit — Logic

- [ ] Removing the wipe `budgets` line would fail the test
- [ ] Removing Analysis Budget pill import would fail the test
- [ ] `wouldExceedBudgets` still has no production caller outside the feature domain
- [ ] Cascade deletes are still invoked inside existing category / sub / scope writes (not a nested write queue)

## Validation audit — UI

- [ ] No UI change
- [ ] Discard recipe is now test-backed, not README-only
- [ ] Phone check not required
