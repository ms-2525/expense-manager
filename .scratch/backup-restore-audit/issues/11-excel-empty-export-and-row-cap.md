# 11 — Excel empty export and hub row cap

**What to build:** The Excel hub must show the real master-sheet cap (**150**, not 100). Export must work when there are **no transactions** if **Include masters** is on, so an empty books can still share account/master lists.

**Blocked by:** None — can start immediately

**Status:** implemented

**Priority:** P3

**Spec:** parent `spec.md` stories 38–39

## Acceptance criteria

- [x] Hub card meta uses the same cap constant as validate (150)
- [x] Export with 0 transactions + Include masters on → workbook + share
- [x] Export with 0 transactions + Include masters off → empty state (nothing useful to share)
- [x] File name and Include masters toggle unchanged
- [x] `docs/IMPLEMENTATION.md` if export-empty behaviour is user-visible
- [x] `npm test` and `npm run typecheck` green

## After implementation — Logic audit (required)

- [x] Empty + masters on produces Accounts + six master sheets + empty Transactions headers
- [x] Empty + masters off does not write a useless file

**Notes:**
`excelExportPaint` is ready when `transactionCount === 0` and Include masters is on (export button enabled). Off still empty. Hub meta uses `MAX_MASTER_SHEET_ROWS` (150). Existing `buildExportWorkbook` already writes Accounts + six masters + Transactions headers when includeMasters is on.

## After implementation — UI audit (required)

- [x] Hub says 150
- [x] Empty export state copy explains turning Include masters on
- [x] No layout restyle

**Notes:**
Import masters card: “max 150 rows per sheet”. Empty export body: “Turn on Include masters…”. No layout restyle.
