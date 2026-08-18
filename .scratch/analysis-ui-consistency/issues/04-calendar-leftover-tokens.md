# 04 — Calendar leftover tokens without layout change

**What to build:** Cash-flow calendar uses official type / icon / wash tokens for leftover magic sizes and the one-off grey wash. The grid, Type KPI matrix, landscape hosting, and month swipe stay exactly as they are.

**Blocked by:** None — can start immediately.

**Status:** done

**Parent:** `.scratch/analysis-ui-consistency/spec.md`  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` (mandatory).

### Agent delivery notes

- Day-amount leftover `fontSize: 10` → official extra-small type token (same 10px).
- Month-nav chevrons → official header icon size. Landscape-open glyph → official chevron size.
- Keep the 36×36 month-arrow wells. Do **not** turn them into `HeaderIconButton`.
- One-off grey wash (`154, 171, 204`) → existing transfer-soft wash (or stroke-strong if that wash is unused — prefer transfer-soft).
- Keep calendar-strong income / expense / investment washes (they are denser than global soft on purpose). Update `calendarChrome` tests only if a named wash constant changes.
- Do **not** change cell padding, week min-heights, 12px inset, portrait ungrouped digits, landscape grouping, or hosted vs modal sheet.

### Do not touch

- `AnalysisCalendarTypeKpiMatrix` structure (locked fold).
- Investments view pills (ticket 05).
- `useCalendarLandscapeLock` / landscape overlay back rules.

### Acceptance criteria

- [x] No leftover hardcoded `fontSize: 10` on calendar day lines
- [x] Month-nav / landscape icons use official `iconSize` keys
- [x] Grey wash is a shared token, not a one-off rgba
- [x] Type KPI matrix still 3×3; column tap still opens that type’s month sheet
- [x] Landscape still hosts the transaction list in the wide pane (no nested overlay)
- [x] `ui/analysis/__tests__/calendarChrome.test.ts` green (update only if a constant you own changed)

### After this ticket — logic audit

- [x] `sumCalendarMonth` / `sumCalendarTypeKpis` / `filterCalendarLinesForSummary` unchanged
- [x] Type vs Cash-flow view switch still swaps matrix vs chips
- [x] Day tap / chip tap still open the same sheet host (modal portrait, hosted landscape)
- [x] Month swipe thresholds unchanged

### After this ticket — UI audit

- [x] Portrait calendar: Monday–Sunday still fully visible (no edge clip)
- [x] Type view: 3×3 matrix amounts + `(count)` still readable
- [x] Cash-flow view: chips still one amount each
- [x] Empty month still uses shared EmptyState
- [x] Nearby regression: Account + Category chips above the calendar still work (period bar stays hidden)

### Done means

Calendar looks token-clean but still behaves like the locked calendar. No bleed, no nested modal.
