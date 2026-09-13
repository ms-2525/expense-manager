# 02 — Store + backup

**What to build:** Live mappings persist on the device. The owner can save, edit, and delete them through the feature store. Overlapping match text is rejected at write. Wipe and full backup know the table. Settings still has no SMS mappings tile.

**Blocked by:** 01 — Mapping engine

**Status:** ready-for-agent

**Parent spec:** `.scratch/sms-mappings/spec.md`

- [ ] A mapping row stores match text plus optional category, subcategory, and payee ids (subcategory only with a category)
- [ ] Save of unique groups `(swiggy+upi)` and `(swiggy+neft)` succeeds; save of `(swiggy)` next to `(swiggy+upi)` is rejected using the engine from ticket 01
- [ ] Edit does not conflict with itself; edit that overlaps a *different* mapping is rejected
- [ ] Delete removes the row; list returns remaining mappings for that user
- [ ] Wipe local data clears mappings
- [ ] Full backup / restore round-trips mapping rows; Autofill observation keys are no longer required on new backups once this table exists (follow existing Autofill backup tests as the pattern)
- [ ] Schema bump + create-if-not-exists follows the discardable feature-table pattern; wipe list updated
- [ ] Domain engine still has no SQLite; store calls the engine for overlap
- [ ] Tests cover save / overlap reject / wipe / backup at the store API — not UI
