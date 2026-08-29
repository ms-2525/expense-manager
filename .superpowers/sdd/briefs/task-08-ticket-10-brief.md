# Ticket 10 / Plan Task 8 — Overlay footers, Settings hops, sheet pads

**Repo:** Expense Manager (Expo SDK 57, Expo Router, RN). Workspace root is this repo. Stay in-place on `main`. Lots of uncommitted work from tickets 01–09 — do not revert those files except where this ticket must edit them.

**Do not git commit.** Owner forbids commits unless asked.

## Read first

1. `AUDIT_PROGRESS.md` — skip every **Fixed** ID. Tickets 01–09 are done.
2. `AGENTS.md` + `AI_LEDGER.md`
3. `.scratch/audit-fix-programme/README.md`
4. `.scratch/audit-fix-programme/issues/10-overlay-footers-sheet-pads.md`
5. This brief (plan Task 8 + current code pointers)

## Finding IDs (this ticket only)

- **Must close:** M12-01, M12-04, M12-07, M11-05, M11-06
- **Optional:** M12-03 branded root ErrorBoundary — only if it stays **small** (one small file, tokens + Try again like `LoadErrorState`). If it sprawls, needs wrapping OverlayHost, or a second crash shell, **leave it for ticket 12**. Do not invent a parallel crash UI.

## What to build (plain language)

Cancel / Apply / Done / Grant sit in the popup **footer** (like Search Filters), not in the scrolling body. Settings hub hops use `pushSettingsScreen`. Select / Tags / Filters import the shared sheet pad (no copied 12px). Excel hub + import wizard use `layout.screenHorizontalPadding`, not a literal `12`. Close/check glyphs use `iconSize.*`. Categories All/Expense/Income must not blank the page. Kind chips use `FilterChipStrip` (no third local chip block). If reminder Grant was already moved in ticket 06, **do not undo it**.

## Gold (open these; copy behaviour AND chrome)

| Need | Gold |
|------|------|
| Overlay CTAs | Search Filters `ui/components/TransactionFilterSheet.tsx` `footer={...}` and Analysis custom range `ui/analysis/AnalysisChrome.tsx` (~line 647) `footer` with Cancel/Apply Buttons |
| Settings hop | `ui/navigation/settingsNavigation.ts` `pushSettingsScreen` (same shape as `navigateToTab`) |
| Sheet pad | `ui/components/selectSheetStyles.tsx` `selectSheetStyles.sheet` (16 / 16 / `layout.screenHorizontalPadding`) |
| Kind chips | Recurring `app/settings/recurring.tsx` `FilterChipStrip` + `selectedKey`. Tones: All=`blue`, Expense=`red`, Income=`green` |
| Kind change without blank | Subcategories already `setKindFilter` only (in memory). Categories must **not** `setLoading(true)` on chip tap |

## Current bugs / copies (start here)

1. **M12-01 Home custom range** — `ui/components/HomePeriodControl.tsx` ~277–318: Cancel/Apply inside `styles.customActions` in children. Move to `CenteredOverlay` `footer` matching Analysis `customFooter`.
2. **M12-01 Tags Done** — `ui/components/MultiSelectPillRow.tsx` ~337–343: Done `AppPressable` under the list. Put Done in `footer` (Button like Filters, or the same Done control in the footer slot — match Filters/Analysis sticky footer family).
3. **M12-01 SMS permission** — `ui/sms/useSmsHelperPermissionsChrome.tsx`: Grant / Open settings in `styles.actions` in the body. Move to `footer`. This is the Helper **permissions dialog**, not the reminder overlay.
4. **Do not undo** card-reminder Grant already in `footer` (`ui/cards/useCardPaymentReminderChrome.tsx`).
5. **M12-04** — `app/(tabs)/settings.tsx` uses raw `router.push('/settings/…')`. Route those hops through `pushSettingsScreen(router, href)`. Do **not** `router.push` a tab href.
6. **M12-07 pad copies** — `SelectField.tsx` `bodyStyle={styles.sheet}` (~377) and local `styles.sheet` (~592) duplicate `selectSheetStyles.sheet`. `MultiSelectPillRow.tsx` same (`bodyStyle={styles.sheet}` ~289). `TransactionFilterSheet.tsx` `styles.body` (~676) copies the same pad (comment says “match”). Import `selectSheetStyles.sheet` and delete the copies. Keep Filter **title/Clear all** as they are — only the pad copy.
7. **M12-07 Excel 12** — `app/settings/excel.tsx` `paddingHorizontal: 12` (~168) and `ui/excel/excelImportWizardShared.tsx` `paddingHorizontal: 12` (~525). Use `layout.screenHorizontalPadding`.
8. **M12-07 close/check glyphs** — replace magic close/check sizes:
   - Attachment thumbnail close `ui/attachments/AttachmentStrip.tsx` `size={14}` → `iconSize.close`
   - Period/select checks: `HomePeriodControl` `size={20}`, `SelectField` `size={20}`, `AnalysisChrome` `size={20}` → `iconSize.header` or `iconSize.chevron` (tokens exist; do not leave 20). `transactionFormChrome.tsx` checkmark `size={16}` → token. `selectSheetStyles.selectedCheck` width 20 may stay as layout slot if it matches the glyph token you pick, or align to that token.
   - Do **not** retouch unrelated glyphs (CreditCardBadge card-outline 20, AnalysisMatrix non-check 14, tab bar 20).
9. **M11-05** — `app/settings/categories.tsx` kind chip `onPress` calls `setLoading(true)` (~452) then loading unmounts chips+list. Stop that. Keep last rows until filtered fetch lands, **or** filter in memory like Subcategories. Keep All-partition vs single-kind reorder as it is.
10. **M11-06** — Categories + Subcategories: replace local `filterChip*` StyleSheet + row with one `FilterChipStrip`. Delete the copied `filterChip*` styles. Do **not** fold Categories into SimpleMaster.

## Do not

- Nest `Modal` under keyboard scroll
- `router.push` a tab href
- Fold Categories into SimpleMaster
- Invent a second overlay shell
- Add a second FormFooter / Save lock
- Invent a second paint cache
- Re-do tickets 01–09 (exclusive Save, inbox Add navigate lock, last-paint, Analysis Hide archived)
- Restyle screens / new hex / new npm package
- Dump report §7 into the ledger
- Change MasterEditorModal 16-all-around pad (masters family; this ticket did not ask)

## Tests (TDD where behaviour is testable)

Follow TDD: failing test first for new behaviour, then code.

Minimum:

- Categories kind change does **not** go through a full-screen loading path that unmounts the list (extract a tiny helper if that makes the test honest — e.g. “kind change is not a first-load”). Prefer in-memory filter like Subcategories if that is simpler and keeps All-partition reorder.
- Overlay footers: assert Home custom range / Tags / SMS permission pass `footer` (or that Cancel/Apply/Done/Grant are not only in children). Mirror existing overlay tests if any (`ui/cards/__tests__/cardPaymentReminderChrome.test.tsx` is a chrome sibling).
- Pad: Select/Tags/Filters `bodyStyle` is `selectSheetStyles.sheet` (import equality), not a local clone.
- Kind chips: Categories/Subcategories render `FilterChipStrip` (or a shared strip module both import).

Then: targeted tests this ticket owns, then `npm run typecheck`, then `npm test` because you touched product code.

## Docs

- User-visible → `docs/IMPLEMENTATION.md` in this change set (footer placement, Categories chips, Settings hops if described).
- Architecture/shared overlay/footer → `AI_LEDGER.md` overlay/footer note. Do **not** dump report §7. Do **not** write behaviour that has not shipped.
- Mark this ticket’s IDs **Fixed** in `AUDIT_PROGRESS.md` (only M12-01, M12-04, M12-07, M11-05, M11-06, and M12-03 **only if you actually shipped it**).
- Fill **Validation audit — Logic** and **Validation audit — UI** checkboxes on `.scratch/audit-fix-programme/issues/10-overlay-footers-sheet-pads.md`.

## Report

Write the full report to `.superpowers/sdd/briefs/task-08-ticket-10-report.md`.

Return ONLY: Status, no commits, one-line test summary, concerns, report path.
