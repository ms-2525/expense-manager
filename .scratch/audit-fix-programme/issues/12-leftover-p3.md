# 12 — Leftover P3 honesty

**What to build:** The remaining small honesty items that did not share a primitive with earlier tickets: one year-month label helper, Transactions-tab day Net from the full day, Budget add-sub copy, Excel picker MIME, restore fail-closed, zip restore not looking like success after a partial write, template Detail showing archived pots, Excel tracker import from the feature barrel.

**Blocked by:** **05** only if M8-04 (catch-up badge) was deferred there. Otherwise none.

**Status:** done

**Plan:** Task 10  
**Findings:** M2-03, M3-02, M3-03, M4-03, M6-03, M8-04 (if deferred), M8-06, M8-07, M9-06, M9-07, M10-04, M10-05, M10-06, M7-06, M12-03 (if deferred from 10)

---

## Agent contract

**Gold:** `formatYearMonthLabel` already exists on account ledger chrome — move to `domain/dates` (date-fns stays in domain). Restore FK check fail-closed. Zip rematch gold stays `planZipRestore` / last-segment id.

**Do not:** add Settings chips for unused merchant/balance keyword columns (keep columns for old backups). Do not filter SMS inbox with unused catch-up window helpers. Do not roll back `.embackup` because zip restore failed. Do not merge `clampMonthDay` into `clampDayOfMonth`. Do not wire unused pause helper as a second Pause control.

---

## Work list (check off as you go)

- [x] **M2-03** — `formatYearMonthLabel` in `domain/dates`; Analysis calendar + sheet query + any remaining `MMMM yyyy` use it
- [x] **M4-03** — Transactions-tab day-header Net = full calendar day (account Recent D3), not the loaded page slice
- [x] **M6-03** — Add-sub with parent but no sub: “Pick a sub-category”, not “need a parent”; Zod required message like amount
- [x] **M8-06** — Template Detail/Edit: archived pot shows name + grey pill (`listAccountsIncludingArchived`), not a blank account
- [x] **M8-07** — Unused pause helper: delete only if unused; do not add a second Pause
- [x] **M9-06** — Delete unused catch-up window helpers; do not filter inbox with them
- [x] **M9-07** — Keep unused keyword columns; no Settings chips (leave-as-is)
- [x] **M10-04** — Excel picker accepts `application/octet-stream` **and** xlsx; still validate the workbook
- [x] **M10-05** — `PRAGMA foreign_key_check` throw → fail closed / ROLLBACK
- [x] **M10-06** — Zip restore: matched entries exist before writing bytes (or write temp); partial write ≠ success copy
- [x] **M7-06** — Excel `loadExportData` imports trackers from `@/features/billTracker` barrel
- [x] **M3-02 / M3-03** — Detail tags load-all / deprecated cashback helper: scoped reader or remove dead export
- [x] **M12-03** if not in 10 — one branded root ErrorBoundary
- [x] **M8-04** if deferred from 05 — already Fixed on ticket 05; not re-opened

Docs + tracker for IDs you actually close. Tests for every pure helper. Typecheck.

---

## Acceptance criteria

- [x] No third `MMMM yyyy` formatter in UI
- [x] Day Net on Global Transactions matches the day’s full totals, not the page slice
- [x] Budget add-sub empty sub: correct warning
- [x] Excel from Files (octet-stream) still validates
- [x] Restore FK-check crash cannot commit
- [x] Zip partial write does not look like a clean restore
- [x] Archived pot on a template is named
- [x] `npm test` + `npm run typecheck`

## Validation audit — Logic

- [x] Year-month helper lives in domain, not a UI-only copy left as a third formatter
- [x] Zip failure does not undo a successful `.embackup`

## Validation audit — UI

- [x] Add-sub warning copy matches other required-field messages
- [x] Archived template account uses existing grey pill
