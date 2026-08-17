# 06 — Excel amounts accept currency symbols

**What to build:** Transaction import must accept amount cells that people type with a currency symbol or spaces (for example `₹1,234.50` or `$10`) when the number is valid. Official exports (plain `10.50`) and numeric Excel cells stay as they are. One bad amount still fails the whole file.

**Blocked by:** None — can start immediately

**Status:** implemented

**Priority:** P2

**Spec:** parent `spec.md` story 29

## Acceptance criteria

- [x] Text amounts strip currency symbols and spaces after commas are already stripped; then the existing minor-unit parser
- [x] `₹1,234.50` → 123450 minor units; `$10` → 1000; `(100.00)` or invalid text still errors
- [x] Numeric cells unchanged
- [x] Official template / export re-import still works
- [x] Tests on the amount-cell helper (not a full ExcelJS file)
- [x] Import wizard rules line can mention symbols are OK
- [x] `npm test` and `npm run typecheck` green

## After implementation — Logic audit (required)

- [x] Symbol + Indian grouping imports
- [x] Two-decimal rule still enforced
- [x] Empty amount still means 0 on that column
- [x] All-or-nothing unchanged

**Notes:**
`normalizeExcelAmountText` strips commas, `\p{Sc}` symbols, and spaces then `displayToMinor`. Numeric cells still `Math.round(v * 100)`. Empty/`   ` → 0. `(100.00)` and `10.505` still throw. Existing validateImport suite still green (all-or-nothing unchanged).

## After implementation — UI audit (required)

- [x] Error examples still name the column
- [x] No new amount widget

**Notes:**
Errors still prefix the column (`Expense Amount: …`). Pick-step rules mention ₹ / $ are OK. No new widget.
