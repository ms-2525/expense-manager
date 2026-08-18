# 02 — Period field official icons + pinned custom-range Cancel / Apply

**What to build:** The Analysis period field uses the same official icon sizes as Home / DateField. On **Custom range**, Cancel and Apply stay pinned at the bottom of the sheet (same as Search filters) so they cannot scroll away under the keyboard.

**Blocked by:** 01 — Official action blue on Analysis filter chips (same scope-chrome module).

**Status:** done

**Parent:** `.scratch/analysis-ui-consistency/spec.md`  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` (mandatory).

### Agent delivery notes

- Period steppers: official header icon size (22). Calendar glyph: official calendar icon size (24). Down-caret: official chevron size (18).
- Custom-range overlay: move Cancel / Apply into `CenteredOverlay` `footer`. Date fields stay in the scroll body. Keep `Button` variants **warning** (Cancel) and **success** (Apply).
- Keep `motionVariant="sheet"` on the grain + custom overlays (Analysis already does this; do not drop it).
- Do **not** merge this period field with `HomePeriodControl`. Do **not** add Home’s books-bounds clamp on Analysis custom dates.
- Do **not** restyle the 52px field shell.

### Do not touch

- Home period control.
- Analysis period math (`buildAnalysisWindow`, offset, custom 360-day rule).
- Calendar month nav (ticket 04).

### Acceptance criteria

- [x] Period ‹ › and calendar glyph use official `iconSize` tokens (no leftover magic 22 / 16)
- [x] Custom-range Cancel / Apply render in the overlay footer, not inside the scroll
- [x] Apply still validates via `assertCustomRange` and shows the existing error text
- [x] Cancel still dismisses without applying
- [x] Keyboard: Start / End DateFields still work; footer stays tappable
- [x] `npm run typecheck` green if types changed

### After this ticket — logic audit

- [x] Grain pick still calls `onGrainChange` and closes the sheet
- [x] Custom apply still writes start/end ISO through the existing setter
- [x] Invalid range still blocked (max 360 days); error copy unchanged
- [x] Steppers still +1 past / −1 toward now; reset hint still jumps to current

### After this ticket — UI audit

- [x] Analysis hub period field: chevrons / calendar glyph match Home size
- [x] Open Period sheet → Custom: Start / End fields, then pinned Cancel · Apply
- [x] With keyboard open on Start or End, Apply is still visible
- [x] Nearby regression: grain list (Day / Week / Month / Quarter / Year / Custom) still selects and closes

### Done means

Owner can pick a custom range and always see Cancel / Apply. Period field no longer looks undersized next to Home.
