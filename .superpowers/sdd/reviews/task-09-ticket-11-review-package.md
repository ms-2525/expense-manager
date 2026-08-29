# Review package: ticket 11 working-tree slice (no commits)

## Files changed
 AI_LEDGER.md                              | 153 ++++++++++++++++++++++--------
 docs/UI.md                                |  10 +-
 ui/analysis/AnalysisCalendarLandscape.tsx |   6 +-
 ui/analysis/AnalysisMatrix.tsx            |  23 +++--
 ui/components/Toggle.tsx                  |  12 +--
 ui/motion/index.ts                        |   4 +-
 ui/motion/tokens.ts                       |  14 ++-
 ui/theme/__tests__/tokens.test.ts         |  40 +++++++-
 ui/theme/tokens.ts                        | 132 +++++++++++++++-----------
 9 files changed, 270 insertions(+), 124 deletions(-)

## Untracked new files

.scratch/audit-fix-programme/issues/11-derive-primary-named-spring.md
ui/analysis/__tests__/calendarLandscapeMount.test.ts
ui/analysis/__tests__/matrixHeatPaint.test.ts
ui/motion/__tests__/toggleSpring.test.ts

## Diff

diff --git a/AI_LEDGER.md b/AI_LEDGER.md
index 94099ff..5929338 100644
--- a/AI_LEDGER.md
+++ b/AI_LEDGER.md
@@ -84,21 +84,21 @@ features/**       Optional / discardable experiments only
 
 ### Global state (React Context ΓÇö not Zustand)
 
 Root wrap (`app/_layout.tsx`): GestureHandler ΓåÆ SafeArea ΓåÆ **`OverlayHostProvider`** ΓåÆ DataMode ΓåÆ PinLock ΓåÆ Sms ΓåÆ CardPaymentReminder ΓåÆ Stack. `SmsPermissionAskDialog` is a sibling **after** Stack (still inside the reminder provider). There is no `OverlayHost` component export.
 
 | Hook / provider | File | API surface |
 |---|---|---|
 | `useDataMode` | `storage/mode/DataModeContext.tsx` | `{ mode, userId, isLoading, saveMode }` |
 | `OverlayHostProvider` | `ui/overlay/OverlayHost.tsx` | Portal map via `setPortal(id, node)`; use `OverlayPortal` |
 | `usePinLock` / `usePinLockOptional` | `ui/pin/PinLockProvider.tsx` | `{ pinEnabled, refreshPinStatus, markSessionUnlocked }` |
-| `useSms` / `useSmsOptional` | `ui/sms/SmsProvider.tsx` | Candidates, sync, `inboxReady`, permissions, `navigateToAdd`, `pendingCount`, format prefs (see provider) |
+| `useSms` / `useSmsOptional` | `ui/sms/SmsProvider.tsx` | Candidates, sync, `inboxReady`, permissions, `navigateToAdd` (inbox Add navigate lock ΓÇö not a second FormFooter), `pendingCount`, format prefs (see provider) |
 | `CardPaymentReminderProvider` | `ui/cards/CardPaymentReminderProvider.tsx` | Two Android tray jobs: pending (ledger **+ bill trackers**) + statement-generated (calendar 6mo / +5s). Tracker writes use `notifyBillTrackerBooksChanged`, not paint invalidation. |
 
 ### Important state rules
 
 - **Authoritative money data** lives in SQLite; screens read via `storage/local`. Never recompute balances in a screen.
 - **Paint caches** (home / ledger / cards / global recent) + `paintEpoch` ΓÇö storage calls `invalidatePaints*`. Do not invent a second cache.
 - **Ephemeral UI** stays in local component state ΓÇö not URL, not a new global store.
 
 ### URL state (Expo Router params)
 
@@ -123,163 +123,166 @@ Do **not** put dialog visibility or draft field text in the URL.
 ### Routes & features (primary map)
 
 **Tabs:** Home ┬╖ Transactions ┬╖ Analysis ┬╖ Budget ┬╖ Cards ┬╖ Settings
 
 | Area | Key routes |
 |---|---|
 | Accounts / ledger | `/accounts/new`, `/accounts/[id]/edit`, `/ledger`, `/month/[yearMonth]`, `/recent`, notes under `/accounts/[id]/notes/*` |
 | Transactions | `/transactions/new`, `/search`, `/[id]`, `/[id]/edit` |
 | Analysis | `/analysis/report/[reportId]`, `/all-categories`, `/account/[accountId]` |
 | Cards | `/cards/[accountId]`, `ΓÇª/statement/[closeIso]`. Hub tiles: last-statement **Overdue ΓåÆ Due soon ΓåÆ Paid**, then earliest due date (`sortCardsByPaymentUrgency` in `ui/cards/cardsHubFilter.ts`); accounts and trackers mix. Bill trackers: `/cards/trackers/[trackerId]`, `ΓÇª/cycle/[closeIso]`, `ΓÇª/notes/*` |
-| Feature | `features/billTracker` ΓÇö statement/due calendar, **not** an account. Settings ΓåÆ Accounts dashed **Bill trackers**. Cards hub title-line cycle All / Accounts / Trackers (`BillTrackerSourceCycle` + `AppHeader` `titleRight`; selected `FilterChip` well + default chip type, smaller than the Cards title; **Trackers** Intelligence purple; totals, not payment-filtered). Tracker hub tiles: purple **BILL** corner fold (`billTrackerHubCardPaint.cornerRibbon`). Due-soon warning is `showHubDueSoonWarning` in `ui/cards/hubDueSoon.ts` (last still due, pending ΓëÑ Γé╣1) ΓÇö do not pass a looser `dueSoon` override. Hub paint gate `cardsHubPaintGate`: ledger tiles show while trackers load; tracker fail keeps cards + `LoadErrorState` Try again. Select card picker: whole tracker row is Intelligence purple (`rowAccent`) + trailing **Bill** chip (`billTrackerHubPickerOption`). Tracker detail: same `CardsCycleCard` as ledger cards (`buildTrackerDetailCycles`; `hideLedgerExtras`; **Paid** is **ΓÇö** when no payment rows, same on hub `lastPaidMinor`). Hub last box: omit Due ┬╖ Paid ┬╖ Pending when the statement amount is blank (`hideLastMoney`). Cycle log UI: `features/billTracker/ui/BillTrackerCycleLog` (thin route; period-range title). Statement auto-saves from the calculator (in-field X clears); payments are inner subcards (date = amount size); Fully paid heading is **Fully paid** plus a purple ** - date** only while the toggle is on (`paid_ticked_on_iso`). Green via chips (`billTrackerPaidVia` / `fullyPaidViaCompactLabel`): cycle log **Toggle** / **Payment** pills (both when both); tracker cycle cards under the period (**Toggle** / **Payment** / **Tog+Pay**); hub tracker last-due chip the same compact labels when paid. Paid (maths or tick) uses `moneyFlow.income.screenTint`. Writes go through `useBillTrackerCycle`. Fully paid = maths **or** tick; maths win if the tick is off; blank statement never auto-pays. Names unique vs every account. README lists host hooks. |
+| Feature | `features/billTracker` ΓÇö statement/due calendar, **not** an account. Settings ΓåÆ Accounts dashed **Bill trackers**. Cards hub title-line cycle All / Accounts / Trackers (`BillTrackerSourceCycle` + `AppHeader` `titleRight`; selected `FilterChip` well + default chip type, smaller than the Cards title; **Trackers** Intelligence purple; totals, not payment-filtered). Tracker hub tiles: purple **BILL** corner fold (`billTrackerHubCardPaint.cornerRibbon`). Due-soon warning is `showHubDueSoonWarning` in `ui/cards/hubDueSoon.ts` (last still due, pending ΓëÑ Γé╣1) ΓÇö do not pass a looser `dueSoon` override. Hub paint gate `cardsHubPaintGate`: ledger tiles show while trackers load; tracker fail keeps cards + `LoadErrorState` Try again; a later credit-card refresh fail keeps last tiles + the same inline Try again (`showCardsErrorInline`). Trackers-only keeps last tracker tiles on tracker fail. Full-screen cards/tracker error only when there is nothing to show. Select card picker: whole tracker row is Intelligence purple (`rowAccent`) + trailing **Bill** chip (`billTrackerHubPickerOption`). Tracker detail: same `CardsCycleCard` as ledger cards (`buildTrackerDetailCycles`; `hideLedgerExtras`; **Paid** is **ΓÇö** when no payment rows, same on hub `lastPaidMinor`). Hub last box: omit Due ┬╖ Paid ┬╖ Pending when the statement amount is blank (`hideLastMoney`). Cycle log UI: `features/billTracker/ui/BillTrackerCycleLog` (thin route; period-range title). Statement auto-saves from the calculator (in-field X clears); payments are inner subcards (date = amount size); Fully paid heading is **Fully paid** plus a purple ** - date** only while the toggle is on (`paid_ticked_on_iso`). Green via chips (`billTrackerPaidVia` / `fullyPaidViaCompactLabel`): cycle log **Toggle** / **Payment** pills (both when both); tracker cycle cards under the period (**Toggle** / **Payment** / **Tog+Pay**); hub tracker last-due chip the same compact labels when paid. Paid (maths or tick) uses `moneyFlow.income.screenTint`. Writes go through `useBillTrackerCycle`. Fully paid = maths **or** tick; maths win if the tick is off; blank statement never auto-pays. Names unique vs every account. README lists host hooks. |
 | Settings | Tab chrome `/(tabs)/settings`. Data hub `/settings/backup-restore` ΓåÆ Excel / Full backup / **Attachments hub** (`/settings/attachments` ΓåÆ backup, restore, all). Display prefs, masters, master-scope, recurring, SMS Helper, **SMS Autofill** (`/settings/sms-autofill`), App PIN. Bill tracker master: `/settings/bill-trackers`, `-new`, `-edit?id=` (doorway on Accounts, not a root tile). |
 | Overlays | `/recurring-catch-up`, `/sms-inbox`. First-launch `/onboarding` redirects to tabs while `SHOW_DATA_MODE_ONBOARDING` is false |
 | Feature | `features/smsAutofill` (SMS Helper); discardable ΓÇö see feature README |
 | Feature | `features/budget` (Wayfinder) ΓÇö tab **Budget** (`app/(tabs)/budget.tsx`). Discardable. README lists host hooks. Parked `wouldExceedBudgets` unwired. Page chrome: `FilterChipStrip` (saved-row count via `buildBudgetFlowChips` / `countBudgetsByFlow` ΓÇö same badge as Recurring; one **Categories** chip via `buildBudgetPageFilterChips` opens `BudgetCategoryFilterSheet` ΓÇö wrapping `FilterChip` boxes, multi-select, worst grain tone; empty = all; session-only; both views; time view hides grain wells that have none of the picked categories). Header **grid-outline** (left of **+**) flips to category boards (`BudgetCategorySection` / `budgetCategoryBoards` ΓÇö prototype C; grain chips are `FilterChipStrip` (YearΓåÆDay, Cards fill/outline, green/amber/red via `budgetGrainChipTone` from the parent bar); selected card uses grain label; category Γï« acts on that parent). **calendar-outline** switches to time boxes. Session-only; default category. Period field is shared `BudgetPeriodStepper`. Linked scroll also selects that grain chip. Time view: one **Home type-group panel per grain** (`BudgetGrainSection` ΓÇö `AccountTypeGroupSection` stroke + radii; `surfaceAlt` header band; recessed `backgroundElevated` well via `budgetGrainPaint` so `groupCardBoxStyles` cards lift; active parents use the `custom` blue rim; not Home period / calendar month nav). Empty grains default collapsed (`defaultCollapsedBudgetGrains`). Collapsed grain = the header band only (caret + title + tone pills + muted period label); the **whole band** is the expand hit (`width: '100%'` on the header pressable ΓÇö padding is on the pressable, not around it). Period stepper only when open (`budgetGrainShowsStepper`): Home/Analysis field chrome (`space[52]`, `fieldBorder`); date line via `budgetPeriodRangeCopy` (Settings format; **Day** `formatIsoForDisplay` with ` ┬╖ Wed`, other grains `formatIsoRangeForDisplay`). ΓÇ╣ ΓÇ║ hide when the neighboring box is outside that grainΓÇÖs saved-card dates (`budgetGrainCanStep` ΓÇö same hide-not-grey as Home; spacer keeps the label still). Progress is green / amber / red (`barColor` / `budgetCountPaint` ΓÇö on-track is `moneyPositive`, not action `primary`). Spend integer %: **&lt;75** green, **75ΓÇô90** amber, **after 90** red (`moneyNegative`), over-cap darker red (`accentRed` / `exceeded`). Income still 90% close / cleared. Parent cards: darker `groupCardBoxStyles` (same shell as Settings ΓåÆ Subcategories) with the same header hairline. Inner slices: denser `GradientSurface` `custom` (dates only when they differ from the parent ΓÇö `budgetFillShowsDates`). Parent fill is the typed amount (all category postings). When the parent has sub slices, a last inner card **All other sub-categories (N)** uses leftover matching (`leftoverCardId`; not a stored row; tap for leftover postings, no Edit). Leftover shell is `GradientSurface` `system` (`budgetInnerSurfaceVariant` ΓÇö same slate as Settings ΓåÆ Categories **Others**). No leftover card when there are no sub budgets. Sub dates must stay inside the parent (`budgetRangeContainedIn` / `budgetEditorDateLimits`); blank slice end inherits a closed parent end. Title row = emoji/name/% + top-right Γï« (`BudgetParentMenuSheet`: **Add sub-category** / **Linked (N)**). Linked sheet: `groupCardBoxStyles` per parent + centered `BudgetPill` (`label` only, `formatBudgetGrainLabel`). Do not copy the well. Tap a Linked row scrolls to that card (`budgetLinkedScrollY` / `ensureGrainOpen` / `groupCardBoxStyles.highlighted` ΓÇö same flash as Subcategories, not the transaction sheet); dates as Subtext under the parent name; spent / remaining / bar sit on the shell (no nested metric well). Cards: `LeadingEmoji` + `budgetCardIcon`. Tap parent/sub/leftover card ΓåÆ `AnalysisTransactionSheet` (same leftover matching as fill; footer **Edit budget** on stored cards only). Tap **%** ΓåÆ `BudgetPaceSheet` matrix (Budget ┬╖ Spent ┬╖ Safe ├ù smaller grains; `budgetPaceRows`). Add/Edit leave: shared `useUnsavedLeaveGuard`; dirty via `isBudgetEditorDirty` + `snapshotsEqual` (empty subcategory is `''`, never string-concat `null`). Do not fork a second card kit. |
 
 ---
 
 ## 4. SHARED COMPONENTS
 
 > **AI RULE:** Before creating a new component, check this section and inspect the referenced file.
 
 | Component | File | Use when |
 |---|---|---|
 | `Screen` | `ui/components/Screen.tsx` | Any screen shell (`scroll`, `edges`, `contentStyle`) |
 | `Button` | `ui/components/Button.tsx` | Any CTA ΓÇö no second button system (`BUTTON_HEIGHT = 48`) |
 | `AppPressable` | `ui/components/AppPressable.tsx` | Gesture-handler pressable for form/dialog CTAs. `FORM_ACTION_PRESS_PROPS` lives here. Do not use RN core Pressable on FormFooter / dialogs. |
 | `EmptyState` | `ui/components/EmptyState.tsx` | List / overlay empty (icon + title + body + optional CTA) ΓÇö Home, Recurring, catch-up, SMS inbox (Scan inbox / Open settings via `smsInboxEmptyPaint`), Analysis, ledgers, **All attachments**, **Settings master lists** (`ManageListEmpty`). Bleed lists (`LedgerDaySectionList` `bleedHorizontal`) wrap empty in `LedgerDaySectionListEmpty` so the card keeps Screen 12px L/R. Do not fork a second empty card. |
 | `DashedFieldButton` | `ui/components/DashedFieldButton.tsx` | Full-width dashed outline field. **View all categories**, Archive **Show/Hide**, **Load next N**, months-hub **Recent Transactions**. Do not fork another dashed field. |
 | `CollapsedArchiveSection` | `ui/components/CollapsedArchiveSection.tsx` | Archive **Show archive ┬╖ N** / **Hide archive ┬╖ N** ΓÇö wraps `DashedFieldButton`. Home + Settings ΓåÆ Accounts + Cards. Do not fork another archive header. |
-| `LedgerLoadNextButton` | `ui/components/LedgerLoadNextButton.tsx` | Recent / Analysis sheet **Load next N** footer ΓÇö wraps `DashedFieldButton`. Global tab + ledger Recent (`RECENT_TXN_PAGE_SIZE`) + Analysis sheet (`ANALYSIS_SHEET_PAGE_SIZE`, `bleedHorizontal={false}`). Search has **no** Load next (full history). |
+| `Toggle` | `ui/components/Toggle.tsx` | Boolean switch. Search + Analysis **Hide archived accounts** share `HideArchivedAccountsToggle` (same copy). Do not invent a third archive switch. |
+| `LedgerLoadNextButton` | `ui/components/LedgerLoadNextButton.tsx` | Recent / Analysis sheet **and Cashback list** **Load next N** footer ΓÇö wraps `DashedFieldButton`. Global tab + ledger Recent (`RECENT_TXN_PAGE_SIZE`) + Analysis sheet + Cashback (`ANALYSIS_SHEET_PAGE_SIZE`, `bleedHorizontal={false}`). Search has **no** Load next (full history). |
 | `MoneyPolarityPill` | `ui/components/MoneyPolarityPill.tsx` | Green / red / zero amount pill. Day-header **Net** + account header **Bal** + card-statement **Paid** / **Cycle charges** group totals. Tone via `moneyPolarityPillTone` in the same file. Do not fork another polarity pill. |
 | `AccountBalanceStack` | `ui/accounts/accountLedgerChrome.tsx` | Account header: name + **Bal on {date}** (`accentPurple`) + **signed** `+/ΓêÆ` amount in `MoneyPolarityPill`. Caption split: `accountBalanceCaption.ts`. Months hub, month list, Recent, card statement. Same stock sign as Home / Settings (`stockBalanceAmountDisplay`). Do not restyle this line back to plain muted text. |
 | `GlobalTransactionLedgerCard` | `ui/components/GlobalTransactionLedgerCard.tsx` | Multi-account txn row (tab, search, Analysis lists, catch-up, linked partners). Archived pots: `accountArchived` / `accountToArchived` from `globalListAccountPresentation`. Do not map those flags by hand. |
-| `LoadErrorState` | `ui/components/LoadErrorState.tsx` | Load-failure card (`EmptyState` + **Try again**). Use on any screen that can reload (tabs, ledger, search, notes doorway **and read**, attachments, catch-up, recurring detail/edit, profile Settings gate, **Settings ΓåÆ Accounts**, **Excel export**, **Create backup**, **New account**, **New/edit txn**, **New recurring**, **Edit account**, master scope gate / account picker). Not-found uses `EmptyState` + Back (no Try again). Do not fork muted ΓÇ£Try againΓÇ¥ text or a ΓÇ£RetryΓÇ¥ button. |
+| `LoadErrorState` | `ui/components/LoadErrorState.tsx` | Load-failure card (`EmptyState` + **Try again**). Use on any screen that can reload (tabs, ledger, search, notes doorway **and read/edit**, attachments, catch-up, recurring detail/edit, profile Settings gate, **Settings ΓåÆ Accounts**, **Excel export**, **Create backup**, **New account**, **New/edit txn**, **New recurring**, **Edit account**, master scope gate / account picker). Not-found uses `EmptyState` + Back (no Try again). Do not fork muted ΓÇ£Try againΓÇ¥ text or a ΓÇ£RetryΓÇ¥ button. |
 | `LoadingSpinner` / `LoadingCenter` | `ui/components/LoadingSpinner.tsx` | First-load / full-screen wait ΓÇö always **large** + `colors.primary`. Tabs, forms, SMS Helper, ledger, Settings lists. Do **not** use inside `Button`, `FormFooter`, photo decode, or list ΓÇ£load moreΓÇ¥. |
-| `FormFooter` | `ui/components/formFooterStyles.tsx` | Form Cancel / Delete / Save shelf ΓÇö three `Button` chips (`secondary` / `danger` / `success`). Equal width on View slots, never `flex: 1` on Button. Full-screen forms keep default safe-area lift. Overlay editors (`features/budget` Add/Edit) pass `safeArea={false}` ΓÇö `CenteredOverlay` already pads the card. Do not bring back the tinted segmented dock. |
-| `WarningDialog` | `ui/components/WarningDialog.tsx` | Confirm / notice ΓÇö **not** `Alert.alert`. Actions stack full-width. Colour = action via `dialogActionPaint`: stay **primary** chip, go **success** chip, destroy **danger** chip. Same chip as Settings Cancel ΓÇö no solid fill. |
+| `FormFooter` | `ui/components/formFooterStyles.tsx` | Form Cancel / Delete / Save shelf ΓÇö three `Button` chips (`secondary` / `danger` / `success`). Equal width on View slots, never `flex: 1` on Button. Full-screen forms keep default safe-area lift. Overlay editors (Budget Add/Edit, **card payment reminder**, attachment rename) pass `safeArea={false}` ΓÇö `CenteredOverlay` already pads the card. Do not bring back the tinted segmented dock. Save/Delete/Cancel share `createExclusiveActionLock`; pass the async write (`onSave={handleSubmit}`), not `() => void handleSubmit()`. React `saving` alone is not enough. |
+| `WarningDialog` | `ui/components/WarningDialog.tsx` | Confirm / notice ΓÇö **not** `Alert.alert`. Actions stack full-width. Colour = action via `dialogActionPaint`: stay **primary** chip, go **success** chip, destroy **danger** chip. Same chip as Settings Cancel ΓÇö no solid fill. Confirm holds `createExclusiveActionLock` until `onConfirm` settles ΓÇö pass the async write, not `() => void fn()`. |
 | `dialogActionPaint` | `ui/components/dialogActionPaint.ts` | One colour rule: `confirmPaint(destructive)` ΓåÆ success / danger chip. Stay/dismiss on popups is `DIALOG_DISMISS_VARIANT` (primary). Do not hand-pick go/destroy hues. Do not add a solid-fill `filled` prop. |
 | `UnsavedChangesDialog` | `ui/components/UnsavedChangesDialog.tsx` | Dirty leave (Keep editing / Discard) ΓÇö Transaction, Account, notes, masters, **recurring template**. Footer **Cancel** uses the same dialog as Back (`requestLeave`). Same paint rule as every other popup. Do not fork. |
 | `CatchUpBatchConfirmDialog` | `ui/recurring/CatchUpBatchConfirmDialog.tsx` | Catch-up Accept all / Cancel all ΓÇö WarningDialog + Keep + count/impact. Do not fire those writes without this. Row Cancel uses `catchUpRowCancelCopy` + the same WarningDialog (Keep / Skip). SMS inbox uses **Dismiss** (not Cancel) ΓÇö different word, reversible on Hard refresh. |
-| `CenteredOverlay` + `OverlayHostProvider` | `ui/components/CenteredOverlay.tsx`, `ui/overlay/OverlayHost.tsx` | Modals/sheets; never nest `Modal` under keyboard scroll. Exports are `OverlayHostProvider` + `OverlayPortal` ΓÇö there is no `OverlayHost` component. |
+| `CenteredOverlay` + `OverlayHostProvider` | `ui/components/CenteredOverlay.tsx`, `ui/overlay/OverlayHost.tsx` | Modals/sheets; never nest `Modal` under keyboard scroll. Exports are `OverlayHostProvider` + `OverlayPortal` ΓÇö there is no `OverlayHost` component. Sticky CTAs (Search Filters Cancel/Apply, Analysis + Home custom-range Cancel/Apply, Tags **Done**, SMS Helper **Grant / Open settings**) use the `footer` slot ΓÇö not the scrolling body. |
 | `AppHeader` / `HeaderIconButton` | `ui/components/AppHeader.tsx` | Tab chrome. Tab-root titles pass `titleColor={tabBarAccent(route)}` to match the pill; drill-ins omit it. Circular header actions (Add / Search / SMS / catch-up / notes / reminder) use **one** `HeaderIconButton` + optional `badge`. Glyph size is `iconSize.header` (22). Page Add is always **`add-outline`** (never solid `add`) ΓÇö Home, Transactions, ledger, Recurring, Settings `ManageListToolbar`, Budget header. Press opacity `HEADER_ICON_PRESSED_OPACITY` (0.88). Title-line accessory is `titleRight` (Cards source cycle = selected `FilterChip` at default chip type, smaller than the title) ΓÇö not `right` (icon rings, vertically centered with eyebrow). Excel **Download template** stays the labeled chip ΓÇö do not fork another ring or labeled header CTA. Months-hub Recent is a dashed **Recent Transactions** field, not a header ring. |
 | `FloatingTabBar` | `ui/components/FloatingTabBar.tsx` | Bottom tabs. Paint from `tabBarItemPaint` (Copilot section hues; Settings is metal; never `accentRed`). Also `useTabBarScrollPadding`. Do not copy a second tab bar. |
 | `GroupAddRing` | `ui/components/GroupAddRing.tsx` | Primary-soft **solid `add`** ΓÇö add a child under a parent group. Default **36px**: Settings ΓåÆ Subcategories. **`compact` 24px**: bill-tracker cycle log. Budget parents do **not** use this ring ΓÇö they use a vertical Γï« (`ellipsis-vertical`) that opens `BudgetParentMenuSheet` ΓåÆ `ActionOptionSheet` (**Add sub-category** / **Linked (N)**). Time view: Γï« on the parent card. Category view: Γï« on the category header (selected grain). Subcategories keep 36px. Do not copy this ring. Do not swap it for `HeaderIconButton` `add-outline`. |
 | `groupCardBoxStyles` | `ui/components/groupCardBox.ts` | Darker outer parent box (`colors.surface` + 1.5 `strokeStrong`). Settings ΓåÆ Subcategories **and** Budget groups. Budget parents on the grain well also take `budgetCardOnGrainWell` (`custom` blue rim) so they lift off `backgroundElevated` ΓÇö fill stays this shell, not a Home `AccountCard`. `highlighted` is the scroll-into-view flash (primary border + `primarySoft`) ΓÇö Subcategories deep-link **and** Budget Linked. Inner rows stay `GradientSurface` `custom`. |
 | Field primitives | `AmountField` (`clearable` = search close-circle, writes `''`), `DateField` (`react-native-ui-datepicker`), `TimeField` (`TimeWheelColumn` + `timeWheel.ts`), `TextField`, `RemarksField`, `SelectField` (`badgeLabel` trailing pill: Inv orange default, Cards tracker **Bill** `badgeTone: 'purple'`; sheet row is check then Bill/Inv/card so the mark sits on the right edge), `EmojiIconField`, `MoneyText`, ΓÇª | Forms / money display. Do not add a second date or time picker. `TIME_WHEEL_ROW` lives in `pickerSheetStyles.ts` ΓÇö pass it into worklets; do not default to that import (UI runtime crash). AM/PM is a 2-row finite snap (`finiteWheelSnapOffset`) ΓÇö do not `withDecay` + `rubberBandEffect` on it (labels fly off-screen). Hours/minutes still decay + loop. Emit selection when the wheel settles, not on every tick. **Remarks:** one grow-with-text notes field (txn + recurring + detail). Well is `AppPressable` + `FORM_ACTION_PRESS_PROPS` so tap padding/border focuses ΓÇö do not unwrap to `View`. |
-| `SelectSheetTitle` / `selectSheetListMaxHeight` | `ui/components/selectSheetStyles.tsx` | Open picker title + optional Manage gear (right). Option-list maxHeight for `SelectField` + `MultiSelectPillRow` ΓÇö short lists include `SELECT_SHEET_SHORT_LIST_FIT_SLACK` so the 3-row type sheet does not clip. Do not invent a second picker maxHeight. |
+| `SelectSheetTitle` / `selectSheetListMaxHeight` | `ui/components/selectSheetStyles.tsx` | Open picker title + optional Manage gear (right). `selectSheetStyles.sheet` is the overlay body pad (16 / 16 / `layout.screenHorizontalPadding`) ΓÇö SelectField, Tags, and Search Filters import it; do not copy a local 12px pad. Option-list maxHeight for `SelectField` + `MultiSelectPillRow` ΓÇö short lists include `SELECT_SHEET_SHORT_LIST_FIT_SLACK` so the 3-row type sheet does not clip. Do not invent a second picker maxHeight. |
 | `ActionOptionSheet` | `ui/components/ActionOptionSheet.tsx` | Title + unlabeled option rows (`selectSheetStyles` sheet/title/row). Optional leading 24px icon well (Budget Γï«: compact `add` / `link-outline`). **Attach** omits icons. Do not copy a third title+row overlay. Selected-state pickers (Analysis Period, Home grain) stay on their own sheets. |
 | `manageSubcategoriesHref` | `ui/components/masterManagePaths.ts` | Subcategories list + optional `categoryId` scroll deep link from Subcategory sheet gear |
 | `useReopenSheetAfterManageGear` | `ui/hooks/useReopenSheetAfterManageGear.ts` | Sheet-gear ΓåÆ Manage ΓåÆ Back reopens that picker; gate in `manageGearReopenGate.ts` |
 | `TransactionForm` + builders | `ui/components/TransactionForm.tsx`, `buildTransactionInput.ts`, `buildAccountInput.ts` | Txn/account save payloads. Account form chrome is `AccountForm.tsx`. Recurring payload is `ui/recurring/buildRecurringTemplateInput.ts`. Recurring editor is `ui/recurring/RecurringTemplateForm.tsx` (god file ΓÇö read fully; do not fork). |
 | `TransactionLedgerCard` | `ui/components/TransactionLedgerCard.tsx` | **Single-account** ledger row (month / Recent / statement). Multi-account lists use `GlobalTransactionLedgerCard`. Do not mix them. |
 | `LedgerDaySectionList` | `ui/components/LedgerDaySectionList.tsx` | Day-sectioned txn lists. Pair `LedgerDaySectionHeader` + `ledgerDaySections.ts`. Bleed empties wrap `LedgerDaySectionListEmpty`. |
 | `AccountLedgerTxnListScreen` | `ui/accounts/AccountLedgerTxnListScreen.tsx` | Month + Recent list host ΓÇö keep those routes thin. |
 | `TransactionFilterSheet` / `sheetLayoutReadyOnOpen` | `ui/components/TransactionFilterSheet.tsx`, `overlaySheetReady.ts` | Search filter sheet. Ready in the same render as `visible`. Do not flip ready in `useEffect`. |
 | `TransactionFormCategoryPair` | `ui/components/TransactionFormCategoryPair.tsx` | Category ┬╖ Subcategory UI + gears ΓÇö **Transaction + Recurring** (do not fork a second pair) |
 | `masterOptionLabel` | `ui/components/transactionFormOptionLabels.ts` | Emoji + name **in the option string** for master **picker** rows (category / sub / payee / mode). Transaction form, Recurring (local copy still in `RecurringTemplateForm` ΓÇö do not merge that god-file unless already editing it), Budget Add/Edit sheets. Budget **cards** use `LeadingEmoji` + bare name (`budgetCardIcon` in `features/budget/ui/budgetPaint.ts`). Do not prefix icons by hand. |
 | `TransactionSearchActiveChipStrip` | `ui/components/TransactionSearchActiveChipStrip.tsx` | Removable filter pills on `/transactions/search` (browse + link ΓÇö do not fork). Full label, one line; row scrolls. Do not restore `maxWidth` / label `flexShrink` (ellipsis). Shared `horizontalChipNoTruncate`. |
 | Manage lists | `ui/components/ManageListToolbar.tsx`, `ManageSortableList.tsx`, `MasterEditorModal.tsx`; **`ui/masters/`** `SimpleMasterManageScreen.tsx`, `simpleMasterConfigs.ts`, `SimpleMasterSettingsRoute.tsx`, `ManageListEmpty.tsx` | Settings master manage. Type-to-find: search icon + `ManageListSearchField` (`fieldStyles.sheetSearch`) + `matchesSearchQuery`. Toolbar **+** is `add-outline` (same as Home / ledger). Drag off while a query is typed. True empty uses shared `EmptyState` + **Add ΓÇª** (`ManageListEmpty`). Search miss stays **No matches**. Do not fork a second manage search or empty card. Do not drop SimpleMaster files into `ui/components/`. |
 | `GradientSurface` | `ui/components/GradientSurface.tsx` | Card / Settings / manage row gradients |
 | `HubActionCard` | `ui/components/HubActionCard.tsx` | Backup & Restore nested hubs (Excel, Full backup, Attachments). Tones: `primary` blue, `export` green, `masters` amber. Palette: `hubActionCardTone.ts`. Do not copy a local Excel/Full-backup action card. |
 | `HomeBalancesSummary` / `HomePeriodFlowWidget` | `ui/components/HomeBalancesSummary.tsx`, `HomePeriodFlowWidget.tsx` | Home swipe widgets 1 & 2 ΓÇö shared `HOME_WIDGET_CARD_HEIGHT` shell in `homeScreenStyles.ts` |
-| `FilterChipStrip` | `ui/components/FilterChipStrip.tsx` | Single-select chips (Home types, Cards hub, Analysis breakdown, Budget flow, Budget category-board grains) via `selectedKey`. Tones: blue / green / amber / red / **purple** (Intelligence; Cards Trackers cycle). Per-chip `selected` wins (`isFilterChipSelected`) so several chips can fill at once (SMS inbox cycling row). Optional `count` badge (Recurring, Budget). Optional leading `emoji` and nested `onClear` X (Budget Categories pill ΓÇö X does not open the sheet). Home **Accounts:** row uses `fill` so the strip scrolls in leftover width. Full label on the scroll row (`horizontalChipNoTruncate`) ΓÇö do not cap chip width. Do not restyle Cards / Settings chips as a side-by-side title unless asked. |
+| `FilterChipStrip` | `ui/components/FilterChipStrip.tsx` | Single-select chips (Home types, Cards hub, Analysis breakdown, Budget flow, Budget category-board grains, **Categories + Subcategories** All/Expense/Income) via `selectedKey`. Tones: blue / green / amber / red / **purple** (Intelligence; Cards Trackers cycle). Kind chips: All=`blue`, Expense=`red`, Income=`green` (`ui/masters/kindFilterChips.ts`). Per-chip `selected` wins (`isFilterChipSelected`) so several chips can fill at once (SMS inbox cycling row). Optional `count` badge (Recurring, Budget). Optional leading `emoji` and nested `onClear` X (Budget Categories pill ΓÇö X does not open the sheet). Home **Accounts:** row uses `fill` so the strip scrolls in leftover width. Full label on the scroll row (`horizontalChipNoTruncate`) ΓÇö do not cap chip width. Do not restyle Cards / Settings chips as a side-by-side title unless asked. Do not `setLoading(true)` on Categories kind tap (unmounts chips + list). |
 | `AccountCard` | `ui/components/AccountCard.tsx` | Home `variant="home"` + Settings list. **Balance / Outstanding** well uses `MoneyText` `signed` (`+/ΓêÆ`). Home 2├ù2 period cells: one line `amt (n)` via `ledgerPeriodFlowLineDisplay`, **same type style as Last txn date** (`metricVal`), shrinks to fit. Do not put count back on a second `N txns` line. Settings manage cards are a separate layout (not this home 2├ù2). |
 | `LastTxnMetricTitle` | `ui/components/LastTxnMetricTitle.tsx` | Last-txn well title: `Last txn (3 days ago)` via `RelativeDayHint` + optional reconciled tick. Home + Settings ΓåÆ Accounts. Tick never shrinks; purple hint does. Copy helper: `lastTxnMetricTitleLabel.ts`. Do not fork another days-ago title. |
 | `RelativeDayHint` | `ui/components/RelativeDayHint.tsx` | Purple days-from-today (`today` / `N days ago` / `in N days`). DateField, txn form/detail, recurring start, Analysis sheet, Last-txn titles. Copy SSOT: `formatRelativeDayFromTodayLabel`. Unit word: `relativeDayUnitWord` (always lowercase). |
 | `signedCashFlowAmountDisplay` | `ui/presentation/cashFlowAmountDisplay.ts` | Signed +/ΓêÆ amount text + polarity colour ΓÇö **Home widget + account cards + account month hub + day-header Net**. Home account-card 2├ù2 + month-hub Exp/Inv/Inc/Trf/Net use `ledgerPeriodFlowLineDisplay` (`amt (count)`). Day-header Net pill uses `ledgerDayHeaderNetDisplay` (`Net amt (count)`). Do not fork a second `amt (n)` string or go back to unsigned `formatMoneyMinor` on that pill. |
 | `ledgerDayTypeCountSegments` | `ui/presentation/ledgerDayTypeCounts.ts` | Catch-up + Excel import day-header type counts. **Exp / Inv / Inc / Trf** ΓÇö drop zeros; mixed days append `┬╖` total. Spoken label for a11y. Do not inline `E / I / T` again. |
 | `stockBalanceAmountDisplay` | `ui/presentation/cashFlowAmountDisplay.ts` | Stock +/ΓêÆ (opening / current / closing / Home Balance┬╖Outstanding┬╖Net / type-group sum). Same helper as signed cash-flow. Do not paint those with unsigned `formatMoneyMinor`. |
 | `formatTransactionLinkLabel` | `ui/presentation/transactionLinkLabels.ts` | Link picker / form chip / detail chip (`T-id ┬╖ date ┬╖ amount`). Pass **form / primary** `amountMinor` + `type` ΓÇö do **not** pass already cash-flow-signed list `amountMinor` (double-flips a spend). Spend ΓêÆ / refund + / income + / transfer unsigned (same as global ledger cards). |
 | `recurringListAmountDisplay` | `ui/recurring/recurringListAmount.ts` | Recurring list amount ΓÇö same sign/colour as catch-up / global ledger card. |
 | `buildRecurringListFilterChips` / `filterRecurringTemplates` | `ui/recurring/recurringListFilter.ts` | Settings ΓåÆ Recurring **All / Active / Paused** chips + filter. Chrome is `FilterChipStrip`. Do not fork a second status filter. |
 | `countBudgetsByFlow` / `buildBudgetFlowChips` | `features/budget/domain/flow.ts`, `features/budget/ui/budgetFlowChips.ts` | Budget Expense / Income / Investment counts. Same `FilterChipStrip` `count` badge as Recurring. Count = saved rows (parent + leftover slice), not the visible grain window. Do not fork a second Budget chip strip. |
 | `defaultCollapsedBudgetGrains` / `BudgetFillTitle` / `BudgetFillMetrics` | `features/budget/ui/budgetGrainCollapse.ts`, `BudgetFillRow.tsx` | Empty time-box sections start collapsed. Parent title row (emoji/name/%) sits beside a vertical Γï« (`budgetParentMenuItems` / `BudgetParentMenuSheet` ΓÇö Attach chrome). Spent/bar well is full width. Do not put Add/Linked chips on the card. Do not wrap cards inside the grain header card. |
 | `WeekdayMaskPills` | `ui/recurring/WeekdayMaskPills.tsx` | Recurring **Weekly (multiple days)** MonΓÇôSun row. One nowrap equal-flex row so Sun cannot wrap. Do not inline another weekday chip row in `RecurringTemplateForm`. Not `FilterChipStrip` / type chips / Analysis pills. |
 | Recurring tags | `recurring_template_tags` + `RecurringTemplateForm` `MultiSelectPillRow` | Same tag chips as Add transaction. Catch-up Accept / EditΓåÆSave copies `tagIds`. Do not add link / files / SMS / reconciled on the rule. |
 | `KeyboardAwareScroll` | `ui/components/KeyboardAwareScroll.tsx` | Form soft-keyboard scroll ΓÇö only measure descendant TextInputs (sibling search route must not trigger scroll) |
 | `ViewOnlyHintStrip` | `ui/components/ViewOnlyHintStrip.tsx` | Read-only detail banner (default ΓÇ£View only page ┬╖ Tap EditΓÇªΓÇ¥). Pass `message` when there is no Edit (archived-account txn). **transaction + recurring template + account notes read** ΓÇö do not fork |
 | `smsRescanCopy` | `ui/sms/smsRescanCopy.ts` | SMS inbox + Helper **user words**: row **Dismiss** / header **Dismiss all**; Hard refresh must say **dismissed SMS will be shown again**. Storage fingerprint state stays `cancelled`. Do not call SMS hide **Cancel** (catch-up keeps Cancel / Skip). |
-| SMS inbox parse filter | `domain/sms/inboxParseFilter.ts`, `ui/sms/SmsInboxParseFilterRow.tsx` | Parse-quality chips (Account / Date / Time / Amount). There is **no** function named `inboxParseFilter`. Barrel: `SMS_INBOX_PARSE_FILTERS_OFF`, `cycleSmsInboxParseFilter`, `filterSmsInboxCandidatesByParse`, kinds. Bucket helpers stay on the file for tests. Labels in `smsInboxParseFilterPaint.ts` (own chip model ΓÇö do not import `FilterChipItem` there). Chrome is `FilterChipStrip` `fill` + count on the right. Doorway `?accountId=` is separate. **Dismiss all** ignores these chips. Do not put chip state in the URL. |
+| SMS inbox parse filter | `domain/sms/inboxParseFilter.ts`, `ui/sms/SmsInboxParseFilterRow.tsx` | Parse-quality chips (Account / Date / Time / Amount). There is **no** function named `inboxParseFilter`. Barrel: `SMS_INBOX_PARSE_FILTERS_OFF`, `cycleSmsInboxParseFilter`, `filterSmsInboxCandidatesByParse`, kinds. Bucket helpers stay on the file for tests. Labels in `smsInboxParseFilterPaint.ts` (own chip model ΓÇö do not import `FilterChipItem` there). Chrome is `FilterChipStrip` `fill` + count on the right (`formatGroupedCount` + `amountDisplayFormat`). Doorway `?accountId=` is separate. **Dismiss all** ignores these chips. Do not put chip state in the URL. |
 | `formatMessageDateFarLabel` | `domain/sms/messageDateMismatch.ts` | SMS inbox / tray **N days far received vs parsed**. Far rule: parsed date vs arrival ΓÇö date-only > 1 calendar day; with time > 24h. Do not reuse `RelativeDayHint` (that is days-from-today). Do not shorten back to `N days far` or `Date far from received`. |
 | `useAttachmentsZipImportConfirm` / `useAttachmentsZipOverwriteConfirm` | `ui/attachments/useAttachmentsZipImportConfirm.tsx`, `useAttachmentsZipOverwriteConfirm.tsx` | After pick: rematch confirm, then overwrite if files exist. Both wrap `useCountWarningConfirm` ΓÇö do not copy a third promise+WarningDialog. Copy: `attachmentsZipImportCopy.ts` / `attachmentsZipOverwriteCopy.ts`. |
 | `attachmentParentHref` | `ui/attachments/attachmentParentHref.ts` | All-attachments **T-12** / note label ΓåÆ `/transactions/{id}` or `/accounts/{id}/notes`. Filename still opens fullscreen. |
-| `CountCell` / `CountGrid` / `CountSplitCard` | `ui/components/CountCell.tsx` | Compact count well (number on top, small label). `CountGrid` + `CountCell` = separate wells (Create backup / Restore). `CountSplitCard` = one well with vertical dividers (All attachments). Integers use `formatGroupedCount` (en-IN). Tones: `exp`/`inc`/`xfer` (money), `ok` (green), `warn` (amber). Color the **number only** unless `selected` (soft well wash). Do not use `FieldLabel` for these counts. Excel export/import still have a taller local copy ΓÇö do not silently restyle those pages by swapping them. |
+| `CountCell` / `CountGrid` / `CountSplitCard` | `ui/components/CountCell.tsx` | Compact count well (number on top, small label). `CountGrid` + `CountCell` = separate wells (Create backup / Restore). `CountSplitCard` = one well with vertical dividers (All attachments). Integers use `formatGroupedCount` from `domain/money` (Settings amount grouping, **no decimals**). Pass `amountDisplayFormat`. Tones: `exp`/`inc`/`xfer` (money), `ok` (green), `warn` (amber). Color the **number only** unless `selected` (soft well wash). Do not use `FieldLabel` for these counts. Excel export/import still have a taller local copy ΓÇö do not silently restyle those pages by swapping them. |
 | `AttachmentsAllScreen` / `AttachmentsAllListRow` | `ui/attachments/AttachmentsAllScreen.tsx`, `AttachmentsAllListRow.tsx` | Host + one list row. Route stays thin. Summary + sort live in the list header (scroll away). Three full-width `CountSplitCard`s (stacked). Do not squeeze these onto one row ΓÇö large counts clip. Reloads on focus (`useFocusEffect` + `useSoftRefreshLoading`) so re-attaching a missing file updates when you come back ΓÇö do not go back to mount-only `useEffect`. Filename tap still opens fullscreen. Rename is **not** on the list row ΓÇö only fullscreen `create-outline`. |
 | `filenameExtension` / `filenameStem` / `applyAttachmentRename` / `shareHandoffFilename` | `domain/attachments/filename.ts` | Last suffix + name without it + stem-only rename (keeps extension). Share/Open last-segment display name. All attachments shows stem + extension pill. Do not parse dots in the screen. Do not rewrite `storage_key` to rename. |
 | `copyAttachmentForSystemShare` | `ui/attachments/shareHandoff.ts` | Cache copy named `original_filename` for Share / Open. Disk stays `attachments/{uuid}`. Do not copy into `attachments/temp`. |
 | `AttachmentRenameOverlay` / `useAttachmentRename` | `ui/attachments/AttachmentRenameOverlay.tsx`, `useAttachmentRename.tsx` | One rename sheet (`CenteredOverlay` + `TextField` + `FormFooter` `safeArea={false}`). All attachments preview + view-only transaction detail persist immediately (`AttachmentReadSection`). Edit form/notes patch the draft until Save. Fullscreen `create-outline` (same as txn/note **Edit**) calls `onRename={openRename}`. Do not put rename on the All attachments list row. Do not nest a second Modal inside `AttachmentFullscreen`. Viewer sync after draft change is `nextVisibleAttachmentDraft`. |
 | `formatAttachmentBytes` | `domain/attachments/bytes.ts` | KB ΓåÆ MB ΓåÆ GB (1 decimal) for All attachments, Attachments backup, and full-backup summary. `importExport/fullBackup` re-exports. Do not copy a local `formatBytes`. Excel export still uses always-MB `formatAttachmentBytesAsMb`. |
 | `attachmentAggregates` | `domain/attachments/aggregates.ts` | All-attachments cards: file count, found / not found, unique txns (all / found / missing), size (missing = 0 bytes). |
 | `listTransactionAttachmentLabels` | `storage/local/attachments.ts` | Batch T-id map for All attachments. Pair with `listAccountNoteAttachmentLabels`. Do not `getFirstAsync` per row in the screen. |
 | `attachmentIsMissing` / `MISSING_FILE_LIST_LABEL` | `domain/attachments` | Linked record, file bytes gone. Strip + All attachments grey + warning mark. Do not invent a second ΓÇ£missingΓÇ¥ string. |
 | `toAttachmentDraftItems` | `ui/attachments/toAttachmentDraftItems.ts` | Stored-row ΓåÆ draft + disk presence (read + Edit). Uses storage for bytes; domain only owns the draft type. Do not put this in `domain/`. Pair with `AttachmentFormSection` / `AttachmentReadSection`. |
 | `selectAttachmentsAllFilter` / `filterAttachmentsAll` / `attachmentsAllFilterEmptyCopy` | `ui/attachments/attachmentsAllFilter.ts` | All attachments split-card filter (overview = all; Found / Not found tap-again = all) + empty-filter copy. Chrome is `CountSplitCard`. Do not add a `FilterChipStrip` on this page. |
 | Cash-flow calendar | `ui/analysis/AnalysisCalendar.tsx` | Composer. Grid: `AnalysisCalendarGrid`. Chrome: `AnalysisCalendarChrome`. Landscape: `AnalysisCalendarLandscape`. Washes + month chips: `calendarChrome.ts` (`buildCalendarSummaryItems`, `calendarTypeKpiMatrixFromItems`). Type KPI matrix: `AnalysisCalendarTypeKpiMatrix` (portrait, **locked** ΓÇö do not revert to chips). Domain: `domain/analysis/calendarView.ts` (`filterCalendarLinesForSummary` for chip/column ΓåÆ month sheet; Type KPIs: `sumCalendarTypeKpis` ΓåÆ Inflow / Outflow / Net + `(count)`). Reuse `AnalysisTransactionSheet` ΓÇö do not fork a second sheet. Sheet pages 40 + Load next (`analysisSheetPaging.ts`); pass the full sorted list from `useAnalysisTransactionSheet` (rebuilds after Edit/Back; rows that no longer match drop off). Day/chip sheet ΓåÆ txn detail must **reopen the sheet on Back** (`onReopen` + `useReopenSheetAfterManageGear`). Do not leave the sheet Modal up while the detail route mounts. **Hide the shared Analysis period bar** (`showPeriodField: false` in `analysisScopeChromeFlags`) ΓÇö month nav is the only period control; keep Account + Category chips. Portrait uses the same 12px Screen inset (do not re-add edge bleed ΓÇö it clips Monday). Never `require('expo-screen-orientation')`. Do **not** merge Type/Cash-flow pills with Investments report pills (different labels + `radii.pill`). Do **not** merge this 3├ù3 fold with `AnalysisMatrix`. Landscape weeks: min height for 3 Type lines + clip overflow (never `minHeight: 0` ΓÇö amounts bleed into the next week). Landscape day/chip tap **stays landscape** and hosts `AnalysisTransactionSheet` in the 75% pane (`hosted`). Do not stack CenteredOverlay on the landscape Modal. Txn detail is still portrait; Back restores landscape + the list (`restoreLandscapeRef` + parent `useReopenSheetAfterManageGear` ΓÇö hosted sheet must not own that gate). Rail/Android Back dismisses the list first. |
 
-Feature UI folders (do not re-home): `ui/sms`, `ui/recurring`, `ui/analysis`, `ui/cards`, `ui/accounts`, `ui/attachments`, `ui/masters`, `ui/excel`, `ui/backup`, `ui/pin`, `ui/notifications`, `ui/orientation`, `ui/calculator`. Import Analysis / Cards **by path** ΓÇö those folders have no `index.ts` barrel. Empty leftover dirs `ui/text/` and `ui/prototype/notesSuggestions/` are not live modules.
+Feature UI folders (do not re-home): `ui/sms`, `ui/recurring`, `ui/analysis`, `ui/cards`, `ui/accounts`, `ui/attachments`, `ui/masters`, `ui/excel`, `ui/backup`, `ui/pin`, `ui/notifications`, `ui/orientation`, `ui/calculator`. Import Analysis / Cards **by path** ΓÇö those folders have no `index.ts` barrel.
 
 ---
 
 ## 5. SHARED UTILITIES, HOOKS & VARIABLES
 
 > **AI RULE:** Before creating a utility, hook, helper, constant, or service, check this section and the codebase.
 
 ### 5.1 Shared variables / tokens (reuse ΓÇö do not invent duplicates)
 
 | Symbol | File | Notes |
 |---|---|---|
 | `APP_NAME` | `ui/branding.ts` (re-export of `domain/branding`) | Chrome eyebrow / product display name: `Where'd my money go (WM$G)` |
 | `APP_SHORT_NAME` | `domain/branding.ts` (also `ui/branding`) | **WM$G** ΓÇö SMS permission copy, Excel workbook `creator`, template Instructions title, full-backup file prefix (`WM$G-backup-ΓÇªembackup`). Do not hardcode `Expense Manager` on those surfaces. |
-| `colors`, `moneyFlow`, `settingsSectionAccents` | `ui/theme/tokens.ts` | Canvas, polarity, Settings group accents. **Action blue is one hex:** `primary` (`#1c6cff`) ΓÇö `primaryBright` was merged into `primary` 2026-08-26. **Alpha ladders trimmed 2026-08-26 (Option B):** 12 generic alpha-rung tokens merged into neighbours (`primaryA10/16/42`, `whiteA03/04/06/10/38`, `dangerA18/42`, `veilA15/20` removed) ΓåÆ 136 unique color key names / 135 distinct color values across the whole `tokens.ts` file (measured from git HEAD via Node regex; pre-B was 148 / 147). Role-named rungs (`primarySoft`/`primaryGlow`/`btnPrimaryBorder`, all `switch*`, `btn*`, `scrim*`, `calendar*Soft`, `accent*Soft`, ΓÇª) were kept so each element stays independently re-themeable. Everyday glow/ring rgba uses `28, 108, 255` ΓÇö including Analysis All-accounts / All-type chips. Do not reintroduce `#3d82ff` or `61, 139, 255` on everyday chrome. Android tray `#00B4FF` is OS tint, not in-app chrome. Warning / danger / money: `btnWarning*`, `btnDanger*`, `moneyPositive`/`moneyNegative` ΓÇö no gold `#f0c14a`, Material yellow `251,191,36`, pastel chip text, or extra-red `220,60,60`. |
+| `colors`, `moneyFlow`, `settingsSectionAccents`, `rgbaFromHex` | `ui/theme/tokens.ts` | Canvas, polarity, Settings group accents. **Intended colour SSOT is derived (Q4 A):** one hex `PRIMARY` (`#1c6cff`) as `primary`; role names stay (`accentBlue`, `switchGlyphOn`, `settingsSectionAccents.data`) but they **alias / derive** from that hex via `rgbaFromHex` in this file (`primaryGlow` / `primarySoft` / `accentBlueSoft` / `primaryA*` / `btnPrimaryBorder` / Data border). Same derive: `moneyPositive` ΓåÆ success ladder + income heatmap; `moneyNegative` ΓåÆ danger ladder + expense heatmap; `moneyFlow` borders are `successA40` / `dangerA40` / `slateA40`. `docs/COLOR-USAGE-AUDIT.md` is **stale** (2026-08-26 ΓÇ£19 files with hexΓÇ¥); hex lives in tokens ΓÇö the remaining fork was inside this file. **Alpha ladders trimmed 2026-08-26 (Option B):** 12 generic alpha-rung tokens merged into neighbours (`primaryA10/16/42`, `whiteA03/04/06/10/38`, `dangerA18/42`, `veilA15/20` removed) ΓåÆ 136 unique color key names / 135 distinct color values across the whole `tokens.ts` file (measured from git HEAD via Node regex; pre-B was 148 / 147). Role-named rungs (`primarySoft`/`primaryGlow`/`btnPrimaryBorder`, all `switch*`, `btn*`, `scrim*`, `calendar*Soft`, `accent*Soft`, ΓÇª) were kept so each element stays independently re-themeable. Do not reintroduce `#3d82ff` or `61, 139, 255` on everyday chrome. Android tray `#00B4FF` is OS tint, not in-app chrome. Warning / danger / money: `btnWarning*`, `btnDanger*`, `moneyPositive`/`moneyNegative` ΓÇö no gold `#f0c14a`, Material yellow `251,191,36`, pastel chip text, or extra-red `220,60,60`. |
 | `radii`, `space`, `fonts`, `fontSize`, `iconSize`, `textStyles`, `layout` | `ui/theme/tokens.ts` | Spacing / type / screen padding. Corners: `card` 18 (cards), `md` 14 (fields), `sm` 12 (compact wells / Excel interiors / SMS keyword + and reset), `pill` 9999 (circles / chips / FormFooter Buttons). Type: Excel + form amount + calculator use `fontSize` keys only (`xs`ΓÇª`5xl`, `emoji`). Do not invent 9 / 25 / 32 / 36 / 40. Form amount is `4xl`; calculator result is `5xl` (same as Settings format preview). Icons: `header` 22, `chevron` 18, `empty` 28, `close` 18 ΓÇö do not invent 14 / 16 / 20 / 26 on those jobs. Analysis period / calendar / hub carets use those keys. Calendar month-arrow wells stay **36├ù36** (not `HeaderIconButton`). |
 | `cardGradients`, `screenCanvasGradient` | `ui/theme/tokens.ts` | Via `GradientSurface` / `Screen` |
-| `motionDuration`, `motionStagger`, `motionDistance`, `motionEasing`, `overlayExitDuration` | `ui/motion/tokens.ts` | Single motion clock |
+| `motionDuration`, `motionStagger`, `motionDistance`, `motionEasing`, `overlayExitDuration`, `toggleSpring` | `ui/motion/tokens.ts` | Single motion clock. Fade / push / sheet plus named **`toggleSpring`** `{ damping: 28, stiffness: 420, mass: 0.4, overshootClamping: false }` (Toggle bounce only ΓÇö do not convert to `withTiming`). |
 | `stackMotion`, `tabMotion` | `ui/motion/navigation.ts` | Expo Router transition presets |
 | `SCHEMA_VERSION` (=29), `DATABASE_NAME`, `PHASE_A_TABLES`, `PHASE_A_PRODUCT_TABLES` | `storage/local/schema.ts` | Schema truth. v28 = `budgets`; **v29** = `bill_trackers*` (`features/billTracker`, discardable, `CREATE IF NOT EXISTS` ΓÇö no wipe). `PHASE_A_PRODUCT_TABLES` = tables minus `schema_migrations`. |
 | `SHOW_DATA_MODE_ONBOARDING` | `storage/mode/dataModeFlags.ts` | Currently `false` |
 | `MASTER_TYPES`, `MASTER_SCOPE_SWITCH_TYPES`, `MasterType` | `domain/masters` (re-exported storage) | Six master kinds; five Settings switches |
 | `STARTER_*`, `DEFAULT_SMS_KEYWORDS` | `storage/local/masterSeeds`, `smsKeywordDefaults` | Seeds |
 | `FULL_RESCAN_DAYS` (90), `FULL_RESCAN_MAX_MESSAGES` (100) | `domain/sms/syncWindow.ts` | SMS rescan window |
 | `ANALYSIS_REPORT_IDS`, `ANALYSIS_REPORTS`, `ANALYSIS_HUB_GALLERY` | `ui/analysis/analysisReports.ts` | Report gallery |
 | `ANALYSIS_GRAINS`, `ANALYSIS_PERIOD_COUNT_*`, `ANALYSIS_PERIOD_OFFSET_MAX` | `domain/analysis/periods.ts` | Analysis period knobs |
 | `ANALYSIS_FLOWS`, `isAnalysisFlow` | `domain/analysis/lines.ts` | Type-chip allowlist including **`all`**. Chip picker list is inlined in `AnalysisChrome` (`FLOW_OPTIONS`) ΓÇö do **not** `ANALYSIS_FLOWS.map(newHelper)` at module load (Metro HMR leaves new named exports undefined and crashes the tab). Copy helper: `analysisFlowChipLabel`. |
 | `calendarTransactionSheetHost` | `ui/analysis/calendarSheetHost.ts` | Day/chip list: `modal` in portrait, **`hosted` inside the landscape Modal** (never nest `CenteredOverlay`). Rail/Android Back = `landscapeOverlayBackAction`. |
 | `emptyHomePeriodFlowTotals`, `HomePeriodStatLine`, `HomePeriodFlowTotals` | `domain/money/homePeriodTypes.ts` | Shared Home line/totals shapes. Barrel exports these from here ΓÇö do not import them across `cashflowScope` Γåö `homePeriodSummary` (Metro require-cycle). |
 | `RECENT_TXN_PAGE_SIZE` (50) | `ui/components/recentTxnPaging.ts` | Recent list paging |
-| `ANALYSIS_SHEET_PAGE_SIZE` (40) | `ui/analysis/analysisSheetPaging.ts` | Analysis txn sheet first page + Load next. Parents pass the **full** sorted list ΓÇö `AnalysisTransactionSheet` pages. Do **not** `.slice(0, 40)` at open. |
+| `ANALYSIS_SHEET_PAGE_SIZE` (40) | `ui/analysis/analysisSheetPaging.ts` | Analysis txn sheet **and Cashback list** first page + Load next. Parents pass the **full** sorted list ΓÇö do **not** `.slice(0, 40)` at open. |
 | `analysisLinesForSheetQuery` / `analysisSheetPaintFromQuery` | `ui/analysis/analysisTransactionSheetQuery.ts` | Analysis popup **tap** (category / day / chip) ΓåÆ matching rows. Rebuild from latest lines after Edit/Back. Do not snapshot `transactions` in a screen. Called only from `useAnalysisTransactionSheet`. |
-| `searchEmptyBody` / `searchResultCountLabel` | `ui/presentation/searchEmptyCopy.ts` | Search empty copy + count caption **centered** under the search field, **above filter chips** (**N transactions** idle / **N matches** with query or filters, including 0). `fontSize.sm`. Full history ΓÇö do not mention newest-N or Load next. Do not restore `searchPoolCap`. Count uses `formatGroupedCount`. |
+| `searchEmptyBody` / `searchResultCountLabel` | `ui/presentation/searchEmptyCopy.ts` | Search empty copy + count caption **centered** under the search field, **above filter chips** (**N transactions** idle / **N matches** with query or filters, including 0). `fontSize.sm`. Full history ΓÇö do not mention newest-N or Load next. Do not restore `searchPoolCap`. Count uses `formatGroupedCount` + profile `amountDisplayFormat`. |
+| `listRefreshPaint` | `ui/presentation/listRefreshPaint.ts` | Shared last-paint gate: `loading` ΓåÆ spinner; `error` + 0 rows ΓåÆ `LoadErrorState`; 0 rows ΓåÆ empty; else **list** (even when `error` is set ΓåÆ inline error). Consumers: Settings ΓåÆ Accounts (`accountsSettingsPaint` wrapper), Transactions tab, All attachments, Excel export, Create backup, Attachments backup counts, Analysis hub/reports, Budget tab, Cards hub (`cardsHubPaintGate` ΓÇö extend tracker-fail banner; do not invent a tracker paint cache), card/tracker detail, cycle log, Recurring list/catch-up/Detail+Edit, SMS Helper + Autofill settings, Settings hub, Master scope, SimpleMaster + categories/types/subs, Display prefs (`ProfileSettingLoadGate`), App PIN. Catch: `setError` only. Do not invent a second paint cache. |
 | `horizontalChipNoTruncate` | `ui/components/horizontalChipNoTruncate.ts` | Sideways-scroll chip rows: full label, no `maxWidth` / label shrink. Search applied filters + `FilterChipStrip`. Do not use on wrapping chip wells. |
 | `categorySearchFlowGroup` / `groupFilterChipsByFlow` | `ui/presentation/transactionSearchLabels.ts` | Filter sheet **Category** + **Subcategory** subsections only (Expense ┬╖ Investment ┬╖ Income). Do not group Account / Payee / Tags the same way. |
 | `searchLoadAccountId` | `domain/transactions/transactionSearch.ts` | One selected account ΓåÆ load that account only; none or 2+ ΓåÆ full ledger then client filter. Not a 400-row window. |
 | `categoryIdsNarrowedBySubcategories` | `domain/transactions/transactionSearch.ts` | Search category/subcategory: a subcategory pick narrows **only its parent**. Pass subcategoryΓåÆparent map into `matchesTransactionSearch`. Do not global-AND subcategory across every selected category. |
 | `headerIconBadgeText` | `ui/components/headerIconBadge.ts` | Header ring count (`9+` / `99+`). Pass the string as `HeaderIconButton` `badge`. |
 | `analysisZeroAmountCopy` | `ui/analysis/analysisFlowLabels.ts` | Analysis ΓÇ£Γé╣0ΓÇ¥ / ΓÇ£$0ΓÇ¥ copy from `currencySymbol`. Not for formatted money. |
-| `attachmentsAllPaint` | `ui/attachments/attachmentsAllPaint.ts` | All-attachments chrome: error never paints as empty. |
-| `smsInboxEmptyPaint` | `ui/sms/smsInboxEmptyPaint.ts` | SMS inbox empty: Scan inbox / Open settings / scanning / parsing-off. Inbox does not use `SmsPermissionCallout`. |
-| `accountsSettingsPaint` | `ui/accounts/accountsSettingsPaint.ts` | Settings ΓåÆ Accounts: error + 0 rows ΓåÆ `LoadErrorState` (never ΓÇ£No accounts yetΓÇ¥). Refresh fail with rows keeps the list. |
-| `notesReadPaint` | `ui/accounts/notesReadPaint.ts` | Account notes **read**: any load error ΓåÆ `LoadErrorState` (never an empty pad). Hide Edit until load succeeds. |
-| `excelExportPaint` | `ui/excel/excelExportPaint.ts` | Settings ΓåÆ Excel export: error + 0 rows ΓåÆ `LoadErrorState` (never ΓÇ£No transactions yetΓÇ¥). Refresh fail with rows keeps the summary. |
-| `fullBackupCreatePaint` | `ui/backup/fullBackupCreatePaint.ts` | Create backup: error or no summary ΓåÆ `LoadErrorState` (never a stuck spinner). |
+| `attachmentsAllPaint` | `ui/attachments/attachmentsAllPaint.ts` | All-attachments chrome via `listRefreshPaint`. Error + 0 rows ΓåÆ `LoadErrorState` (never empty). Refresh fail with rows keeps the list + inline error. |
+| `smsInboxEmptyPaint` | `ui/sms/smsInboxEmptyPaint.ts` | SMS inbox empty: Scan inbox / Open settings / scanning / parsing-off / **sync-failed** (Try again ΓÇö not ΓÇ£No SMS candidatesΓÇ¥). Inbox does not use `SmsPermissionCallout`. |
+| `accountsSettingsPaint` | `ui/accounts/accountsSettingsPaint.ts` | Settings ΓåÆ Accounts: thin `listRefreshPaint` wrapper. Error + 0 rows ΓåÆ `LoadErrorState` (never ΓÇ£No accounts yetΓÇ¥). Refresh fail with rows keeps the list. |
+| `notesReadPaint` / `notesPadParentHref` | `ui/accounts/notesReadPaint.ts` | Account **and tracker** notes **read + edit**: any load error ΓåÆ `LoadErrorState` (never an empty pad). Hide the pad until load succeeds. EmptyΓåÆEdit on index/read is the **doorway** for a new pad ΓÇö not the post-Delete leave. After Delete, `notesPadParentHref` ΓåÆ account `/accounts/{id}` or tracker `/cards/trackers/{trackerId}` (never notes index/read). Save still `back()`. |
+| `excelExportPaint` | `ui/excel/excelExportPaint.ts` | Settings ΓåÆ Excel export via `listRefreshPaint` (`ready`/`empty` mapped). Error + 0 rows ΓåÆ `LoadErrorState` (never ΓÇ£No transactions yetΓÇ¥). Refresh fail with rows, or a masters-only summary (`hasSummary` + Include masters), keeps the summary + inline error. Spinner only before first success (`useSoftRefreshLoading`). |
+| `fullBackupCreatePaint` | `ui/backup/fullBackupCreatePaint.ts` | Create backup via `listRefreshPaint` (`list` ΓåÆ `ready`; no empty chrome). Error or no summary ΓåÆ `LoadErrorState`. Refresh fail with counts keeps the summary + inline error. Catch must not `setCounts(null)`. Spinner only before first success. |
 | `newAccountPaint` | `ui/accounts/newAccountPaint.ts` | New account: types/profile fail ΓåÆ `LoadErrorState` (never an empty type list). |
 | `outcomeWash` / `outcomeTitleColor` | `ui/presentation/outcomePaint.ts` | Success / fail screen chrome (restore + Excel import). Green = income `screenTint` + `moneyPositive`; red = expense `screenTint` + `moneyNegative`. Pair with `Screen` `canvasTint` + `useOutcomeHeaderWash`. Do not invent a third wash. |
 | `OutcomeFailedStep` | `ui/components/OutcomeFailedStep.tsx` | Shared commit-fail body (title + ΓÇ£try againΓÇ¥). Restore + Excel import. Do not fork a second fail screen. |
 | `ARCHIVE_ACCOUNT_CONFIRM` / `ARCHIVED_ACCOUNT_VIEW_ONLY_HINT` | `ui/accounts/archiveCopy.ts` | Archive / unarchive confirm + archived txn strip. |
 | `globalListAccountPresentation` / `ledgerAccountPillIsArchived` | `domain/transactions/globalListPresentation.ts` | From/To labels + archived pill flags. Analysis (`analysisLineToLedgerCard`), catch-up, Excel preview, and global enrich must call this ΓÇö do not add a fifth account-label helper. |
 | `BUTTON_HEIGHT` / `COMPACT_BUTTON_HEIGHT` | `ui/components/Button.tsx` | CTA heights. SMS Helper **Grant / Open / Relearn / Clear** use this `Button`. Soft/Hard refresh stay `SmsHelperAction` (long wrapping labels). |
 | `FORM_FOOTER_DOCK_HEIGHT` | `ui/components/formFooterStyles.tsx` | `= BUTTON_HEIGHT` (48). Form clearance / dock height. Do not invent a second footer height. |
 | `TIME_WHEEL_ROW` | `ui/components/pickerSheetStyles.ts` | Pixel row height for time wheels. Pass into `timeWheel.ts` worklets ΓÇö never as a default argument. |
 | `sheetLayoutReadyOnOpen` / `sheetImeHideFallbackMs` | `ui/components/overlaySheetReady.ts` | Filter-sheet ready-on-open + IME-hide fallback (`motionDuration.sheet`). |
 | `hrefAfterNewTransactionSave` | `ui/navigation/afterNewTransactionSave.ts` | Copy Save ΓåÆ `/transactions/{id}`. Blank / SMS / catch-up still `back()`. |
 | `navigateToTab` | `ui/navigation/navigateToTab.ts` | Switch an existing tab. Same shape as `pushSettingsScreen`. Do not `router.push` a tab href. |
+| `pushSettingsScreen` | `ui/navigation/settingsNavigation.ts` | Settings hub tiles + nested Settings pushes. Same shape as `navigateToTab`. Do not `router.push` a Settings href from the hub. |
 | `parsedAttachmentFilename` | `storage/local/attachments.ts` | Domain compose + Zod for both txn and note filename UPDATEs. |
 | `smsKeywordChipPalette` | `ui/sms/SmsKeywordChips.tsx` | Expense/income chips = `moneyFlow` + money polarity. |
 | `BACKUP_FILE_EXT` / `FULL_BACKUP_FORMAT_VERSION` | `importExport/fullBackup` | `.embackup` |
 | `inNextDaysLabel` / `lastStatementDaysLabel` / `lastDueDatePillLabel` | `ui/cards/cardsCopy.ts` | Cards date pills. **0 ΓåÆ today**, **1 ΓåÆ tomorrow**, else `in next N days`. Last close uses **yesterday / N days ago**. Last due countdown then **Paid**. Do not print `in next 0 days`. Hub last box is **first**, then current. Last title centers in leftover space before the status pill (`textAlign: 'center'` on the flex title ΓÇö do not left-align). Hub current + last share `HubStatementDatesRow` in `CardsHubCard` ΓÇö do not fork a second date triple. |
 
 Default display formats live in `domain/dates` / `domain/money` (`DEFAULT_DATE_DISPLAY_FORMAT`, `DEFAULT_AMOUNT_DISPLAY_FORMAT`, `DEFAULT_FY_START_MONTH`, ΓÇª).
 
 ### 5.2 Hooks catalog (reuse these)
 
 #### Context / chrome hooks
@@ -311,82 +314,84 @@ Default display formats live in `domain/dates` / `domain/money` (`DEFAULT_DATE_D
 | `useAccountNotesEntry` | `ui/accounts/useAccountNotesEntry.ts` | `{ hasNotes, openNotes }` ΓÇö ledger month / Recent **and** Cards card-detail header. Pair with `AccountNotesIconButton`. Do not fork a second sticky-note ring. |
 | `useBillTrackerNotesEntry` | `features/billTracker/ui/useBillTrackerNotesEntry.ts` | Same `{ hasNotes, openNotes }` for Cards **tracker** detail. Do not open SQLite in `app/cards/trackers/[trackerId]/index.tsx`. |
 | `useTransactionDetail` | `ui/hooks/useTransactionDetail.ts` | Txn + resolved master labels, running balances, `setIsReconciled` |
 | `useTransactionFormMasters` | `ui/hooks/useTransactionFormMasters.ts` | Masters + scopes + format prefs for form |
 | `useTransactionFormOptions` | `ui/components/useTransactionFormOptions.ts` | Select options, cashback accent, `moneyFlow` tint |
 | `useGuidedTransactionEntry` | `ui/hooks/useGuidedTransactionEntry.ts` | Guided blank/SMS open-request ids + calc |
 | `useReopenSheetAfterManageGear` | `ui/hooks/useReopenSheetAfterManageGear.ts` | Close overlay ΓåÆ push ΓåÆ Back reopens. Picker Manage gears **and** `AnalysisTransactionSheet` (pass `onReopen`; do not arm from report-line taps that skip the sheet) |
 | `useRemarkSuggestions` | `ui/hooks/useRemarkSuggestions.ts` | `string[]` past notes |
 | `buildTransactionSearchHref` | `ui/navigation/transactionSearchRoute.ts` | Link/ledger doorway into `/transactions/search` (same screen ΓÇö do not fork). Also `parseSearchRouteAccountIds` / `collectDraftTransactionAccountIds` |
 | `publishTransactionLinkPick` | `ui/navigation/transactionLinkPick.ts` | Link pick bridge back to form |
-| `useAnalysis` | `ui/analysis/useAnalysis.ts` | Analysis hub/report state + aggregations + setters |
+| `useAnalysis` | `ui/analysis/useAnalysis.ts` | Analysis hub/report state + aggregations + setters. **Hide archived** is a module session flag (default off = include); every Analysis route shares it. Load `listAccountsIncludingArchived` and filter with `filterAnalysisLinesHiddenArchived`. Do not add a SQLite column. Do not mix `listAccounts` (live) with unfiltered lines. Budget is unchanged. |
 | `useCalendarLandscapeLock` | `ui/analysis/useCalendarLandscapeLock.ts` | Uses `ui/orientation/screenOrientation.ts` (`lockLandscape` / `lockPortrait`). Missing native module = no-op. |
 | `useAnalysisTransactionSheet` | `ui/analysis/useAnalysisTransactionSheet.ts` | One drill sheet for hub + all-categories + report/calendar. Stores the **tap** (category / day / chip), not a frozen row list. Rebuilds from latest `useAnalysis` lines on reload (`analysisTransactionSheetQuery.ts`). Do not snapshot `transactions` in screen state. |
 | `useCardsHub` / `useCardsDetail` | `ui/cards/useCreditCardStatus.ts` | Cards hub list / one-card status |
 | `useCardStatementData` | `ui/cards/useCardStatementData.ts` | Statement cycle detail data |
-| `useCardPaymentReminderChrome` | `ui/cards/useCardPaymentReminderChrome.tsx` | `{ headerButton, dialog }` |
-| `useRecurringTemplate` | `ui/recurring/useRecurringTemplate.ts` | `{ userId, template, loading, error, reload }` |
-| `usePendingCatchUpCount` | `ui/recurring/usePendingCatchUpCount.ts` | `number` badge |
-| `createExclusiveActionLock` | `ui/recurring/exclusiveActionLock.ts` | Sync mutex for catch-up Accept/Cancel (not React state) |
+| `useCardPaymentReminderChrome` | `ui/cards/useCardPaymentReminderChrome.tsx` | `{ headerButton, dialog }`. Overlay Save is FormFooter `safeArea={false}` `onSave={onSave}` ΓÇö not homemade Buttons. |
+| `useRecurringTemplate` | `ui/recurring/useRecurringTemplate.ts` | `{ userId, template, loading, error, reload }`. Catch must not `setTemplate(null)`. |
+| `usePendingCatchUpCount` | `ui/recurring/usePendingCatchUpCount.ts` | `{ count, loadSucceeded }` ΓÇö 0 is not confirmed empty until a load succeeds. |
+| `settingsCatchUpDoorOpens` | `ui/recurring/pendingCatchUpPaint.ts` | Settings Recurring header opens catch-up unless a successful load said 0. |
+| `createExclusiveActionLock` | `ui/components/exclusiveActionLock.ts` | Sync mutex for Save / Accept / Confirm / **inbox Add navigate** (not React state). Used by FormFooter, MasterEditorModal, WarningDialog confirm, catch-up, Excel commit, `smsInboxAddNavigate` (held until SMS New unmounts). Do not invent a second lock. |
 | `useSmsRescan` | `ui/sms/useSmsRescan.ts` | Soft/hard rescan chooser + confirm |
 | `useSmsHelperPermissionsChrome` | `ui/sms/useSmsHelperPermissionsChrome.tsx` | `{ headerButton, dialog }` OS permissions |
 | `useSmsHelperFeatureChrome` | `ui/sms/useSmsHelperFeatureChrome.tsx` | `{ headerButton, dialog }` feature toggles |
-| `useMasterScopeGate` | `ui/masters/useMasterScopeGate.ts` | `{ loading, scope, needsAccountPicker, error }` |
+| `useMasterScopeGate` | `ui/masters/useMasterScopeGate.ts` | `{ loading, scope, needsAccountPicker, error, hasPainted, reload }`. Default `'global'` is not a successful load. |
 | `useOptionalAccountIdParam` | `ui/masters/useOptionalAccountIdParam.ts` | `string \| undefined` from route |
 | `useMasterEmojiPicker` | `ui/emoji/useMasterEmojiPicker.ts` | `string[]` recent/preset emojis |
-| `useProfileSettingScreen` | `ui/hooks/useProfileSettingScreen.tsx` | Profile pref load/save (`saveOptimistic`, `runWrite`) + `ProfileSettingLoadGate` |
+| `useProfileSettingScreen` | `ui/hooks/useProfileSettingScreen.tsx` | Profile pref load/save (`saveOptimistic`, `runWrite`) + `ProfileSettingLoadGate`. Spinner only before first successful paint; refresh fail keeps pickers (`loadFailed` only when never painted). |
 | `useManageSortableList` | `ui/hooks/useManageSortableList.ts` | `{ rows, load, onDragEnd, runAz, busy, ΓÇª }` |
 | `useReorderWriteChain` | `ui/hooks/useReorderWriteChain.ts` | `{ persistOrder, awaitPendingWrites }` |
 | `useSmsAutofillSeed` | `features/smsAutofill/ui/useSmsAutofillSeed.ts` | `{ suggestion, ready }` ΓÇö feature-only |
 | `useCountWarningConfirm` | `ui/attachments/useCountWarningConfirm.tsx` | Promise + WarningDialog. Zip import/overwrite wrap this ΓÇö do not copy a third. |
 
 ### 5.3 Domain modules (pure)
 
 | Folder | Purpose |
 |---|---|
 | `domain/branding` | `APP_NAME` / `APP_SHORT_NAME` (re-exported by `ui/branding`). No folder barrel. |
 | `domain/text` | `firstGrapheme` (`firstGrapheme.ts` ΓÇö **no barrel**). Emoji / letter-icon truncation. |
-| `domain/money` | Minor units, formats, running balance, calculator, reporting/home flow. Home line/totals: `homePeriodTypes.ts`. |
-| `domain/dates` | ISO dates, home/analysis periods, statement windows, payment grace, transaction time. Last-txn: `formatLastTxnIsoForDisplay` (weekday). Everyday ranges: `formatIsoRangeForDisplay` (no weekday ΓÇö both ends **`to`**, open start **`From`**, open end **`Until`**; Search chips / ledger Recent). Analysis period `range` + window navigator also join with **`to`** (`buildAnalysisWindow` / `formatAnalysisWindowRange`). Compact period **labels** may stay `1 AugΓÇô3 Aug`. Card/tracker form live helpers: `statementPeriodLiveLabel` + `paymentDueFromGraceLabel` (Settings `DateDisplayFormat`, no weekday ΓÇö do not hardcode `d MMM yyyy`). FieldLabel hints: `BILLING_CYCLE_DAY_HINT` / `PAYMENT_GRACE_PERIOD_HINT`. Chrome: `CycleLiveHint`. Period e.g. dates use `previousStatementCloseIso`, not close-minus-one-month. Settings date-format on Analysis titles is still later work. |
+| `domain/money` | Minor units, formats, running balance, calculator, reporting/home flow. Home line/totals: `homePeriodTypes.ts`. Integer **counts** (not money): `formatGroupedCount` ΓÇö same Settings grouping as amounts, never decimals. Do not `toLocaleString('en-IN')` for counts. |
+| `domain/dates` | ISO dates, home/analysis periods, statement windows, payment grace, transaction time. Home windows: `resolveHomePeriodWindow` only (no `homePeriodRange` wrapper). **FY chunks:** `fyChunkRange` / `fyChunkIndex` / `formatFyChunkLabel` (`fyChunk.ts`) ΓÇö Analysis Quarter **and** Budget Quarter / Half-year. Tests lock April Q2 = 1 JulΓÇô30 Sep. `fyStartYearFromYearMonth` / `fyStartYearFromParts` is the only FY-start-year rule. Do not inline `calMonth >= fyMonth` or a second quarter window. Last-txn: `formatLastTxnIsoForDisplay` (weekday). Everyday ranges: `formatIsoRangeForDisplay` (no weekday ΓÇö both ends **`to`**, open start **`From`**, open end **`Until`**; Search chips / ledger Recent). Analysis period `range` + window navigator also join with **`to`** (`buildAnalysisWindow` / `formatAnalysisWindowRange`). Compact period **labels** may stay `1 AugΓÇô3 Aug`. Card/tracker form live helpers: `statementPeriodLiveLabel` + `paymentDueFromGraceLabel` (Settings `DateDisplayFormat`, no weekday ΓÇö do not hardcode `d MMM yyyy`). FieldLabel hints: `BILLING_CYCLE_DAY_HINT` / `PAYMENT_GRACE_PERIOD_HINT`. Chrome: `CycleLiveHint`. Period e.g. dates use `previousStatementCloseIso`, not close-minus-one-month. Settings date-format on Analysis titles is still later work. |
 | `domain/masters` | Scope, Others guards, emoji normalize, letter icon, investment category flag |
 | `domain/listOrder` | Dense sort + alphabetical plan |
 | `domain/transactions` | Type allowlist + validation, search/link/copy, global list presentation, note suggestions. Category **matrix** lives in `domain/analysis`, not here. |
 | `domain/sms` | Parse, fingerprint, keyword gate, sync window, inbox parse-filter/search/scope; **amount = `extractAmountMinor`** in `extractAmount.ts` ΓÇö first currency helper, then closest number in ┬▒24 (equal distance ΓåÆ after the helper). Not `no.` / A/c, not later Avl Bal. If the window is empty but a currency marker exists, largest number in the body. |
 | `domain/creditCardStatus` | `buildCreditCardStatus` FIFO/CF (no SQLite) + payment-reminder planning (`paymentReminder.ts`) |
-| `domain/analysis` | Period grains + aggregation + calendar Type/Cash-flow view (`calendarView.ts`) + investment report. Type chip allowlist is `ANALYSIS_FLOWS` in `lines.ts` (includes **`all`** = no type filter; category matrix still drops transfers). |
-| `domain/recurring` | Patterns, catch-up candidates (cap 24), template validate. `collectPostedDates` merges txn dates + `lastPostedDate`. `nextDueAfterResolve` ignores stale remaining that is already posted/skipped; empty remaining advances from the latest posted/skipped date. Listing excludes `postedDates`. |
+| `domain/analysis` | Period grains + aggregation + calendar Type/Cash-flow view (`calendarView.ts`) + investment report. **Quarter** windows come from `domain/dates` `fyChunkRange` (not a local formula). Type chip allowlist is `ANALYSIS_FLOWS` in `lines.ts` (includes **`all`** = no type filter; category matrix still drops transfers). Hide archived: `filterAnalysisLinesHiddenArchived`. Hub list is `hubCategoryRowsFromMatrix` only (no `buildTopChanges` / `buildTopCategoryRankings`). Cashback returns the full row list; UI pages it. |
+| `domain/recurring` | Patterns, catch-up candidates (cap 24), template validate. `collectPostedDates` merges txn dates + `lastPostedDate`. `nextDueAfterResolve` ignores stale remaining that is already posted/skipped; empty remaining advances from the latest posted/skipped date. Listing excludes `postedDates`. Template Save pointer is `nextDueAfterTemplateSave` (new calendar from current `next_due`; not `nextOccurrenceAfter(lastPostedDate)`). |
 | `domain/attachments` | Limits, draft **types**, filename rename, bytes, zip restore, missing-file, fullscreen chrome. Disk presence mapping is UI (`toAttachmentDraftItems`). |
 | `domain/accountNotes` | Notes pad rules |
 | `domain/accounts` | Group-by-type helpers + archive (`partitionAccountsByArchived`, `ARCHIVED_ACCOUNT_CLOSED_MESSAGE`) |
 | `domain/tags` | Tag label (`#` UI vs bare DB) |
 | `domain/pin` | PIN format / grace / lock helpers |
 | `domain/freemium` | Create-allowance stubs |
 
 ### 5.4 Storage public API (`@/storage/local`)
 
 Prefer the barrel. Families (not every overload):
 
 | Area | Main exports |
 |---|---|
 | DB | `openAppDatabase`, `initializeLocalDatabase`, `runDbWrite`, `withDbTransaction`, `applySchema` |
 | Accounts / types | `listAccounts` (live only) / `listAccountsIncludingArchived` / `create/update/delete/reorder*`, `getAccountDeleteImpact`, `isCreditCardType`. `updateAccount({ isArchived: true })` pauses recurring templates on that account. |
 | Profile / PIN | `getUserProfile`, `updateCurrency|Date*|Amount*|Fy*|HomePeriod|ΓÇª`, `setAppPin` / `verifyAppPin` / `clearAppPin` |
-| Masters | categories, subs, modes, tags, payees, cashbackRates CRUD + AΓåÆZ; `getMasterScopeMap`, `convertMasterScope` |
-| Transactions | `create/update/deleteTransaction`, ledger/home/search/global recent, reconcile, link search |
-| Paint | Home / Cards / global recent: `read/write/invalidate*PaintCache`. Ledger session: `read/write/invalidateAccountLedgerMemoryCache` + `read/writeAccountLedgerPresentationCache`. `invalidatePaintsForAccounts(userId, ids, kind?)` (`ledger` default, `accounts` from account CRUD), `invalidatePaintsForAttachmentChange`, `clearAllPaints`, `subscribeAccountBooksInvalidation` (not attachments), `getPaintEpoch` / `bumpPaintEpoch` |
-| SMS helper | fingerprints, keywords, sync watermark, feature toggles |
+| Masters | categories, subs, modes, tags, payees, cashbackRates CRUD + AΓåÆZ; `getMasterScopeMap`, `convertMasterScope` (calls `clearAllPaints()` after a successful rewrite) |
+| Transactions | `create/update/deleteTransaction`, `detachSmsFromTransaction` (storage + `runDbWrite`; not a raw `application/` UPDATE), ledger/home/search/global recent, reconcile, link search |
+| Paint | Home / Cards / global recent: `read/write/invalidate*PaintCache`. Ledger session: `read/write/invalidateAccountLedgerMemoryCache` + `read/writeAccountLedgerPresentationCache`. `invalidatePaintsForAccounts(userId, ids, kind?)` (`ledger` default, `accounts` from account CRUD), `invalidatePaintsForAttachmentChange`, `clearAllPaints` (wipe / restore / Excel / **`convertMasterScope`**), `subscribeAccountBooksInvalidation` (not attachments), `getPaintEpoch` / `bumpPaintEpoch` |
+| SMS helper | fingerprints, keywords, sync watermark, feature toggles ΓÇö those writes go through `runDbWrite`. Helpers used *inside* an existing account/txn write (`clearSmsFingerprintsForTransaction`, **`upsertSmsFingerprintAddedInWrite`**) stay unwrapped so the queue cannot deadlock. SMS Add Save (`saveSmsTransaction`) passes `smsFingerprint` into `createTransaction` so expense + ΓÇ£usedΓÇ¥ share one `withDbTransaction`. |
 | Cards | `loadCreditCardStatusList`, `loadCreditCardStatusForAccount`, statement context |
 | Attachments / notes | CRUD + temp promote; account note body/attachments |
 | Recurring | templates CRUD (`recurringTemplates`) including `tagIds` via `recurring_template_tags`; catch-up list/accept/cancel (`recurringCatchUp`) copies those tags onto the post; Accept idempotent on template + scheduled date |
 | Analysis lines | `listAnalysisLines` |
 | Freemium stubs | `getTransactionCreateAllowance`, `getAttachmentMutatePlanTier` |
 | Wipe | `wipeAllLocalUserData` |
+| Shared internals | `sqliteErrors` (`isUniqueConstraintError`, `userFacingErrorMessage`), `denseSortUpdate` (`buildDenseSortOrderUpdate`), `normalizeOptionalText`, `normalizeMasterIcon`, `masterListWhere`, `masterLookups`, `ids` (`newId`/`nowIso`), `paintLoadTiming`. Prefer these over a new copy. |
 
 ### 5.5 Application / capture / importExport entry points
 
 | Module | Public seams |
 |---|---|
 | `application/sms` | Barrel `application/sms/index.ts`: `processLiveSms`, `runCatchUpSync`, `runFullRescan`, `saveSmsTransaction`, `buildSmsTransactionSeed`, parse context, plus `buildSmsAddHandoff` / detach / fingerprint helpers |
 | `application/cards` | **No barrel** ΓÇö deep-import `syncCardPaymentReminderSchedule.ts`, `statementHorizonSyncGate.ts`, `coalescedAsyncRunner.ts`. Seams: `syncCardPaymentReminderSchedule(scope?)`, `resolveCardPaymentReminderSyncScope`, `needsStatementHorizonSync` / `markStatementHorizonSynced` / `resetStatementHorizonSync` (full books replace), `createCoalescedAsyncRunner` |
 | `capture` | `check/request/recheckSmsReadPermission`, `openSmsSystemSettings`, notification + battery helpers, `subscribeToIncomingSms`, `readDeviceSmsInbox`, `isSmsFeatureAvailable` |
 | `importExport/excel` | `validateImport` ΓåÆ `commitImport`; masters validate/commit; `buildExportWorkbook` / template. Include masters ON also writes export-only **Accounts** (notes + attachment names), **Bill Trackers**, **Recurring**, **Budgets**. Import and the download template ignore those sheets. |
 | `importExport/fullBackup` | serialize / parse / `commitRestore` / `orderRowsForInsert` (budget parents before leftover slices) / `refreshLiveChromeAfterRestore` / `findBackupIntegrityProblem` (`.embackup`; `budgets` + `bill_tracker*` silent cargo; pre-v28 files wipe live budgets; pre-v29 files wipe live trackers). Summary attachment counts include txn + account-note + tracker-note rows. |
@@ -413,82 +418,148 @@ Prefer the barrel. Families (not every overload):
 
 ### Money & schema invariants
 
 - Money = integer **minor units** only. `SCHEMA_VERSION` is schema truth.
 - Never invent float balances or hand-edit DDL from screens.
 
 ### Hard AI hazards (do not ΓÇ£simplifyΓÇ¥)
 
 | Hazard | Wrong move | Right move |
 |--------|------------|------------|
-| Stale Home / ledger / Cards | Second cache or skip invalidation | Existing paint caches + `invalidatePaints*` only |
+| Stale Home / ledger / Cards | Second cache or skip invalidation | Existing paint caches + `invalidatePaints*` only. **`convertMasterScope` must `clearAllPaints()`** ΓÇö do not invent a second cache. |
 | Wrong balances | Re-sum in a screen | `domain/money` + storage ledger / home APIs |
 | Date bugs | `new Date(userString)` product parse | `domain/dates` |
+| Analysis / Budget Quarter | A second FY-chunk formula (1ΓÇô12 month used as 0ΓÇô11) | `fyChunkRange` / `fyChunkIndex` in `domain/dates`. Tests assert April Q2 = 1 JulΓÇô30 Sep. Budget Half-year uses chunk size 6. Do not add another quarter helper. |
+| Analysis archived vs live list | `listAccounts` (live only) on the chip/report while totals still include archived lines | One Hide archived flag (default off = include). Load `listAccountsIncludingArchived` + `filterAnalysisLinesHiddenArchived`. Session flag in `useAnalysis` (all Analysis routes). Do not add a SQLite column. Budget stays unfiltered. |
 | SMS parse | Regex in a card / route | `domain/sms` ΓåÆ `application/sms` ΓåÆ `capture` |
 | SMS amount | Leftmost in window, or closest to a later helper | **`extractAmountMinor`** in `extractAmount.ts` ΓÇö first currency chip + closest number in ┬▒24 (equal distance ΓåÆ after the helper) |
 | Live SMS tray after prebuild | Manifest-only `SmsLive*` without Kotlin sources | Plugin must **write** `SmsLiveReceiver` + `SmsLiveTaskService`; `npm run verify:android-sms` |
 | Tray still shows Expo logo | Edit `app.json` / plugin only and claim fixed | Icons are **APK resources**. Need small + large drawables + meta-data, then **rebuild + uninstall/reinstall**. Metro reload never changes tray icons. |
 | Analysis crash `Cannot find native module 'ExpoScreenOrientation'` | `import` / `require('expo-screen-orientation')` (Metro reports first failed require as fatal; try/catch cannot catch it) | `requireOptionalNativeModule` in `ui/orientation/screenOrientation.ts`. Overlay still opens. |
 | Calendar button does not rotate the phone | `app.json` `"orientation": "portrait"` (iOS Info.plist has no landscape) or Metro reload after adding the package | `"orientation": "default"` + lock portrait at launch + lock landscape before the wide view. Then **native rebuild + reinstall**. |
 | Manage UI | New Sortable from scratch | `useManageSortableList` / `SimpleMasterManageScreen` |
 | Android crash | `Modal` under keyboard scroll | `OverlayHost` / `CenteredOverlay` |
 | `Error measuring text field` | Form KASV measuring search TextInput under stack | Descendant-only scroll in `KeyboardAwareScroll`; `Keyboard.dismiss` before link push |
 | God-file edit | Mid-file rewrite | Read full module or split with same exports + tests |
 | Recurring catch-up third txn | Advance `next_due` only from the row just tapped, or rely on React `busyKey` | `nextDueAfterResolve` + `postedDates` listing + idempotent Accept; `createExclusiveActionLock` on the catch-up screen |
+| Recurring template Save hides unpaid catch-up | `nextOccurrenceAfter(lastPostedDate)` on template update | `nextDueAfterTemplateSave` (listing under the new calendar from current `next_due`). Amount/name/tags keep a still-valid earlier date. Do not jump from last-posted alone. |
+| Refresh fail hides last list | `error ? LoadErrorState` while rows exist | `listRefreshPaint` ΓÇö full-screen only when nothing to show. Consumers: Settings Accounts, Transactions tab, All attachments, Excel export, Create backup, Attachments backup counts, Analysis, Budget, Cards hub/detail/cycle log, Recurring list/catch-up/template, SMS Helper/Autofill, Settings hub, Master scope, manage lists, Display prefs, App PIN. Catch: `setError` only. Do not invent a second paint cache. |
 | Filter sheet 2ΓÇô3s / no animation | Let `useEffect` flip `sheetLayoutReady` after first paint, or fire a short (~120ms) IME fallback that paints the card while the keyboard is still sliding | Decide ready in the same render as `visible` (`sheetLayoutReadyOnOpen`); blur search before open; hold **backdrop + card** until IME hide (fallback = `motionDuration.sheet`); Cancel/Apply via `CenteredOverlay` `footer` |
 | SMS tray tap opens Home | `router.push` from listener/consume, or 600ms + cancel on remount | Queue in `smsNotificationTap.ts`; open only from `useSmsNotificationTapOpen` when `inboxReady` |
+| SMS Save leaves inbox still offering Add | `createTransaction` then a second queued fingerprint write | `saveSmsTransaction` passes `smsFingerprint` into `createTransaction` (same `withDbTransaction` + unqueued `upsertSmsFingerprintAddedInWrite`). Nested `runDbWrite` deadlocks. |
+| Inbox Dismiss hides a card that never saved | Optimistic slide with no error handler | Failed `upsertSmsFingerprintCancelled` restores the card and sets `syncError`. No Dismiss confirm. |
 | `(tabs)` removed natively but not from JS | `router.push` to a tab (`/budget`, `/(tabs)/cards`) from inside tabs | `navigateToTab` (`ui/navigation/navigateToTab.ts`). `push` stacks a second `(tabs)` on the root native stack. Root `(tabs)` screen: `gestureEnabled: false`. |
 | Attachments zip ΓÇ£no matching recordsΓÇ¥ after full restore | Exact UUID only; `zip.file('manifest.json')` at zip root; `application/zip` picker only | Restore `.embackup` first (records must exist). `planZipRestore` last-segment id + unique filename/size fallback. `findZipManifestFile` for wrapping-folder zips. Picker: zip / x-zip-compressed / octet-stream. |
 | Attachment rename moves/copies the file | Rewrite `storage_key` or change the extension | UPDATE `original_filename` only via `applyAttachmentRename` (stem; keep extension). Disk stays `attachments/{uuid}`. Zip rematch is still id-first. Use `parsedAttachmentFilename` for both table UPDATEs. |
 | Share/Open attachment looks like a bin / UUID | Pass `attachments/{uuid}` (no extension) to Sharing / VIEW | Copy to cache via `copyAttachmentForSystemShare` using `shareHandoffFilename`. Do not rename the stored file. |
 | Search: pick A + B then B.1 hides all of A | Global AND on `subcategoryIds` | Per-parent: `categoryIdsNarrowedBySubcategories` + parent map into `matchesTransactionSearch`. Un-narrowed selected categories stay whole. |
 | Time AM/PM empty / laggy wheel | `withDecay` + `rubberBandEffect` on 2 rows, or `runOnJS` every index | `finiteWheelSnapOffset` + settle-only emit. Hours/minutes keep decay + loop. |
 | Metro require-cycle WARN | File A imports B and B imports A | Shared types/empty factories in a third file (`homePeriodTypes.ts`). Cycles can leave exports undefined at load. |
 | Dev + release both on the phone | Set `app.json` `android.package` to `.dev`, or set `applicationId` inside `buildTypes.release` | Plugin `withAndroidDevVariant.js` only: `defaultConfig` stays `com.expensemanager.app`; debug `applicationIdSuffix ".dev"`. AGP 8 rejects `applicationId` on BuildType (`assembleRelease` fails). Kotlin/SMS stay `com.expensemanager.app.sms`. Rebuild + reinstall. |
 | `No development build (com.expensemanager.app)` after `expo run:android` | Expo CLI reads `defaultConfig.applicationId` (release) after installing the `.dev` APK | `npm run android` ΓåÆ `scripts/run-android-dev.js` (`--app-id` from `androidDevVariantIds.js`). Do not change `app.json` `android.package`. Open **WM$G - Dev**, not the release icon. |
 
 ### Known maintainability debt (do not big-bang rewrite)
 
-Tracked plan: `docs/superpowers/plans/2026-08-09-clean-maintainable-fixes.md`. Living audit: `docs/AI-MAINTAINABILITY-AUDIT.md`. LedgerΓåöcode inventory: `docs/AI-LEDGER-SYNC-AUDIT.md`. Near-duplicate map: `docs/NEAR-DUPLICATE-LOGIC-AUDIT.md` ΓÇö **document only; owner: do not implement a cleanup pass.**
+Tracked plan: `docs/superpowers/plans/2026-08-09-clean-maintainable-fixes.md`. Living audit: `docs/AI-MAINTAINABILITY-AUDIT.md`. LedgerΓåöcode inventory: `docs/AI-LEDGER-SYNC-AUDIT.md`. Near-duplicate map: `docs/NEAR-DUPLICATE-LOGIC-AUDIT.md` ΓÇö **lookalike merge still document only.** Unused leftovers in ┬º4.3 were deleted 2026-08-28.
 
 | Debt | Sev | Status |
 |------|-----|--------|
 | Paint / money / SMS agent hazards | P0 process | Γ£à Phase 0 closed 2026-08-09 ΓÇö Ledger + AGENTS hazards; typecheck + 1276 tests green |
-| Near-duplicate helpers (clamp, Excel unwrap, paint error strings, ΓÇª) | P2 | Catalogued 2026-08-18. **Do not schedule a merge pass.** Fold a listed pair only when already editing that file. Do not merge ┬º5 false positives (money sign, SMS keywords, paint caches, byte formatters). |
+| Near-duplicate helpers (clamp, Excel unwrap, paint error strings, ΓÇª) | P2 | Catalogued 2026-08-18. Unused aliases deleted 2026-08-28. **Do not schedule a lookalike merge pass.** Fold a listed pair only when already editing that file. Do not merge ┬º5 false positives (money sign, SMS keywords, paint caches, byte formatters). |
 | Manage-list forks (accounts / categories / subs / account-types) | P1 | Fix when next editing those screens |
 | Thick routes (search, catch-up, excel-import, new txn) | P1 | Extract to `ui/*` hosts when next editing |
 | God files (`masterScopeConversion`, `RecurringTemplateForm`, AnalysisMatrix, ΓÇª) | P1 | Split only when touching; preserve exports |
 | Stray hex outside `tokens.ts` | P2 | Fold in when touching those files |
 | `DataModeContext` React under `storage/mode` | P2 | Acceptable; donΓÇÖt relocate casually |
 | Giant form unit-test gaps | P2 | Add tests when splitting forms |
 
 **Do not:** rewrite the app, remove paint caches, invent Zustand, or copy `features/*` layout for core ledger.
 
 ### Project Rules
 
 1. **Testing:** Non-trivial logic ΓåÆ tests (`npm test`) + `npm run typecheck`.
 2. **Refactoring:** Smallest safe change; no drive-by restyles. Prefer opportunistic splits over rewrites.
 3. **Dependencies:** Reuse installed libs first. Stack = this Ledger ┬º2, not skill Vite stub.
 4. **UI/UX:** Sibling screens + tokens only ΓÇö no new hex.
 5. **Errors:** Expo Router `ErrorBoundary`; notices via `WarningDialog` / `useNoticeDialog`.
 6. **Organization:** Rules in `domain`/`storage`; screens thin.
 7. **God files:** Extra care ΓÇö see debt table + `AGENTS.md` ┬º6.
 8. **No duplication:** Search Ledger + codebase before new hooks/utils/components. Extend SimpleMaster / manage hooks instead of a fifth manage fork.
-9. **Prototypes:** `prototype/**` Γëá production visual source of truth.
+9. **Prototypes:** Do not treat HTML mockups or a restored `prototype/**` folder as production visual source of truth. Phone UI is `docs/UI.md` + tokens + shipped screens.
 10. **Motion:** Three languages only ΓÇö fade / push / sheet via `ui/motion`.
 
 ---
 
 ## 7. AI MODIFICATION LOG
 
 > Record **ONLY significant changes** that future AI sessions need to know. Later rows supersede earlier ones ΓÇö do not treat an old impact line as current law.
 
+### 2026-08-28 ΓÇö Overlay footers + Settings hops + sheet pads
+
+- **Changed:** Home custom-range Cancel/Apply, Tags **Done**, and SMS Helper Grant / Open settings sit in `CenteredOverlay` `footer` (same family as Search Filters / Analysis custom range). Settings hub hops use `pushSettingsScreen`. Select / Tags / Filters import `selectSheetStyles.sheet`. Categories + Subcategories kind chips are `FilterChipStrip` (`kindFilterChips.ts`); kind tap does not `setLoading(true)`.
+- **Reason:** Audit M12-01 / M12-04 / M12-07 / M11-05 / M11-06.
+- **Impact:** Do not put overlay CTAs in the scrolling body. Do not copy a local 12px sheet pad. Do not `router.push` a Settings href from the hub. Do not fold Categories into SimpleMaster. MasterEditorModal 16-all-around stays. Filter `sheetLayoutReadyOnOpen` is unchanged. Root ErrorBoundary (M12-03) is still Expo default.
+
+### 2026-08-28 ΓÇö Analysis Hide archived + honesty
+
+- **Changed:** Analysis **Hide archived accounts** (default off = include) is a session flag shared by every Analysis route. Loads include archived pots; hide filters lines and pots together. Custom / 1-period Top categories hides ΓÇ£vs priorΓÇ¥. Cashback list pages with Load next. Calendar month resyncs when the profile FY first loads. Unused hub ranking helpers deleted.
+- **Reason:** Audit M5-04 / M5-01 / M5-03 / M5-07 / M5-06.
+- **Impact:** Do not mix `listAccounts` (live) with unfiltered analysis lines. Do not add a SQLite hide column. Do not add a Budget toggle. Do not put Transfers on the gallery. Do not add another FY-quarter helper.
+
+### 2026-08-28 ΓÇö SMS one-save + Dismiss restore
+
+- **Changed:** `saveSmsTransaction` passes `smsFingerprint` into `createTransaction` so the expense and ΓÇ£usedΓÇ¥ mark share one `runDbWrite` / `withDbTransaction`. Unqueued `upsertSmsFingerprintAddedInWrite` runs inside that write. Inbox Dismiss still slides away first; a failed hide write restores the card and sets `syncError`.
+- **Reason:** Audit M9-01 (two writes could split) / M9-05 (failed Dismiss left the card gone with no error).
+- **Impact:** Do not call queued `upsertSmsFingerprintAdded` after `createTransaction` (nested `runDbWrite` deadlocks). Do not add a Dismiss confirm. Amount parse is unchanged.
+
+### 2026-08-28 ΓÇö Disk / wipe / write-queue hygiene
+
+- **Changed:** Account delete purges transaction receipt files (notes already did). Tracker delete purges note photos after SQLite. `convertMasterScope` calls `clearAllPaints()`. Forgot-PIN wipe resets group-by-type + card-reminder columns and drops the duplicate wipe-table name. SMS detach and smsHelper entry writes use `runDbWrite`.
+- **Reason:** Audit M1-01 / M7-03 / M1-02 / M1-03 / M1-04 / M1-06.
+- **Impact:** Do not purge files before SQLite succeeds. Do not invent a second paint cache. Do not wrap `clearSmsFingerprintsForTransaction` in a nested `runDbWrite` (deadlock).
+
+### 2026-08-28 ΓÇö Reminder FormFooter + inbox Add navigate lock
+
+- **Changed:** Card-payment-reminder overlay Save is FormFooter (`safeArea={false}`, `onSave={onSave}`). Inbox Add holds `createExclusiveActionLock` in `smsInboxAddNavigate` until SMS New unmounts (one `router.push`).
+- **Reason:** Homemade reminder Buttons skipped the shared Save lock (M12-02). Double-tap inbox Add stacked two New screens (M9-02).
+- **Impact:** Do not add a reminder-only mutex or a second FormFooter lock on the inbox card. SMS Add Save still `back()`.
+
+### 2026-08-28 ΓÇö Storage shared internals listed in ┬º5.4
+
+- **Changed:** ┬º5.4 now names helpers that already exist: `sqliteErrors`, `denseSortUpdate`, `normalizeOptionalText`, `normalizeMasterIcon`, `masterListWhere`, `masterLookups`, `ids`, `paintLoadTiming`.
+- **Reason:** Docs-only audit ticket 01 (M1-05). A future session that missed these would copy them.
+- **Impact:** Do not invent a second unique-constraint helper, dense-sort UPDATE, optional-text/icon normalizer, scoped-list WHERE, batch name map, id/timestamp, or paint-load timer. No new files.
+
+### 2026-08-28 ΓÇö Template Save pointer follows the new calendar (M8-01)
+
+- **Changed:** `updateRecurringTemplate` sets `next_due` via `nextDueAfterTemplateSave` (catch-up listing under the saved pattern, from current `next_due`, posted/skip excluded). Posted occurrence dates for one template live in `listPostedOccurrenceDatesForTemplate`.
+- **Reason:** After later-first Accept, amount/name/tag Save used `nextOccurrenceAfter(lastPostedDate)` and dropped an earlier unpaid date (Γ¥ô Q3 Option A).
+- **Impact:** Do not jump `next_due` from last-posted alone. Walk from current `next_due`, not `start_date`. Accept/Cancel stay on `nextDueAfterResolve`. Do not rewrite posted occurrence transactions.
+
+### 2026-08-28 ΓÇö Unused leftovers only (no lookalike merge)
+
+- **Changed:** Deleted unused aliases (`cashflowListLineMinor`, `cashflowTransferNeutral`, scope converters, `reportingLineMatchesFlow`, `emptyAnalysisTotals`), unused `listLastTransactionDates`, catch-up re-export `ui/recurring/exclusiveActionLock.ts` (callers use `ui/components/exclusiveActionLock.ts`), and the `prototype/**` sketch folder (never imported by the phone app). Removed `prototype:cc-status` script.
+- **Reason:** Owner asked which files are required; then asked to drop only proven unused leftovers.
+- **Impact:** Do not restore those aliases. Do not merge lookalike money/date/SMS helpers from `docs/NEAR-DUPLICATE-LOGIC-AUDIT.md`. Do not use old prototype HTML as visual source.
+
+### 2026-08-28 ΓÇö Exclusive Save lock on shared chrome
+
+- **Changed:** `createExclusiveActionLock` lives in `ui/components/exclusiveActionLock.ts`. FormFooter, MasterEditorModal, and WarningDialog confirm hold the lock until the async Save/Confirm settles. Catch-up row Accept keeps its own lock. Budget `assertWrite` runs inside `runDbWrite`. Excel Confirm import wraps `runCommit`.
+- **Reason:** Double-tap Save could insert two rows (txn / budget / tracker payment) before React `saving` painted.
+- **Impact:** Pass `onSave={handleSubmit}` (the promise), not `() => void handleSubmit()`. Do not add a second mutex.
+
+### 2026-08-28 ΓÇö Counts follow Settings grouping (no decimals)
+
+- **Changed:** `formatGroupedCount` moved to `domain/money` (`groupIntegerDigits`). Count wells / search caption / SMS inbox match count take profile `amountDisplayFormat`. Never decimals; `integer` format = no commas.
+- **Reason:** Owner closed audit Γ¥ô Q1 as Option A (M2-02).
+- **Impact:** Do not `toLocaleString('en-IN')` for counts. Pass `amountDisplayFormat` into `CountCell` / `CountSplitCard`. Excel export/import local count wells are still ungrouped ΓÇö do not swap their chrome.
+
 ### 2026-08-26 ΓÇö Alpha-ladder collapse (Option B); color palette trimmed
 
 - **Changed:** Twelve over-segmented **generic alpha-rung** tokens removed from `ui/theme/tokens.ts` and merged into their nearest surviving neighbour across 24 production files: `primaryA10ΓåÆprimaryA08`, `primaryA16ΓåÆprimaryA14`, `primaryA42ΓåÆprimaryA40`, `whiteA03/04/06ΓåÆwhiteA05`, `whiteA10ΓåÆwhiteA08`, `whiteA38ΓåÆwhiteA40`, `dangerA18ΓåÆdangerA14`, `dangerA42ΓåÆdangerA40`, `veilA15/20ΓåÆveilA18`. Rule: collapse rungs Γëñ0.04 apart at low alpha (<0.20) or Γëñ0.02ΓÇô0.03 mid; **role-named tokens kept** (`primarySoft`/`primaryGlow`/`btnPrimaryBorder`/`accentBlue`/`accentBlueSoft`, `stroke`/`strokeStrong`/`fieldBorder`, all `switch*`, `onPrimaryLabel`, `moneyNeutral`, `dangerSoft`/`successSoft`, `btn*`, `dialog*`, `scrim*`/`surfaceVeil*`/`sheetDropdown*`, `calendar*Soft`, `dividerSoft`, `chip*FillOn`, `accent*Soft`, `warning*`, `originChip*`) so each named element stays independently re-themeable (same keep-role rule as the `primaryBright` merge).
 - **Reason:** Owner-approved Option B ΓÇö reduce over-segmented alpha ladders. Unlike the `primaryBright` merge (naming cleanup, no pixel change), this **does shift pixels** by Γëñ0.04 alpha on subtle fills/borders.
 - **Impact:** Unique color key names 148 ΓåÆ 136; distinct color values 147 ΓåÆ 135 (whole `tokens.ts`, measured via Node regex against git `7a56422` vs `1f91bf3`). Do not reintroduce the removed rung names. Full audit in `docs/COLOR-USAGE-AUDIT.md` ┬º7.2. On-device spot-check recommended for the lowest-alpha white fills (0.03/0.04 ΓåÆ 0.05) on Settings cards and 0.06 ΓåÆ 0.05 chip/pill fills.
 
 ### 2026-08-26 ΓÇö Debug APK is WM$G - Dev next to release
 
 - **Changed:** `plugins/withAndroidDevVariant.js` (in `app.json`) keeps `defaultConfig.applicationId` as `com.expensemanager.app` and adds debug `applicationIdSuffix ".dev"` + launcher **WM$G - Dev**. Ids SSOT: `plugins/androidDevVariantIds.js` (plugin + battery `capture/android/androidPackage.ts`). Release `assembleRelease` stays **WM$G** / `com.expensemanager.app`. AGP 8 forbids `applicationId` on `buildTypes`. SMS ProGuard keep is written by `smsLiveNativeSources` on prebuild (do not hand-edit gitignored `proguard-rules.pro` only). `verify:android-sms` asserts the release id, suffix, SMS sources, tray icons, and permissions.
 - **Reason:** Owner wants the Expo client and the release APK both installed, with SMS / notifications / battery working on the release APK.
diff --git a/docs/UI.md b/docs/UI.md
index bf64006..9943585 100644
--- a/docs/UI.md
+++ b/docs/UI.md
@@ -7,21 +7,21 @@
 **Inventory of screens / behaviour:** `docs/IMPLEMENTATION.md` (what exists; not a second design system).  
 **Last synced from code:** **2026-08-20** (every `Button` is the Create-backup Cancel chip: navy surface + hue border, no solid fill)
 
 ---
 
 ## 0. How to implement UI in this repo
 
 1. Open a **sibling shipped screen** and copy structure (Settings row, manage list, form, ledger card, Excel hub card, Cards cycle, Analysis report).  
 2. Import colors / type / space / radii / `iconSize` from `@/ui/theme/tokens` ΓÇö do **not** invent hex values or magic glyph sizes.  
 3. Reuse primitives below ΓÇö do **not** create parallel buttons, fields, dialogs, empty cards, or Settings rows.  
-4. Prototypes (`prototype/**`) = **product flow and content only** ΓÇö **not** a license to restyle. Match tokens + shipped components.  
+4. Do not treat HTML mockups or a restored `prototype/**` folder as a license to restyle. Match tokens + shipped components.  
 5. Marketing extract `PRD/PRD.md` ┬º31 = inspiration; Phase A does **not** use Jokker/Matter or 112px heroes.  
 6. Prefer **libraries** for gestures, pickers, calendars, zip/image/PDF (see ┬º13) ΓÇö do not hand-roll engines when a maintained package fits.  
 7. Change **only what the feature needs**. Do not drive-by restyle unrelated screens.
 
 ---
 
 ## 1. Brand & product chrome
 
 | Item | Value / rule |
 |------|----------------|
@@ -56,21 +56,21 @@ Do **not** add strong radial page glows or light themes.
 |-------|-----|-----|
 | `textPrimary` | `#f0f4fa` | Titles, primary values |
 | `textSoft` | `#c5d0e0` | Subtitles / secondary body |
 | `textMuted` | `#7f8ba4` | Placeholders, captions, transfer solid |
 | `textSecondary` | `#6d82a0` | Lower emphasis |
 
 ### 2.3 Action & strokes
 
 | Token | Value | Use |
 |-------|-------|-----|
-| `primary` | `#1c6cff` | Primary CTA fill, links, glow/ring accents. The only everyday action blue (audit #20 ΓÇö `primaryBright` was merged into `primary` 2026-08-26). |
+| `primary` | `#1c6cff` | Primary CTA fill, links, glow/ring accents. The only everyday action blue (audit #20 ΓÇö `primaryBright` was merged into `primary` 2026-08-26). Role names `accentBlue` and `switchGlyphOn` **alias** this hex; glows / `primaryA*` / Settings Data border **derive** from it (`rgbaFromHex` in `tokens.ts`). |
 | `primarySoft` | `rgba(28, 108, 255, 0.18)` | Soft wells (incl. `ViewOnlyHintStrip`) |
 | `primaryGlow` | `rgba(28, 108, 255, 0.35)` | Glow |
 | `stroke` | `rgba(255,255,255,0.07)` | Hairlines |
 | `strokeStrong` | `rgba(255,255,255,0.12)` | Stronger edges |
 | `fieldBorder` | `rgba(255,255,255,0.26)` | Form field outlines (brighter than stroke) |
 | `reconciledMark` | `#157a3d` | Reconciled tick fill (Home last-txn + ledger kind row) |
 
 Android tray accent `#00B4FF` is **OS tint** (SMS + card reminders), not in-app chrome.
 
 ### 2.4 Money polarity (one scheme app-wide)
@@ -113,36 +113,36 @@ Caution strips still use the Bg wells:
 Everyday warning / danger **strips** (SMS date-far caution, card partial-pay date, restore banner) use these wells ΓÇö not gold, Material yellow, pastel chips, or a second red.
 
 Dialog: `dialogBackdrop` `rgba(0,8,20,0.72)`; accent bars `dialogAccentWarning` / `dialogAccentDanger`.
 
 ### 2.6 Settings group accents
 
 Token object is `settingsSectionAccents`. The **pink** key is still named `soon` in code; the **on-screen group is Security**.
 
 | Group (on screen) | Token key | Solid | Soft | Shipped tiles |
 |-------|-----------|-------|------|----------------|
-| Data | `data` | `#1c6cff` | blue soft | Storage mode, Backup & Restore |
+| Data | `data` | `#1c6cff` (`accentBlue`, aliases `primary`) | blue soft | Storage mode, Backup & Restore |
 | Display | `display` | `#f68002` | orange soft | Currency, Date & time, Amount format, FY |
 | Masters | `masters` | `#00cc4b` | green soft | Scope, Accounts, types, categories, modes, tags, payees, cashback |
 | Intelligence | `intelligence` | `#c084fc` | purple soft | **Recurring** (all platforms); **SMS Helper** (Android only) |
 | **Security** | `soon` | `#ff33aa` | pink soft | **App PIN** (shipped ΓÇö not a ΓÇ£coming soonΓÇ¥ label) |
 
 Also: `accentRed` `#ff4433` for rare accents (not a tab colour); `accentPurple` `#c084fc` for last-txn hints and running-balance captions; `accentPurpleDeep` `#a56ae8` for the Transactions tab pill only.
 
 ### 2.7 Switch (`Toggle`)
 
 Use token keys ΓÇö do not hardcode old hex from memory.
 
 | State | Track | Track border | Thumb | Thumb border | Glyph |
 |-------|-------|--------------|-------|--------------|-------|
 | Off | `switchTrackOff` `#1c2a42` | `switchTrackBorderOff` | `switchThumbOff` `#dce3ed` | `switchThumbBorderOff` | `switchGlyphOff` `#5c6d86` (ΓêÆ) |
-| On | `switchTrackOn` `#4a8ae8` | `switchTrackBorderOn` | `switchThumbOn` `#ffffff` | `switchThumbBorderOn` | `switchGlyphOn` `#1c6cff` (Γ£ô) |
+| On | `switchTrackOn` `#4a8ae8` | `switchTrackBorderOn` | `switchThumbOn` `#ffffff` | `switchThumbBorderOn` | `switchGlyphOn` (aliases `primary` `#1c6cff`) (Γ£ô) |
 
 The off knob is the **light** grey so it reads on the dark track. Do **not** restore `#9aacbf`.
 
 Animated via Reanimated in `ui/components/Toggle.tsx` (track 50├ù30, thumb 24, ΓêÆ / Γ£ô drawn in-component ΓÇö not Ionicons).
 
 ### 2.8 Card gradients (`GradientSurface` + `expo-linear-gradient`)
 
 | Variant | Use |
 |---------|-----|
 | `custom` | User masters, accounts, Backup & Restore hub action cards, default rows (navy diagonal + blue edge) |
@@ -243,21 +243,21 @@ Bleed lists (`LedgerDaySectionList` `bleedHorizontal`) use **negative** 12px so
 - `scroll` ΓåÆ `KeyboardAwareScroll` (library).  
 - Default edges include bottom; forms often omit bottom so `FormFooter` owns safe area.  
 - `removeClippedSubviews` forced **false** on app scrolls (Fabric safety).
 
 ### 5.2 Tab bar (`FloatingTabBar`)
 
 **Visible tabs:** Home ┬╖ Transactions ┬╖ Analysis ┬╖ Budget ┬╖ Cards ┬╖ Settings.
 
 - Floating near-black pills (`TAB_BAR_PILL_BLACK` `#0b0d12` ΓÇö tab-bar local) with a thin light rim.  
 - Each tab has a Copilot section colour (`tabBarItemPaint` ΓÇö same hues as Settings groups). Idle = coloured icon on the black chip. Active = that colour as the pill fill + light glyph/label. Settings is a **metal** chip (light fill, navy glyph) ΓÇö not a category colour. Never `accentRed` on the bar. Tab-root `AppHeader` titles use the same accent (`titleColor={tabBarAccent(...)}`). Drill-in titles stay white.  
-  Home blue ┬╖ Transactions deep purple (`accentPurpleDeep`) ┬╖ Analysis pink ┬╖ Budget green ┬╖ Cards orange ┬╖ Settings metal.  
+  Home blue (`accentBlue`, which aliases `primary`) ┬╖ Transactions deep purple (`accentPurpleDeep`) ┬╖ Analysis pink ┬╖ Budget green ┬╖ Cards orange ┬╖ Settings metal.  
 - Labels `fontSize.xs` (10). Icons **20**. Budget uses `wallet`.  
 - Scroll padding: `useTabBarScrollPadding()` on tab root lists.  
 - Do **not** show Accounts as a tab (Settings ΓåÆ Masters ΓåÆ Accounts).  
 - Do **not** add a seventh tab without product lock.
 
 ### 5.3 Stack / overlays
 
 - Modals via `CenteredOverlay` ΓåÆ `OverlayPortal` ΓåÆ app-root `OverlayHost` (never nest under KASV). Editor body pad is `selectSheetStyles.sheet` (16 / Screen 12) + `sheetTitle` ΓÇö the card itself is unpadded on purpose.  
 - `AmountCalculator`, link search, filter sheet, master editor, PIN lock, SMS / catch-up dialogs ΓÇö same portal family.  
 - Pressables: prefer `AppPressable` over raw `Pressable` for consistent press opacity.  
diff --git a/ui/analysis/AnalysisCalendarLandscape.tsx b/ui/analysis/AnalysisCalendarLandscape.tsx
index 2e62dda..1a202e7 100644
--- a/ui/analysis/AnalysisCalendarLandscape.tsx
+++ b/ui/analysis/AnalysisCalendarLandscape.tsx
@@ -3,20 +3,21 @@
  * Portals to OverlayHost (never under a screen ScrollView).
  */
 
 import { Ionicons } from '@expo/vector-icons';
 import type { ReactNode } from 'react';
 import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
 import { GestureHandlerRootView } from 'react-native-gesture-handler';
 import { useSafeAreaInsets } from 'react-native-safe-area-context';
 
 import { AppPressable } from '@/ui/components/AppPressable';
+import { useOverlayMount } from '@/ui/motion';
 import { OverlayPortal } from '@/ui/overlay/OverlayHost';
 import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';
 
 type Props = {
   visible: boolean;
   scopeChrome?: ReactNode;
   railChrome: ReactNode;
   grid: ReactNode;
   /** Hosted day/chip list ΓÇö replaces the grid (same sheet, no nested Modal). */
   panel?: ReactNode;
@@ -25,26 +26,27 @@ type Props = {
 
 export function AnalysisCalendarLandscape({
   visible,
   scopeChrome,
   railChrome,
   grid,
   panel,
   onClose,
 }: Props) {
   const insets = useSafeAreaInsets();
-  if (!visible) return null;
+  const { mounted, showContent } = useOverlayMount(visible);
+  if (!mounted) return null;
 
   return (
     <OverlayPortal>
       <Modal
-        visible
+        visible={showContent}
         animationType="fade"
         presentationStyle="fullScreen"
         supportedOrientations={[
           'landscape',
           'landscape-left',
           'landscape-right',
         ]}
         statusBarTranslucent
         onRequestClose={onClose}
       >
diff --git a/ui/analysis/AnalysisMatrix.tsx b/ui/analysis/AnalysisMatrix.tsx
index ceff28f..d755aee 100644
--- a/ui/analysis/AnalysisMatrix.tsx
+++ b/ui/analysis/AnalysisMatrix.tsx
@@ -17,20 +17,21 @@ import type { AmountDisplayFormat } from '@/domain/money';
 import { AppPressable } from '@/ui/components/AppPressable';
 import { EmptyState } from '@/ui/components/EmptyState';
 import { MoneyText } from '@/ui/components/MoneyText';
 import {
   colors,
   fonts,
   fontSize,
   iconSize,
   moneyFlow,
   radii,
+  rgbaFromHex,
   space,
 } from '@/ui/theme/tokens';
 
 import { analysisFlowNoun } from './analysisFlowLabels';
 import type { AnalysisMatrixCellPress } from './analysisMatrixCell';
 import { AnalysisReportHeader } from './AnalysisReportHeader';
 import type { MatrixCategoryOption } from './useAnalysis';
 
 /** Fixed column widths ΓÇö horizontal scroll keeps amounts readable on phone. */
 const LABEL_W = 148;
@@ -106,38 +107,42 @@ function sortMatrixRows(
 
 function sortIndicator(
   active: boolean,
   dir: SortDir,
 ): keyof typeof Ionicons.glyphMap | null {
   if (!active) return null;
   return dir === 'asc' ? 'caret-up' : 'caret-down';
 }
 
 /** Soft cell wash from amount vs column max (scan heat, not a second chart). */
+function heatHex(flow: AnalysisFlow, amount: number): string {
+  if (flow === 'income' || (flow === 'all' && amount > 0)) {
+    return moneyFlow.income.solid;
+  }
+  if (flow === 'all' && amount < 0) {
+    return moneyFlow.expense.solid;
+  }
+  if (flow === 'transfer') return moneyFlow.transfer.solid;
+  if (flow === 'investment') return colors.accentOrange;
+  return moneyFlow.expense.solid;
+}
+
 function heatBackground(
   amount: number,
   columnMax: number,
   flow: AnalysisFlow,
 ): string | undefined {
   const mag = Math.abs(amount);
   if (mag <= 0 || columnMax <= 0) return undefined;
   const t = Math.min(1, mag / columnMax);
   const alpha = 0.05 + t * 0.22;
-  if (flow === 'income' || (flow === 'all' && amount > 0)) {
-    return `rgba(61, 222, 122, ${alpha.toFixed(3)})`;
-  }
-  if (flow === 'all' && amount < 0) {
-    return `rgba(255, 122, 138, ${alpha.toFixed(3)})`;
-  }
-  if (flow === 'transfer') return `rgba(127, 139, 164, ${alpha.toFixed(3)})`;
-  if (flow === 'investment') return `rgba(246, 128, 2, ${alpha.toFixed(3)})`;
-  return `rgba(255, 122, 138, ${alpha.toFixed(3)})`;
+  return rgbaFromHex(heatHex(flow, amount), alpha, 3);
 }
 
 function sharePct(part: number, whole: number): number {
   const p = Math.abs(part);
   const w = Math.abs(whole);
   if (w <= 0 || p <= 0) return 0;
   return Math.round((p / w) * 100);
 }
 
 type Props = {
diff --git a/ui/components/Toggle.tsx b/ui/components/Toggle.tsx
index aa90d07..d79378f 100644
--- a/ui/components/Toggle.tsx
+++ b/ui/components/Toggle.tsx
@@ -1,21 +1,21 @@
 import { useEffect } from 'react';
 import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
 import Animated, {
   interpolate,
   interpolateColor,
   useAnimatedStyle,
   useSharedValue,
   withSpring,
 } from 'react-native-reanimated';
 import { AppPressable } from '@/ui/components/AppPressable';
-
+import { toggleSpring } from '@/ui/motion';
 import { colors } from '@/ui/theme/tokens';
 
 /** Icon-thumb switch ΓÇö 50├ù30 track, 24px thumb with ΓêÆ / Γ£ô glyphs. */
 const TRACK_W = 50;
 const TRACK_H = 30;
 const TRACK_BORDER = 1;
 const THUMB = 24;
 const THUMB_BORDER = 1;
 /** Thumb face inside the 1px border ΓÇö glyph math uses this, not THUMB. */
 const FACE = THUMB - THUMB_BORDER * 2;
@@ -24,28 +24,20 @@ const MINUS_W = 9;
 const MINUS_H = 2;
 const CHECK_SLOT = 12;
 
 /** Inner track box (inside the 1px border). */
 const INNER_W = TRACK_W - TRACK_BORDER * 2;
 const INNER_H = TRACK_H - TRACK_BORDER * 2;
 const THUMB_INSET_V = (INNER_H - THUMB) / 2;
 const H_PAD = 3;
 const TRAVEL = INNER_W - THUMB - H_PAD * 2;
 
-/** Tight spring ΓÇö finishes fast, tiny overshoot only (PRD: spring toggle). */
-const SPRING = {
-  damping: 28,
-  stiffness: 420,
-  mass: 0.4,
-  overshootClamping: false,
-} as const;
-
 type ToggleProps = {
   value: boolean;
   onValueChange: (next: boolean) => void;
   disabled?: boolean;
   style?: StyleProp<ViewStyle>;
 };
 
 /** Centered bar ΓÇö avoids Ionicons misalignment inside small circles on Android. */
 function MinusGlyph({ color }: { color: string }) {
   return <View style={[glyphStyles.minus, { backgroundColor: color }]} />;
@@ -66,21 +58,21 @@ function CheckGlyph({ color }: { color: string }) {
  */
 export function Toggle({
   value,
   onValueChange,
   disabled = false,
   style,
 }: ToggleProps) {
   const progress = useSharedValue(value ? 1 : 0);
 
   useEffect(() => {
-    progress.value = withSpring(value ? 1 : 0, SPRING);
+    progress.value = withSpring(value ? 1 : 0, toggleSpring);
   }, [value, progress]);
 
   const trackStyle = useAnimatedStyle(() => {
     const p = progress.value;
     return {
       backgroundColor: interpolateColor(
         p,
         [0, 1],
         [colors.switchTrackOff, colors.switchTrackOn],
       ),
diff --git a/ui/motion/index.ts b/ui/motion/index.ts
index e631aac..ead93d1 100644
--- a/ui/motion/index.ts
+++ b/ui/motion/index.ts
@@ -1,15 +1,16 @@
 /**
- * Global motion ΓÇö one library, three languages:
+ * Global motion ΓÇö three languages plus one named exception:
  * - **fade**  ΓÇö tabs, dialogs, section enter, content fade
  * - **push**  ΓÇö stack drill-in only (`stackMotion.push` on real routes)
  * - **sheet** ΓÇö pickers, forms, calculator, overlays
+ * - **toggleSpring** ΓÇö switch bounce only (not overlay motion)
  *
  * Do not invent per-feature Reanimated builders. Use presets / stackMotion / tabMotion.
  */
 
 export { afterOverlayExit } from '@/ui/motion/afterOverlayExit';
 export { MotionView } from '@/ui/motion/MotionView';
 export {
   stackMotion,
   tabMotion,
 } from '@/ui/motion/navigation';
@@ -20,20 +21,21 @@ export {
   screenSheetMotion,
   sheetChromeMotion,
   sheetOverlayMotion,
 } from '@/ui/motion/presets';
 export {
   motionDistance,
   motionDuration,
   motionEasing,
   motionStagger,
   overlayExitDuration,
+  toggleSpring,
 } from '@/ui/motion/tokens';
 export { useOverlayMount } from '@/ui/motion/useOverlayMount';
 
 import {
   dialogOverlayMotion,
   sheetOverlayMotion,
 } from '@/ui/motion/presets';
 
 /**
  * Overlay motion variants (CenteredOverlay):
diff --git a/ui/motion/tokens.ts b/ui/motion/tokens.ts
index d13aff1..951a348 100644
--- a/ui/motion/tokens.ts
+++ b/ui/motion/tokens.ts
@@ -1,18 +1,19 @@
 /**
  * Single source of truth for motion timing and distance.
  * Change values here ΓÇö the whole app updates.
  *
- * Motion language (3 presets, one reason each):
+ * Motion language (3 presets + one named exception):
  * - **fade** ΓÇö same depth: tabs, blocking dialogs, content swaps
  * - **push** ΓÇö go deeper: stack drill-in (platform default)
  * - **sheet** ΓÇö temporary tool: pickers, calculator, transaction forms (fade from bottom)
+ * - **toggleSpring** ΓÇö PIN-style switch bounce only (not overlay motion)
  *
  * Durations stay short so motion feels crisp on mid-range Android without
  * looking abrupt (finance UI ΓÇö calm, not playful).
  */
 
 import { Easing } from 'react-native-reanimated';
 
 /** Durations in milliseconds ΓÇö snappy enough that UI never feels laggy. */
 export const motionDuration = {
   /** Shell, dialogs, in-screen content fades. */
@@ -43,10 +44,21 @@ export const motionEasing = {
   standard: Easing.bezier(0.25, 0.1, 0.25, 1),
   enter: Easing.bezier(0.2, 0, 0, 1),
   exit: Easing.bezier(0.3, 0, 1, 1),
 } as const;
 
 /** Longest overlay exit ΓÇö keep Modal mounted until animations finish. */
 export const overlayExitDuration = Math.max(
   motionDuration.fade,
   motionDuration.sheet,
 );
+
+/**
+ * Named exception to fade / push / sheet ΓÇö switch bounce only.
+ * Do not convert Toggle to withTiming; do not use this for overlays.
+ */
+export const toggleSpring = {
+  damping: 28,
+  stiffness: 420,
+  mass: 0.4,
+  overshootClamping: false,
+} as const;
diff --git a/ui/theme/__tests__/tokens.test.ts b/ui/theme/__tests__/tokens.test.ts
index 194337e..c1e9f4b 100644
--- a/ui/theme/__tests__/tokens.test.ts
+++ b/ui/theme/__tests__/tokens.test.ts
@@ -1,8 +1,46 @@
-import { colors } from '../tokens';
+import {
+  colors,
+  moneyFlow,
+  rgbaFromHex,
+  settingsSectionAccents,
+} from '../tokens';
 
 describe('action blue tokens', () => {
   it('uses one official blue for CTA fill and glow/ring accents', () => {
     expect(colors.primary).toBe('#1c6cff');
     expect(colors.accentBlue).toBe(colors.primary);
   });
 });
+
+describe('rgbaFromHex', () => {
+  it('formats current primary hex as todayΓÇÖs glow and ladder rungs', () => {
+    expect(rgbaFromHex('#1c6cff', 0.35)).toBe('rgba(28, 108, 255, 0.35)');
+    expect(rgbaFromHex('#1c6cff', 0.08)).toBe('rgba(28, 108, 255, 0.08)');
+    expect(rgbaFromHex('#1c6cff', 0.4)).toBe('rgba(28, 108, 255, 0.40)');
+  });
+
+  it('a different hex changes the rgba', () => {
+    expect(rgbaFromHex('#ff0000', 0.35)).toBe('rgba(255, 0, 0, 0.35)');
+    expect(rgbaFromHex('#ff0000', 0.35)).not.toBe(rgbaFromHex('#1c6cff', 0.35));
+  });
+});
+
+describe('derived everyday-blue roles', () => {
+  it('aliases accentBlue and switchGlyphOn to primary', () => {
+    expect(colors.accentBlue).toBe(colors.primary);
+    expect(colors.switchGlyphOn).toBe(colors.primary);
+  });
+
+  it('Settings Data border is the same derived 0.35 as primaryGlow', () => {
+    expect(settingsSectionAccents.data.border).toBe(colors.primaryGlow);
+    expect(colors.primaryGlow).toBe(rgbaFromHex(colors.primary, 0.35));
+  });
+});
+
+describe('money flow derives from polarity hexes', () => {
+  it('income/expense/transfer borders are ladder rungs, not a second rgba copy', () => {
+    expect(moneyFlow.income.border).toBe(colors.successA40);
+    expect(moneyFlow.expense.border).toBe(colors.dangerA40);
+    expect(moneyFlow.transfer.border).toBe(colors.slateA40);
+  });
+});
diff --git a/ui/theme/tokens.ts b/ui/theme/tokens.ts
index c6101d5..ee8151e 100644
--- a/ui/theme/tokens.ts
+++ b/ui/theme/tokens.ts
@@ -1,118 +1,142 @@
 /**
  * Phase A UI theme tokens ΓÇö canonical source: PRD ┬º28.1
  * Tailwind values in tailwind.config.js mirror these.
  *
  * Use these in StyleSheets instead of raw magic numbers for color,
  * type, weight, spacing, and radius.
+ *
+ * Everyday blue and money polarity: one hex each, then role aliases + rgba
+ * ladders in this file. Do not add a colour library.
  */
 
+/** Pixel-identical `#RRGGBB` ΓåÆ `rgba(r, g, b, a)` (spaces after commas). */
+export function rgbaFromHex(
+  hex: string,
+  alpha: number,
+  fractionDigits = 2,
+): string {
+  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
+    throw new Error(`rgbaFromHex expected #RRGGBB, got ${JSON.stringify(hex)}`);
+  }
+  const r = parseInt(hex.slice(1, 3), 16);
+  const g = parseInt(hex.slice(3, 5), 16);
+  const b = parseInt(hex.slice(5, 7), 16);
+  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(fractionDigits)})`;
+}
+
+const PRIMARY = '#1c6cff';
+const MONEY_POSITIVE = '#3dde7a';
+const MONEY_NEGATIVE = '#ff7a8a';
+const TEXT_MUTED = '#7f8ba4';
+const ACCENT_ORANGE = '#f68002';
+
 export const colors = {
   background: '#000814',
   /** Slightly lifted navy for gradients / phone chrome */
   backgroundElevated: '#041028',
   surface: '#0a1f3d',
   surfaceAlt: '#081b36',
   surfaceHighlight: '#0f2a52',
   /**
    * Official action blue ΓÇö CTA fill, links, AND glow/ring accents.
    * Do not reintroduce a lighter second blue on everyday chrome
    * (audit #20), including Analysis chips.
    */
-  primary: '#1c6cff',
-  primaryGlow: 'rgba(28, 108, 255, 0.35)',
+  primary: PRIMARY,
+  primaryGlow: rgbaFromHex(PRIMARY, 0.35),
   textPrimary: '#f0f4fa',
   textSoft: '#c5d0e0',
-  textMuted: '#7f8ba4',
+  textMuted: TEXT_MUTED,
   textSecondary: '#6d82a0',
   /**
    * Amount polarity + income/expense ΓÇö one scheme app-wide.
    * Positive amounts and income ΓåÆ green; negative amounts and expense ΓåÆ soft red.
    * Transaction screens should wash the canvas with the matching soft/tint tokens
    * (`moneyFlow` below), not a separate palette.
    */
-  moneyPositive: '#3dde7a',
-  moneyNegative: '#ff7a8a',
+  moneyPositive: MONEY_POSITIVE,
+  moneyNegative: MONEY_NEGATIVE,
   moneyNeutral: '#f0f4fa',
   /**
    * ReconciledCheckBadge fill (Home Last-txn + ledger kind row).
    */
   reconciledMark: '#157a3d',
   stroke: 'rgba(255, 255, 255, 0.07)',
   strokeStrong: 'rgba(255, 255, 255, 0.12)',
   /**
    * Form control outline (TextField, Amount, Date, Select, emoji icon).
    * Brighter than strokeStrong so fields read clearly on the navy canvas.
    */
   fieldBorder: 'rgba(255, 255, 255, 0.26)',
-  dangerSoft: 'rgba(255, 122, 138, 0.12)',
-  successSoft: 'rgba(61, 222, 122, 0.12)',
-  primarySoft: 'rgba(28, 108, 255, 0.18)',
+  dangerSoft: rgbaFromHex(MONEY_NEGATIVE, 0.12),
+  successSoft: rgbaFromHex(MONEY_POSITIVE, 0.12),
+  primarySoft: rgbaFromHex(PRIMARY, 0.18),
   /**
    * Semantic action hues. `Button` chips (and FormFooter, which is three
    * Buttons) use Border + Label on `surface` ΓÇö never Bg as a solid fill.
    * Caution strips still use the Bg wells.
    * Do not invent gold, Material yellow, pastel chip text, or a second red.
    */
-  btnPrimaryBorder: 'rgba(28, 108, 255, 0.45)',
+  btnPrimaryBorder: rgbaFromHex(PRIMARY, 0.45),
   btnSuccessBg: 'rgba(26, 120, 70, 0.28)',
   btnSuccessBorder: 'rgba(61, 180, 110, 0.38)',
   btnSuccessLabel: '#6bcf8e',
   btnWarningBg: 'rgba(160, 120, 30, 0.22)',
   btnWarningBorder: 'rgba(200, 160, 50, 0.36)',
   btnWarningLabel: '#c9ad55',
   btnDangerBg: 'rgba(160, 50, 65, 0.26)',
   btnDangerBorder: 'rgba(220, 100, 115, 0.36)',
   btnDangerLabel: '#e88996',
   /** Warning / confirm dialog chrome */
   dialogBackdrop: 'rgba(0, 8, 20, 0.72)',
   dialogAccentWarning: 'rgba(200, 160, 50, 0.55)',
   dialogAccentDanger: 'rgba(220, 100, 115, 0.55)',
   /**
    * Copilot Money accents (design-app extract) ΓÇö section chips / Settings groups
    * / floating tab pills (`tabBarItemPaint`). Keep soft companions for wells.
    * Violet = floating category chip purple (Refero Copilot tags / design-app ΓÇ£purpleΓÇ¥).
    * Do not use `accentRed` on the tab bar (overspend / danger only).
    */
-  accentBlue: '#1c6cff',
+  accentBlue: PRIMARY,
   accentGreen: '#00cc4b',
-  accentOrange: '#f68002',
+  accentOrange: ACCENT_ORANGE,
   accentPink: '#ff33aa',
   accentRed: '#ff4433',
   accentPurple: '#c084fc',
   /**
    * Same hue as `accentPurple`, one step darker. Transactions tab pill only.
    * Ledger dates / Intelligence groups stay `accentPurple`.
    */
   accentPurpleDeep: '#a56ae8',
-  accentBlueSoft: 'rgba(28, 108, 255, 0.18)',
+  accentBlueSoft: rgbaFromHex(PRIMARY, 0.18),
   accentGreenSoft: 'rgba(0, 204, 75, 0.14)',
   accentOrangeSoft: 'rgba(246, 128, 2, 0.16)',
   accentPinkSoft: 'rgba(255, 51, 170, 0.14)',
   accentRedSoft: 'rgba(255, 68, 51, 0.14)',
   accentPurpleSoft: 'rgba(192, 132, 252, 0.16)',
   /**
    * Switch ΓÇö on/off must read as different states at a glance.
    * Off: inset well + muted thumb. On: soft blue track + white thumb + glow.
    * Keep on-track softer than `primary` (PRD ┬º28).
    */
   switchTrackOff: '#1c2a42',
   switchTrackOn: '#4a8ae8',
   switchTrackBorderOff: 'rgba(255, 255, 255, 0.14)',
   switchTrackBorderOn: 'rgba(120, 175, 255, 0.55)',
   /** Light knob off-state so it reads on the dark track (not surface navy). */
   switchThumbOff: '#dce3ed',
   switchThumbOn: '#ffffff',
   switchThumbBorderOff: 'rgba(255, 255, 255, 0.35)',
   switchThumbBorderOn: 'rgba(255, 255, 255, 0.85)',
   switchGlyphOff: '#5c6d86',
-  switchGlyphOn: '#1c6cff',
+  switchGlyphOn: PRIMARY,
 
   /* ---------------------------------------------------------------------
    * Consolidation block (2026-08-26 color audit): literals below were
    * previously re-typed across screens; values are byte-identical to what
    * shipped before, only the definition site moved here.
    * ------------------------------------------------------------------- */
 
   /** Pure black ΓÇö icon/card shadows and the fullscreen attachment viewer canvas. */
   shadow: '#000000',
   /**
@@ -151,92 +175,92 @@ export const colors = {
   surfaceHighlightVeil60: 'rgba(15, 42, 82, 0.60)',
   /** SelectField dropdown canvas pair. */
   sheetDropdownVeil: 'rgba(20, 28, 42, 0.72)',
   sheetDropdownBg: 'rgba(28, 34, 48, 0.85)',
 
   /**
    * Primary-blue alpha ladder (same 28,108,255 as `primary`).
    * Existing semantic rungs: `primarySoft` .18, `primaryGlow` .35,
    * `btnPrimaryBorder` .45.
    */
-  primaryA08: 'rgba(28, 108, 255, 0.08)',
-  primaryA14: 'rgba(28, 108, 255, 0.14)',
-  primaryA22: 'rgba(28, 108, 255, 0.22)',
-  primaryA32: 'rgba(28, 108, 255, 0.32)',
-  primaryA40: 'rgba(28, 108, 255, 0.40)',
-  primaryA50: 'rgba(28, 108, 255, 0.50)',
-  primaryA55: 'rgba(28, 108, 255, 0.55)',
-  primaryA92: 'rgba(28, 108, 255, 0.92)',
+  primaryA08: rgbaFromHex(PRIMARY, 0.08),
+  primaryA14: rgbaFromHex(PRIMARY, 0.14),
+  primaryA22: rgbaFromHex(PRIMARY, 0.22),
+  primaryA32: rgbaFromHex(PRIMARY, 0.32),
+  primaryA40: rgbaFromHex(PRIMARY, 0.4),
+  primaryA50: rgbaFromHex(PRIMARY, 0.5),
+  primaryA55: rgbaFromHex(PRIMARY, 0.55),
+  primaryA92: rgbaFromHex(PRIMARY, 0.92),
 
   /**
    * Income-green ladder (same 61,222,122 as `moneyPositive`).
    * Existing rungs: `successSoft` .12, `moneyFlow.income.border` .40,
    * `moneyFlow.income.screenTint` .18. `successA40` intentionally shares the
    * income-border value (neutral alias for status chips/cards).
    */
-  successA07: 'rgba(61, 222, 122, 0.07)',
-  successA14: 'rgba(61, 222, 122, 0.14)',
-  successA35: 'rgba(61, 222, 122, 0.35)',
-  successA40: 'rgba(61, 222, 122, 0.40)',
-  successA45: 'rgba(61, 222, 122, 0.45)',
-  successA55: 'rgba(61, 222, 122, 0.55)',
+  successA07: rgbaFromHex(MONEY_POSITIVE, 0.07),
+  successA14: rgbaFromHex(MONEY_POSITIVE, 0.14),
+  successA35: rgbaFromHex(MONEY_POSITIVE, 0.35),
+  successA40: rgbaFromHex(MONEY_POSITIVE, 0.4),
+  successA45: rgbaFromHex(MONEY_POSITIVE, 0.45),
+  successA55: rgbaFromHex(MONEY_POSITIVE, 0.55),
 
   /**
    * Expense-red ladder (same 255,122,138 as `moneyNegative`).
    * Existing rungs: `dangerSoft` .12, `moneyFlow.expense.border` .40,
    * `moneyFlow.expense.screenTint` .22. `dangerA40` intentionally shares the
    * expense-border value (neutral alias for status chips/cards).
    */
-  dangerA08: 'rgba(255, 122, 138, 0.08)',
-  dangerA14: 'rgba(255, 122, 138, 0.14)',
-  dangerA35: 'rgba(255, 122, 138, 0.35)',
-  dangerA40: 'rgba(255, 122, 138, 0.40)',
-  dangerA45: 'rgba(255, 122, 138, 0.45)',
-  dangerA50: 'rgba(255, 122, 138, 0.50)',
-  dangerA55: 'rgba(255, 122, 138, 0.55)',
+  dangerA08: rgbaFromHex(MONEY_NEGATIVE, 0.08),
+  dangerA14: rgbaFromHex(MONEY_NEGATIVE, 0.14),
+  dangerA35: rgbaFromHex(MONEY_NEGATIVE, 0.35),
+  dangerA40: rgbaFromHex(MONEY_NEGATIVE, 0.4),
+  dangerA45: rgbaFromHex(MONEY_NEGATIVE, 0.45),
+  dangerA50: rgbaFromHex(MONEY_NEGATIVE, 0.5),
+  dangerA55: rgbaFromHex(MONEY_NEGATIVE, 0.55),
 
   /**
    * Slate ladder (same 127,139,164 as `textMuted` / transfer flow).
    * `slateA18`/`slateA40` intentionally share `moneyFlow.transfer` values.
    */
-  slateA12: 'rgba(127, 139, 164, 0.12)',
-  slateA18: 'rgba(127, 139, 164, 0.18)',
-  slateA28: 'rgba(127, 139, 164, 0.28)',
-  slateA40: 'rgba(127, 139, 164, 0.40)',
-  slateA45: 'rgba(127, 139, 164, 0.45)',
+  slateA12: rgbaFromHex(TEXT_MUTED, 0.12),
+  slateA18: rgbaFromHex(TEXT_MUTED, 0.18),
+  slateA28: rgbaFromHex(TEXT_MUTED, 0.28),
+  slateA40: rgbaFromHex(TEXT_MUTED, 0.4),
+  slateA45: rgbaFromHex(TEXT_MUTED, 0.45),
 
   /** Orange ladder (same 246,128,2 as `accentOrange`). */
-  orangeA14: 'rgba(246, 128, 2, 0.14)',
-  orangeA40: 'rgba(246, 128, 2, 0.40)',
-  orangeA45: 'rgba(246, 128, 2, 0.45)',
-  orangeA55: 'rgba(246, 128, 2, 0.55)',
+  orangeA14: rgbaFromHex(ACCENT_ORANGE, 0.14),
+  orangeA40: rgbaFromHex(ACCENT_ORANGE, 0.4),
+  orangeA45: rgbaFromHex(ACCENT_ORANGE, 0.45),
+  orangeA55: rgbaFromHex(ACCENT_ORANGE, 0.55),
 
   /** Purple ladder (same 192,132,252 as `accentPurple`). */
   purpleA35: 'rgba(192, 132, 252, 0.35)',
   purpleA40: 'rgba(192, 132, 252, 0.40)',
   purpleA55: 'rgba(192, 132, 252, 0.55)',
 
   /** Gold ladder (same 200,160,50 family as warning chrome). */
   goldA35: 'rgba(200, 160, 50, 0.35)',
   goldA40: 'rgba(200, 160, 50, 0.40)',
   goldA45: 'rgba(200, 160, 50, 0.45)',
   /** Deep warning well (same 160,120,30 as `btnWarningBg`). */
   warningDeepA16: 'rgba(160, 120, 30, 0.16)',
   warningDeepA18: 'rgba(160, 120, 30, 0.18)',
   /** `btnWarningLabel` hue (#c9ad55 = 201,173,85) as wash + border. */
   warningLabelWash: 'rgba(201, 173, 85, 0.14)',
   warningLabelBorder: 'rgba(201, 173, 85, 0.42)',
 
   /** Analysis calendar day-cell softs (inflow / outflow / investment). */
-  calendarInflowSoft: 'rgba(61, 222, 122, 0.26)',
-  calendarOutflowSoft: 'rgba(255, 122, 138, 0.28)',
-  calendarInvestSoft: 'rgba(246, 128, 2, 0.30)',
+  calendarInflowSoft: rgbaFromHex(MONEY_POSITIVE, 0.26),
+  calendarOutflowSoft: rgbaFromHex(MONEY_NEGATIVE, 0.28),
+  calendarInvestSoft: rgbaFromHex(ACCENT_ORANGE, 0.3),
 
   /** Subtle divider line ΓÇö `textSoft` hue at low alpha (ledger/grouping). */
   dividerSoft: 'rgba(197, 208, 224, 0.28)',
 
   /** Solid fill of a selected FilterChip (bgOn) ΓÇö green/amber/red tones. */
   chipGreenFillOn: 'rgba(26, 150, 80, 0.95)',
   chipAmberFillOn: 'rgba(200, 100, 0, 0.95)',
   chipRedFillOn: 'rgba(200, 60, 75, 0.95)',
 
   /** Account-notes notepad canvas ΓÇö darker navy than `surface` (prototype B). */
@@ -322,55 +346,55 @@ export const filterChipPaint = {
 } as const;
 
 /**
  * Income / expense chrome built from the same green/red as signed amounts.
  * Use for kind chips, labels, and transaction screen/card washes.
  */
 export const moneyFlow = {
   income: {
     solid: colors.moneyPositive,
     soft: colors.successSoft,
-    border: 'rgba(61, 222, 122, 0.40)',
+    border: colors.successA40,
     /**
      * Full-screen wash for income transaction UI (~2├ù prior 0.08).
      * Shared app-wide so all type washes stay coherent (ticket 05a).
      */
-    screenTint: 'rgba(61, 222, 122, 0.18)',
+    screenTint: rgbaFromHex(MONEY_POSITIVE, 0.18),
   },
   expense: {
     solid: colors.moneyNegative,
     soft: colors.dangerSoft,
-    border: 'rgba(255, 122, 138, 0.40)',
+    border: colors.dangerA40,
     /**
      * Full-screen wash for expense transaction UI (~2.5ΓÇô3├ù prior 0.08).
      * Stronger than income/transfer so expense reads clearly redder.
      */
-    screenTint: 'rgba(255, 122, 138, 0.22)',
+    screenTint: rgbaFromHex(MONEY_NEGATIVE, 0.22),
   },
   transfer: {
     /** Slate grey ΓÇö neutral vs income green / expense red (not primary blue). */
     solid: colors.textMuted,
-    soft: 'rgba(127, 139, 164, 0.18)',
-    border: 'rgba(127, 139, 164, 0.40)',
+    soft: colors.slateA18,
+    border: colors.slateA40,
     /** Full-screen wash for transfer transaction UI. */
-    screenTint: 'rgba(127, 139, 164, 0.16)',
+    screenTint: rgbaFromHex(TEXT_MUTED, 0.16),
   },
 } as const;
 
 export type MoneyFlowKind = keyof typeof moneyFlow;
 
 /** Settings section accents ΓÇö Copilot category-chip palette. */
 export const settingsSectionAccents = {
   data: {
     solid: colors.accentBlue,
     soft: colors.accentBlueSoft,
-    border: 'rgba(28, 108, 255, 0.35)',
+    border: colors.primaryGlow,
   },
   display: {
     solid: colors.accentOrange,
     soft: colors.accentOrangeSoft,
     border: 'rgba(246, 128, 2, 0.35)',
   },
   masters: {
     solid: colors.accentGreen,
     soft: colors.accentGreenSoft,
     border: 'rgba(0, 204, 75, 0.32)',

## Untracked file: .scratch/audit-fix-programme/issues/11-derive-primary-named-spring.md

# 11 â€” Derive everyday blue + named switch spring

**What to build:** Changing the one everyday-blue hex recolors Save buttons **and** glows, Home tab glow, switch tick, and Settings Data border. The switch still **bounces** (owner Q5). The wide cash-flow calendar does not vanish before its close animation (use the shared overlay unmount wait). **The app must look the same** at the current hex â€” this is hygiene for a later restyle, not a restyle.

**Blocked by:** None â€” Q4 / Q5 already recorded. Do not re-ask.

**Status:** done

**Plan:** Task 9  
**Findings:** M12-05, M12-06

---

## Agent contract

**Gold:** role **names** stay (`accentBlue`, `settingsSectionAccents.data`, `switchGlyphOn`). They **alias / derive** from `primary`. Motion language stays fade / push / sheet **plus** one named `toggleSpring` exception.

**Do not:** convert the switch to fade (`withTiming`). Do not restyle screens. Do not add a colour library. Do not `import` `expo-screen-orientation`. Do not skip `useOverlayMount` on landscape unless you document OS `animationType="fade"` as the **one** native exception â€” prefer waiting `overlayExitDuration`.

---

## Files (this ticket only)

- `ui/theme/tokens.ts` â€” `const PRIMARY = '#1c6cff'` (or equivalent) then `primary`, `accentBlue`, `switchGlyphOn`, `primaryGlow`, `primaryA*` from that hex via a tiny hexâ†’rgba in the **same** file. Same derive for `moneyPositive` â†’ success ladder / heatmap; `moneyNegative` â†’ danger ladder.
- `ui/analysis/AnalysisMatrix.tsx` â€” heatmap RGB from `moneyFlow`, not hardcoded
- `tailwind.config.js` â€” only if you already touch it; unused `className` is not the theme SSOT
- `ui/motion` â€” export `toggleSpring` `{ damping: 28, stiffness: 420 }`
- `ui/components/Toggle.tsx` â€” import that spring; do not keep a local duplicate
- `ui/analysis/AnalysisCalendarLandscape.tsx` â€” `useOverlayMount` (`ui/motion/useOverlayMount.ts`) so `visible=false` still waits
- `docs/UI.md` â€” Home tab / Settings Data follow `accentBlue` which **aliases** `primary`
- `AI_LEDGER.md` Â§5.1 â€” intended SSOT is **derived** (Q4 A). Sentence that `docs/COLOR-USAGE-AUDIT.md` is stale (hex lives in tokens)
- Tracker: M12-05, M12-06

---

## Acceptance criteria

- [x] Role names still exist (not flattened to only `primary` at call sites)
- [x] Glow / Home tab / switch tick / Settings Data border come from `primary` (one hex)
- [x] Switch still uses spring (damping 28 / stiffness 420) from `ui/motion`
- [x] Landscape calendar does not unmount immediately on close (or OS fade is documented as the native exception)
- [x] Phone looks the same at current blue
- [x] Tests or a unit test of the rgba helper. Typecheck

## Validation audit â€” Logic

- [x] No new design-system package
- [x] Heatmap not a second income/expense RGB

## Validation audit â€” UI

- [x] Spot-check: Save button, Home tab, Settings Data, PIN-style switch, wide calendar open/close
- [x] No new hex in `app/` or `ui/` screens


## Untracked file: ui/analysis/__tests__/calendarLandscapeMount.test.ts

import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

describe('AnalysisCalendarLandscape overlay mount', () => {
  it('uses useOverlayMount and does not unmount solely on !visible', () => {
    const src = fs.readFileSync(
      path.join(root, 'ui/analysis/AnalysisCalendarLandscape.tsx'),
      'utf8',
    );
    expect(src).toContain('useOverlayMount');
    expect(src).toContain('if (!mounted)');
    expect(src).toContain('showContent');
    expect(src).not.toMatch(/if\s*\(\s*!visible\s*\)\s*return\s+null/);
  });
});


## Untracked file: ui/analysis/__tests__/matrixHeatPaint.test.ts

import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

describe('AnalysisMatrix heatmap paint', () => {
  it('does not hardcode income/expense/transfer/investment RGB', () => {
    const src = fs.readFileSync(
      path.join(root, 'ui/analysis/AnalysisMatrix.tsx'),
      'utf8',
    );
    expect(src).not.toContain('rgba(61, 222, 122');
    expect(src).not.toContain('rgba(255, 122, 138');
    expect(src).not.toContain('rgba(127, 139, 164');
    expect(src).not.toContain('rgba(246, 128, 2');
    expect(src).toContain('moneyFlow');
  });
});


## Untracked file: ui/motion/__tests__/toggleSpring.test.ts

import * as fs from 'node:fs';
import * as path from 'node:path';

import { toggleSpring } from '@/ui/motion';

const root = path.join(__dirname, '../../..');

describe('toggleSpring', () => {
  it('is the named switch spring moved from Toggle (full object)', () => {
    expect(toggleSpring).toEqual({
      damping: 28,
      stiffness: 420,
      mass: 0.4,
      overshootClamping: false,
    });
  });

  it('Toggle imports toggleSpring and has no local SPRING object', () => {
    const src = fs.readFileSync(
      path.join(root, 'ui/components/Toggle.tsx'),
      'utf8',
    );
    expect(src).toContain('toggleSpring');
    expect(src).toMatch(/from ['"]@\/ui\/motion['"]/);
    expect(src).not.toMatch(/\bconst SPRING\b/);
  });
});

