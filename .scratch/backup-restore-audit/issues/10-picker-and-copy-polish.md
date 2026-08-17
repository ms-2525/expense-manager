# 10 — Picker and copy polish

**What to build:** File pickers and small copy so people pick the right file. Full backup picker prefers `.embackup` / JSON. Excel picker prefers `.xlsx` and explains xlsx-only if the file cannot be read. Attachments Restore (standalone card) asks a confirm before overwriting matched files.

**Blocked by:** 04 — Create backup offer attachments; 05 — Restore offer attachments (same pickers / dialogs)

**Status:** implemented

**Priority:** P3

**Spec:** parent `spec.md` stories 40, 42–44

## Acceptance criteria

- [x] Full backup picker is not “every file on the phone” if the OS allows a tighter type; invalid files still get today’s parse error
- [x] Excel picker is xlsx-first; `.csv` / unreadable `.xls` show a clear “use the .xlsx template” error
- [x] Standalone Attachments Restore: confirm before writing matched bytes (WarningDialog)
- [x] Chained restore picker from ticket 05 can share that confirm if it overwrites
- [x] Spinners stay; no progress-bar project
- [x] `npm test` and `npm run typecheck` green

## After implementation — Logic audit (required)

- [x] Good `.embackup` / `.xlsx` / matching zip still work
- [x] Wrong type fails with a readable error, not a crash

**Notes:**
Backup picker dropped `*/*` (json + octet-stream). Excel picker is xlsx MIME only; unreadable csv/xls uses `EXCEL_XLSX_ONLY_MESSAGE`. Zip restore plans first; if matched files exist on disk, `useAttachmentsZipOverwriteConfirm` runs (standalone + chained). Parse errors still go through useNoticeDialog.

## After implementation — UI audit (required)

- [x] Confirms use WarningDialog
- [x] No second button style
- [x] Copy matches Backup & Restore soft-note tone

**Notes:**
Overwrite confirm is WarningDialog (“Overwrite matching photos?”). No new button system. Spinners unchanged.
