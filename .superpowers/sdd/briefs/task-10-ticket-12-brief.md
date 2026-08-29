# Ticket 12 / Plan Task 10 — Leftover P3 honesty

**Repo:** Expense Manager (Expo SDK 57). Stay in-place on `main`. Tickets 01–11 uncommitted — do not revert them.

**Do not git commit.**

## Read first

1. `AUDIT_PROGRESS.md` — skip every **Fixed** ID.
2. `AGENTS.md` + `AI_LEDGER.md`
3. `.scratch/audit-fix-programme/issues/12-leftover-p3.md`
4. This brief

## Skip

- **M8-04** is already **Fixed** (ticket 05). Do not re-open.
- Tickets 01–11 (exclusive Save, inbox Add lock, last-paint, Analysis Hide archived, overlay footers, derived primary). Do not undo.

## Must-close if you actually fix them

M2-03, M3-02, M3-03, M4-03, M6-03, M8-06, M8-07, M9-06, M9-07, M10-04, M10-05, M10-06, M7-06, **M12-03** (deferred from ticket 10).

M9-07 is a **leave-as-is** close: keep unused keyword columns; do **not** add Settings chips. Mark Fixed with that note.

## Gold

| ID | Gold |
|----|------|
| M2-03 | `formatYearMonthLabel` today in `ui/accounts/accountLedgerChrome.ts` (try/catch `yyyy-MM` → `MMMM yyyy`). Move to `domain/dates`. date-fns stays in domain. UI re-exports or imports domain. Analysis calendar + `analysisTransactionSheetQuery` + `homePeriod.ts` `MMMM yyyy` must use it — **no third formatter**. |
| M4-03 | Account Recent D3: `useAccountLedgerData` `dayTotalsAll` = `totalsByIsoDate(allLines)` then page the list. Global tab `app/(tabs)/transactions.tsx` currently `totalsByIsoDate(lines)` on the **loaded page**. Need full-calendar-day Net for each day header. Global list is SQLite-paged — do **not** load all history. Add a storage reader for day totals independent of the page slice (dates on the current page). Reuse `globalListDayDeltaMinor`. Do **not** invent a second paint cache. Search/inbox/catch-up are **out of scope** unless you must touch a shared helper. |
| M6-03 | `budgetWriteNotice` `sub_without_parent` today: “Need a category budget first” / “Add a Groceries budget…”. When parent exists and sub is blank: **“Pick a sub-category”**. Split codes if needed so a true missing-parent still uses the old copy. Zod `categoryId` required message like amount (plain, not programmer-speak). |
| M8-06 | Catch-up already uses `listAccountsIncludingArchived` + grey archived presentation on global cards. Detail/Edit: `useTransactionFormMasters` uses `listAccounts` (live-only) so archived pot label is blank. Load including archived for template Detail/Edit; show name + existing grey pill. Do not let catch-up post to archived (already paused). |
| M8-07 | `setRecurringTemplateActive` exported, nothing calls it. **Delete** the unused helper + barrel export if tests agree. Do **not** add a second Pause control. |
| M9-06 | `isInCatchUpWindow` / `catchUpWindowStart` / `CATCH_UP_OVERLAP_MINUTES` in `domain/sms/syncWindow.ts`. Delete unused helpers (and their tests). Keep `FULL_RESCAN_*` / `selectFullRescanMessages`. Do **not** filter the inbox with them. |
| M9-07 | Keep `merchant_keywords_json` / `balance_keywords_json`. No Settings chips. |
| M10-04 | Gold zip types: `importExport/attachments/pickAndImport.ts` `ATTACHMENTS_ZIP_PICKER_TYPES` includes `application/octet-stream`. Excel: `EXCEL_DOCUMENT_PICKER_TYPES` in `excelImportWizardShared.tsx` + `app/settings/excel.tsx` / `excel-export.tsx`. Add octet-stream **and** keep official xlsx MIME. Still validate the workbook after pick. |
| M10-05 | `importExport/fullBackup/commitRestore.ts` `assertNoSqliteForeignKeyViolations`: `catch { return }` swallows PRAGMA crash. **Fail closed** — throw `RESTORE_ORPHAN_MESSAGE` (same as finding rows) so the write txn ROLLBACK. |
| M10-06 | `importAttachmentsZip` writes in a loop; missing file 7 leaves 1–6 on disk. Before writing, confirm every matched zip entry exists (or write temp then move). On failure, copy must not look like a clean restore (say how many landed if any). Do **not** roll back a successful `.embackup`. Zip rematch gold stays `planZipRestore` / last-segment id. |
| M7-06 | `importExport/excel/loadExportData.ts` currently deep-imports `features/billTracker/storage/store` and `storage/notes`. Import `listBillTrackers` / `listAllBillTrackerNotes` / `listAllBillTrackerNoteAttachments` from `@/features/billTracker` (already on barrel). Schema/db/accounts deep imports stay. Do not change Budget deep import unless it is a one-line same-class fix you can do without expanding scope — prefer trackers only as the ticket says. |
| M3-02 | `useTransactionDetail.ts` `listTags(db, userId)` then filters. Gold: `loadTagNameMap(db, userId, ids)` in `storage/local/masterLookups.ts` (ledger already uses it). Use scoped ids. If you truly cannot reach the helper from the hook without a layer violation, leave a one-line ledger “known N+1” and **do not mark Fixed**. |
| M3-03 | Delete deprecated `parseCashbackPercentToBp` in `buildTransactionInput.ts`. Tests call `parsePercentToBp` from domain/money. |
| M12-03 | Root `app/_layout.tsx` currently `export { ErrorBoundary } from 'expo-router'`. One custom root ErrorBoundary using theme tokens + Try again like `LoadErrorState`. Do **not** export a second crash shell from `(tabs)` / Settings. Do **not** wrap OverlayHost in a parallel crash UI. Keep Expo Router’s retry contract. |

## Hard do-nots (verbatim)

- Do not add Settings chips for unused merchant/balance keyword columns.
- Do not filter SMS inbox with unused catch-up window helpers.
- Do not roll back `.embackup` because zip restore failed.
- Do not merge `clampMonthDay` into `clampDayOfMonth`.
- Do not wire unused pause helper as a second Pause control.
- No second Save lock, no second paint cache, no restyle, no new hex, no new npm package.
- Domain stays pure. Storage does not import `ui/`. date-fns stays in domain for M2-03.

## Tests (TDD per pure helper)

Failing tests first for:

- M2-03 domain `formatYearMonthLabel` (`2026-08` → `August 2026`; bad input safe)
- M4-03 full-day Net vs page slice (storage or domain helper)
- M6-03 copy: parent present + blank sub → Pick a sub-category; true missing parent keeps old meaning
- M10-05 PRAGMA throw → throws restore orphan message (does not swallow)
- M10-06 missing zip member does not report success; prefer “no bytes written” or honest partial count
- M10-04 picker types include octet-stream + xlsx
- M7-06 loadExportData source imports the billTracker barrel
- M12-03 ErrorBoundary uses tokens / Try again (source or shallow render)

Then `npm run typecheck` and `npm test`.

## Docs

- User-visible → `docs/IMPLEMENTATION.md` (day Net, add-sub copy, Excel MIME, archived template account, crash screen if shipped).
- Architecture → `AI_LEDGER.md` only for shared helpers (domain year-month, restore fail-closed, zip preflight). Do **not** dump report §7.
- `AUDIT_PROGRESS.md` — only IDs you actually closed.
- Fill Validation audit on issue 12. Check off the work-list boxes.

## Report

Write full report to `.superpowers/sdd/briefs/task-10-ticket-12-report.md`

Return ONLY: Status, no commits, one-line test summary, which IDs closed vs left Open, concerns, report path.
