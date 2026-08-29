# Ticket 10 / Plan Task 8 — Overlay footers, Settings hops, sheet pads

**Status:** DONE_WITH_CONCERNS  
**Commits:** none (owner forbids)  
**Date:** 2026-08-28

## What shipped

Must-close IDs: **M12-01, M12-04, M12-07, M11-05, M11-06**.

| ID | Change |
|----|--------|
| M12-01 | Home custom-range **Cancel / Apply**, Tags **Done**, SMS Helper **Grant / Open settings** sit in `CenteredOverlay` `footer` (Search Filters / Analysis custom-range family). Reminder overlay FormFooter left as ticket 06 shipped it. |
| M12-04 | Settings hub tiles call `pushSettingsScreen(router, href)` — no raw `router.push('/settings/…')`. |
| M12-07 | SelectField, Tags, Search Filters `bodyStyle={selectSheetStyles.sheet}` (copied pad deleted). Excel hub + import wizard `paddingHorizontal: layout.screenHorizontalPadding`. Close/check glyphs use `iconSize.close` / `iconSize.chevron`; `selectedCheck` slot width follows chevron. |
| M11-05 | Categories kind tap no longer `setLoading(true)` (that unmounted chips + list). Fetch-by-kind + last rows stay until the filtered list lands. |
| M11-06 | Categories + Subcategories use shared `FilterChipStrip` + `MASTER_KIND_FILTER_CHIPS` (All=`blue`, Expense=`red`, Income=`green`). Copied `filterChip*` styles deleted. |

**Optional M12-03** (branded root ErrorBoundary): **not shipped**. Left Open for ticket 12 so this ticket stays a small overlay/pad/chip pass and does not invent a second crash shell.

## Gold copied

- Overlay CTAs: `TransactionFilterSheet` `footer` + Analysis `customFooter` (Cancel warning · Apply/Done/Grant success Buttons, sticky under scroll).
- Settings hop: `pushSettingsScreen` (same shape as `navigateToTab`).
- Sheet pad: `selectSheetStyles.sheet`.
- Kind chips: Recurring `FilterChipStrip` + `selectedKey`.

## Tests (TDD)

Failing tests first, then production:

- `ui/components/__tests__/overlayFooterChrome.test.tsx` — Home / Tags / SMS Helper CTAs in overlay footer, not body.
- `ui/components/__tests__/selectSheetPad.test.ts` — imported `selectSheetStyles.sheet`; Excel uses `layout.screenHorizontalPadding`.
- `ui/navigation/__tests__/settingsHops.test.ts` — hub uses helper, not raw Settings `router.push`.
- `ui/masters/__tests__/kindFilterChips.test.ts` — kind change is not a first-load; both screens use `FilterChipStrip`.

`overlaySheetReady` + reminder FormFooter gold tests still pass (ready-on-open + reminder Save not undone).

## Verification

- Targeted tests: pass
- `npm run typecheck`: pass
- `npm test`: **341 suites / 2148 tests pass**

## Docs

- `docs/IMPLEMENTATION.md` — footer placement, Categories chips, Settings hops.
- `AI_LEDGER.md` — overlay `footer` note, `selectSheetStyles.sheet` pad, `pushSettingsScreen`, kind chips. No report §7 dump.
- `AUDIT_PROGRESS.md` — this ticket’s IDs **Fixed**; **M12-03 still Open**.
- Issue file validation checkboxes filled.

## Self-review vs brief

- No second overlay shell. No nested Modal under keyboard scroll. No `router.push` of a tab href.
- Categories not folded into SimpleMaster.
- MasterEditorModal 16-all-around unchanged (`padding: space[16]`).
- Filter `sheetLayoutReadyOnOpen` unchanged (lives on `CenteredOverlay`).
- No restyle / new hex / new npm package.
- Tickets 01–09 not reverted. Exclusive Save, inbox Add lock, last-paint, Analysis Hide archived untouched.
- Reminder Grant / FormFooter not undone.

## Concerns

1. **M12-03 deferred** (ticket 12) — Expo default ErrorBoundary still at root.
2. Glyph sizes moved onto tokens (`close` 18 vs old thumbnail X 14; checks `iconSize.chevron` 18 vs old 20 / form check 16). Same jobs, slightly different px — requested, not a restyle pass.
3. Categories kind change still **re-fetches** that kind (in-memory filter would break drag `applyRows` of a subset). Blank-page bug was `setLoading(true)`; that is gone.
4. No device UI pass (Expo app, no browser). Footer placement asserted in tests against the Filters/Analysis family.
