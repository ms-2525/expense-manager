# 10 — Overlay footers, Settings hops, sheet pads

**What to build:** Cancel / Apply / Done / Grant sit in the popup **footer** (like Search Filters), not inside the scrolling body. Settings hub hops use the same helper as other Settings pushes. Select / Tags / Filters import the shared sheet pad (no copied 12px). Categories All/Expense/Income does not blank the whole page. Kind chips use `FilterChipStrip` (no third local chip block).

**Blocked by:** None. If reminder **Grant** was already moved in ticket **06**, do not undo it.

**Status:** done (M12-03 deferred to ticket 12)

**Plan:** Task 8  
**Findings:** M12-01, M12-04, M12-07, M11-05, M11-06. M12-03 (branded crash screen) only if it stays small; else ticket **12**.

---

## Agent contract

**Gold:** Search Filters + Analysis custom range: `CenteredOverlay` `footer`. `pushSettingsScreen`. `selectSheetStyles.sheet` + sheet title. Editor sheets: `FormFooter` `safeArea={false}`. Filter sheet: ready in the **same render** as `visible` (`sheetLayoutReadyOnOpen`).

**Do not:** nest `Modal` under keyboard scroll. Do not `router.push` a tab href. Do not `setLoading(true)` on Categories kind chips (unmounts chips + list). Do not fold Categories into SimpleMaster. Do not invent a second overlay shell.

---

## Files (this ticket only)

- Home custom range overlay, Tags Done, SMS permission CTAs → `footer`
- Settings hub: `pushSettingsScreen` (same shape as `navigateToTab`)
- SelectField / MultiSelect / Filter sheet: import `selectSheetStyles.sheet` (delete pad copies)
- Excel hub + import wizard: `layout.screenHorizontalPadding` not literal `12`
- Close/check glyphs: `iconSize.*`
- Categories + Subcategories: one `FilterChipStrip`; keep last rows until filtered fetch lands (or filter in memory like Subcategories)
- Optional M12-03: single root `ErrorBoundary` branded with tokens + Try again; do not wrap OverlayHost in a parallel crash UI
- IMPLEMENTATION if user-visible. Ledger overlay/footer. Tracker IDs

---

## Acceptance criteria

- [x] Home custom range / Tags / SMS permission: primary actions in overlay footer
- [x] Settings tiles still open the same screens; hops go through `pushSettingsScreen`
- [x] Select/Tags/Filters pad matches Select gold (imported styles)
- [x] Categories All/Expense/Income does not flash a blank page
- [x] Kind chips are `FilterChipStrip` (or one shared strip), not a third copy
- [x] Docs + typecheck + targeted tests

## Validation audit — Logic

- [x] No second overlay component
- [x] Filter ready-on-open rule not regressed

## Validation audit — UI

- [x] Open gold sibling (Search Filters) and match footer placement
- [x] MasterEditorModal 16-all-around stays masters family unless this ticket was asked to change it (it was not)
