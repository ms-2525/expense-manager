# AI LEDGER & ARCHITECTURE SOURCE OF TRUTH

> **AI DIRECTIVE:** You MUST read this file before modifying the codebase.
>
> This file stores important architectural knowledge that may not be obvious from the code. It is NOT a complete project documentation file.
>
> **Do NOT duplicate functionality documented here.**
>
> **Conflict Rule:** If this Ledger conflicts with the actual codebase, inspect the codebase and update this Ledger to reflect the actual implementation. Deeper as-built detail lives in `docs/IMPLEMENTATION.md`, `AGENTS.md`, and `docs/UI.md`. Exhaustive ledger↔code inventory: `docs/AI-LEDGER-SYNC-AUDIT.md` (last full pass **2026-08-26**).
>
> **Skill override:** The generic `clean-maintainable-code` skill §5 (Vite / Zustand / React Router) does **not** apply here. This app’s stack is Expo / RN / TypeScript / Context / SQLite — see §1–2 below. Prefer this Ledger + `AGENTS.md` over that skill stub.
>
> **Keep this file short.** Only document information that future AI sessions genuinely need to know. Do not copy the audit inventories here.

---

## 1. PROJECT CONTEXT

- **App Name (UI):** `Where'd my money go (WM$G)` — `ui/branding.ts` → `APP_NAME` (not the npm package name `expense-manager`)
- **Description:** Offline-first personal finance app (accounts, ledger, analysis, credit-card status, SMS Helper, recurring, Excel/backup). Built almost entirely by AI for a non-coder owner.
- **Platform:** Android-first Expo (SMS, tray, font-scale lock). iOS/web are Expo targets; SMS Helper is Android-only.
- **Tech Stack:** Expo SDK ~57 · React Native 0.86 · React 19 · TypeScript · Expo Router · NativeWind (Tailwind) · expo-sqlite · Zod · date-fns · Manrope
- **UI/UX:** Dark finance chrome (deep navy canvas, blue primary CTAs, soft wells). Tokens in `ui/theme/tokens.ts`; style guide in `docs/UI.md`. No parallel design system.
- **Owner-facing tour:** `docs/Expense-Manager-User-Feature-Guide.docx` + `docs/_guide_extract.txt` — button names must match the phone (Dismiss, Keep editing, Load next). Rebuild with `python scripts/build-user-guide.py`. Do not restore the old “Expense Manager / three tabs / SMS Cancel / charts not ready” tour.

---

## 2. APPROVED DEPENDENCIES & IMPORTANT LIBRARIES

> Inspect `package.json` before installing anything. Reuse existing dependencies whenever possible.

| Package | Purpose | Rule |
|---|---|---|
| `expo` / `expo-router` | App runtime + file-based navigation | Thin routes in `app/**` only |
| `expo-sqlite` | Local DB | Access only via `storage/local` public APIs |
| `zod` | Validation at write / import boundaries | Do not invent a second validator stack |
| `date-fns` | Date math | Always through `domain/dates` for product dates |
| `nativewind` + `tailwindcss` | Styling | Colors/spacing/type from `ui/theme/tokens.ts` |
| `react-native-sortables` | Drag reorder on manage lists | Pair with `useManageSortableList` |
| `exceljs` | Excel import/export | Via `importExport/excel` only |
| `jszip` | Attachment / backup zip | Via `importExport` |
| `@react-native-async-storage/async-storage` | Mode / small prefs | Not a second ledger store |
| `react-native-reanimated` / `gesture-handler` | Motion + gestures | Prefer `ui/motion` presets |
| `expo-linear-gradient` | Card / screen gradients | Reuse `GradientSurface` / tokens |
| `react-native-svg` | Analysis chart primitives (All-categories **Category share** donut + Categories **Category trend** line) | Only via `ui/analysis/AnalysisCategoryDonut` / `ui/analysis/AnalysisCategoryTrend`; colours from `ui/analysis/categoryDonut.ts` / `analysisFlowSolid` (tokens only — no local hex). Donut: outside **%** (5%+) + finger-spin; slices not tappable. Native module: rebuild + reinstall after adding. Do not add a chart library. |
| `expo-screen-orientation` | Lock landscape on cash-flow calendar wide view | JS must **never** `import`/`require` the package. Probe via `requireOptionalNativeModule` in `ui/orientation/screenOrientation.ts`. `app.json` **`orientation` must be `default`** (not `portrait`) so iOS Info.plist includes landscape and Android can honour `lockAsync`. Root `_layout` locks `PORTRAIT_UP` at launch. Calendar locks `LANDSCAPE` before the wide overlay, then restores portrait. Needs **native rebuild + reinstall** — Metro reload never adds the module or changes the manifest. |
| `react-native-get-sms-android` / `react-native-android-sms-listener` | OS inbox / live SMS | Only in `capture/android` |
| Config plugin `plugins/withAndroidSmsPermissions.js` | SMS perms, **small + large tray icons**, **writes** `SmsLiveReceiver` Kotlin (sole Bank SMS tray poster in foreground/background/closed states; independent of JS) **and** ProGuard keep for `….sms` on prebuild | `/android` is gitignored — never hand-edit only; templates in `plugins/smsLiveNativeSources.js`; `npm run verify:android-sms`. **Tray icons are APK resources — never claim icon/background-SMS fixed without rebuild + reinstall on device.** |
| Config plugin `plugins/withLockFontScale.js` | Android `fontScale = 1.0` in `MainActivity.attachBaseContext` | Survives prebuild. Do not “fix” oversized type by inventing a second type scale. |
| Config plugin `plugins/withAndroidDevVariant.js` | Debug APK: launcher **WM$G - Dev**, id `com.wmsgmanager.app.dev` via `applicationIdSuffix ".dev"`. Release stays **WM$G** / `com.wmsgmanager.app` on `defaultConfig` | Ids live in `plugins/androidDevVariantIds.js` (plugin + `capture/android/androidPackage.ts`). Keep `app.json` `android.package` equal to `RELEASE_APPLICATION_ID`. Do **not** set it to `.dev`. Do **not** set `applicationId` on `buildTypes.release` (AGP 8 rejects it). `/android` is gitignored — plugin only. Two installs = two SQLite files. Daily launch: `npm run android` → `scripts/run-android-dev.js` (`--app-id` `.dev`). Expo CLI does not read the suffix. |
| Config plugin `plugins/withAndroidReleaseSigning.js` | Release APK signing from gitignored `credentials.json` + `credentials/wmsg-release.keystore` | Unique key (not RN debug). Survives prebuild. Debug stays `debug.keystore`. Do not commit secrets. Losing the keystore = cannot update `com.wmsgmanager.app`. SHA-256: `npm run android:release-sha256`. |
| Config plugin `plugins/withAndroidDevicePrivacy.js` | Auto Backup **off**; strip `SYSTEM_ALERT_WINDOW` from **release**; debug keeps overlay for Dev Client | Also `app.json` `android.allowBackup: false`. Mic: image-picker `microphonePermission: false` (blocks `RECORD_AUDIO`). Do not hand-edit gitignored `/android/` only — plugin must survive prebuild. Metro reload does not change the manifest. |
| Config plugin `plugins/withAndroidNoEdgeEffect.js` | App theme `android:colorEdgeEffect` transparent — removes the blue overscroll glow line at list edges | Survives prebuild. Needs native rebuild + reinstall (Metro reload cannot change theme). Do not hand-edit `/android/` only. |
| Layout token `layout.screenBottomPadding` (`ui/theme/tokens.ts`) | One bottom pad (**20**) for every screen scroll/list content (and the air above the floating tab bar) | Do not hard-code per-screen bottom pad values. Ledger months/month/recent lists use shared `ScrollToTopButton` inside the padded content wrapper (right edge aligned to content, bottom = `layout.screenBottomPadding` above the safe area), shown after 120 px scroll; list bottom padding expands to `SCROLL_TO_TOP_CLEARANCE` while visible so the last row/button clears it. |
| `@likashefqet/react-native-image-zoom` | Attachment fullscreen pinch/pan + photo −/+ | `AttachmentFullscreen` only. Photo −/+ uses the Zoomable ref (`domain/attachments/imageZoom` steps). Do not add another zoom library. |
| `react-native-ui-datepicker` | Calendar in `DateField` | Do not add a second date-picker library. Time uses `TimeWheelColumn`, not this. |
| `react-native-keyboard-aware-scroll-view` | Form keyboard scroll | Only via `KeyboardAwareScroll` (descendant-only measure). |
| `react-native-worklets` | Reanimated 4 worklets | Jest: mock `react-native-worklets` **before** `setUpTests()`. |
| `expo-document-picker` / `expo-file-system` / `expo-image-picker` / `expo-image-manipulator` / `expo-sharing` / `expo-intent-launcher` / `expo-notifications` | Pick / files / camera / share / VIEW / tray | Reuse `importExport` + `ui/attachments` + `ui/notifications`. Do not add a second FS or share stack. |
| `ui/notifications/androidTray.ts` | Shared tray accent + `setNotificationHandler` for SMS + card reminders | Both `ui/sms/notifications` and `ui/cards/notifications` must call `ensureAndroidTrayNotificationPresentation` |
| `ui/sms/smsNotificationTap.ts` | In-memory SMS tray-tap queue + Add href | Remember the fingerprint **and SMS body** immediately. Open Add only from `useSmsNotificationTapOpen` when `inboxReady`. Wait if a refresh is in flight and that SMS is not in the list yet. Lookup via `findSmsCandidate` (hash alias / unique body) — do not exact-match only. Do not `router.push` from the listener/consume callbacks. |

### Dependency Rules

- Do not install a library for trivial functionality.
- Do not replace an existing library without a clear reason.
- Before adding a dependency, check `package.json` and the existing codebase.
- **No Zustand / Redux** — do not introduce a global state library unless the owner explicitly asks.

---

## 3. ARCHITECTURE & STATE

### Layer map (where code goes)

```
app/**            Thin routes — compose hooks + UI + navigate
ui/**             Shared chrome, forms, hooks, feature UI
domain/**         Pure rules (money, dates, SMS, masters, …) — NO SQLite, NO React
storage/local/**  SQLite CRUD, Zod at write, schema, seeds, paint caches
storage/mode/**   Offline/Online gate (AsyncStorage + context)
storage/prefs/**  Tiny AsyncStorage prefs (master emoji MRU) — not a ledger store
storage/sms/**    In-app SMS permission-ask prefs — not parse/rules
application/**    Multi-step orchestration (SMS pipeline, card reminders)
capture/**        Android SMS OS I/O only
importExport/**   Excel, full backup, attachment zip
features/**       Optional / discardable experiments only
```

### Global state (React Context — not Zustand)

Root wrap (`app/_layout.tsx`): GestureHandler → SafeArea → **`OverlayHostProvider`** → DataMode → PinLock → Sms → CardPaymentReminder → Stack. `SmsPermissionAskDialog` is a sibling **after** Stack (still inside the reminder provider). There is no `OverlayHost` component export.

| Hook / provider | File | API surface |
|---|---|---|
| `useDataMode` | `storage/mode/DataModeContext.tsx` | `{ mode, userId, isLoading, saveMode }` |
| `OverlayHostProvider` | `ui/overlay/OverlayHost.tsx` | Portal map via `setPortal(id, node)`; use `OverlayPortal` |
| `usePinLock` / `usePinLockOptional` | `ui/pin/PinLockProvider.tsx` | `{ pinEnabled, refreshPinStatus, markSessionUnlocked }`. Wall uses `pinLockCoversApp` (fail closed). Provider hides native splash after PIN status is known — do not hide splash on fonts alone. |
| `useSms` / `useSmsOptional` | `ui/sms/SmsProvider.tsx` | Candidates, sync, `inboxReady`, permissions, `navigateToAdd` (inbox Add navigate lock — not a second FormFooter), `pendingCount`, format prefs (see provider) |
| `CardPaymentReminderProvider` | `ui/cards/CardPaymentReminderProvider.tsx` | Two Android tray jobs: pending (ledger **+ bill trackers**) + statement-generated (calendar 6mo / +5s). Tracker writes use `notifyBillTrackerBooksChanged`, not paint invalidation. |

### Important state rules

- **Authoritative money data** lives in SQLite; screens read via `storage/local`. Never recompute balances in a screen.
- **Paint caches** (home / ledger / cards / global recent) + `paintEpoch` — storage calls `invalidatePaints*`. Do not invent a second cache.
- **Ephemeral UI** stays in local component state — not URL, not a new global store.
- **Analysis period field** (grain + ‹ › / custom) is the window on the hub and every report that does not show the **N periods** chip. Last-N is only Categories / Investments / Trends / Compare / account-cats (`analysisWindowPeriodCount` in `ui/analysis/analysisReports.ts`). Do not invent a per-report date range. Account chip: credit card with billing day → custom = that card’s statement cycle containing the period-field **start** (`analysisPeriodAfterAccountFilter` + `statementCycleWindowForDate`; August → 16 Jul–15 Aug when cycle day is 15). ‹ › step previous / next cycle (`shiftStatementCycleWindow`; hide newer on the open cycle). All accounts / non-card → month grain (restore month ‹ › offset if snapshotted). Arbitrary custom ranges still hide ‹ ›. Card-statement doorway stays `lockScope` (does not use this chip).

### URL state (Expo Router params)

- Entity ids: `accountId`, transaction `id`, report `reportId`, statement `closeIso`
- Prefill: `?accountId=`, `?smsFingerprint=`, `?copyFrom=` on `/transactions/new`. Also `linkedTo`, `recurringCatchUp`, `recurringTemplateId`, `recurringDate`, `smsTransfer`. Copy Save **replaces** New with `/transactions/{newId}` (`hrefAfterNewTransactionSave`) — do not `back()` onto the source detail.
- Search/link: `/transactions/search` (`accountId`, `accountIds`, `mode=link`, `excludeId`, `yearMonth`). **Home search is unscoped on purpose** (no Home period / `yearMonth`) — owner choice, audit #2. Ledger month search still passes `yearMonth`. **Transactions tab has no filter chips** — owner: not an issue; Search is the filter place (audit #4). Catch-up sheet may pass `editKey`.
- Cashback rates apply: `/analysis/cashback-rates-apply` (`startIso`, `endIso`, `accountId`, `hideArchived=1`, `lockAccount=1`). Opened from the price-tag ring on **Cashback** and **Cashback rates** (left of Hide archived). Dates match the period on the field. Not a second Search.
- Posted txn delete: view-only detail → **Edit** → footer **Delete**. Owner choice (audit #10) — do not add Delete on the view-only header or swipe-to-delete.
- Transactions tab has **no SMS icon** — owner choice (audit #3). Capture from Home or an account ledger.
- Cards / statement do **not** need their own search — owner choice (audit #5). Do not add bill-only search.
- Empty Cards has **no Add** — owner choice (audit #9). Add a card from Home or Settings.
- Save / delete leave silently. Catch-up shows the created count inline in the cleared `EmptyState` card (`Created N recurring transactions`) instead of an OK popup — owner request (2026-12-26). Do not add a toast system or bring back the blocking catch-up OK dialog.
- Fullscreen / strip trash on **Edit** does not delete a saved file until **Save**. Discard / Cancel restores it. Owner: not an issue (audit #12). New-this-session photos are discarded immediately. Do not add a trash confirm.
- SMS inbox: `/sms-inbox?accountId=`

Do **not** put dialog visibility or draft field text in the URL.

### Persistence

- **Method:** SQLite (`SCHEMA_VERSION = 38` in `storage/local/schema.ts`); data mode in AsyncStorage. **v37** `bank_check_days`: one bank amount per account per day. The app figure is `balanceMinorThroughDate` (same `currentBalanceMinor` engine as the account screen). The screen does not re-sum. This table does not write `is_reconciled`. The card date mark is `bankCheckDateMark` (same day, last transaction, or opening date). The matching-day green tick is **derived at read** (`domain/bankCheck/bankCheckTick.ts`): top transaction of that day, or of the latest earlier day when the bank day has none, on that account only. A later transaction stays unticked. Hand flag OR bank reason (`showsReconciledTick`). Account ledger / Home carry it; bank-day writes invalidate ledger + Home paints.
- **Important Rule:** Prefer barrel `@/storage/local`. Hard DDL/CHECK often needs **dev DB wipe**. Online sync **not built**. `SHOW_DATA_MODE_ONBOARDING = false` → first launch auto-Offline.

### Routes & features (primary map)

**Tabs:** Home · Transactions · Budget · Analysis · Cards · Settings

| Area | Key routes |
|---|---|
| Accounts / ledger | `/accounts/new`, `/accounts/[id]/edit`, `/ledger`, `/month/[yearMonth]`, `/recent`, notes under `/accounts/[id]/notes/*` |
| Transactions | `/transactions/new`, `/search`, `/[id]`, `/[id]/edit` |
| Analysis | `/analysis/report/[reportId]`, `/all-categories`, `/account/[accountId]`, `/analysis/cashback-rates-apply` |
| Cards | `/cards/[accountId]`, `…/statement/[closeIso]` (`CardStatementCategoryScreen`: category spend → **Paid** tile → dashed **Show all transactions**; drills push full-page `/cards/statement-transactions` (`TransactionDrillPage` `groupByDay`); Show all passes `lineGroups` Paid then Cycle charges; **%** → `CardStatementCashbackReportSheet`). Hub tiles: last-statement **Overdue → Due soon → Paid**, then earliest due date (`sortCardsByPaymentUrgency` in `ui/cards/cardsHubFilter.ts`); accounts and trackers mix. Bill trackers: `/cards/trackers/[trackerId]`, `…/cycle/[closeIso]`, `…/notes/*` |
| Feature | `features/billTracker` — statement/due calendar, **not** an account. Settings → Accounts dashed **Bill trackers**. Cards hub title-line cycle All / Accounts / Trackers (`BillTrackerSourceCycle` + `AppHeader` `titleRight`; selected `FilterChip` well + default chip type, smaller than the Cards title; **Trackers** Intelligence purple; totals, not payment-filtered). Tracker hub tiles: purple **BILL** corner fold (`billTrackerHubCardPaint.cornerRibbon`). Tile warning triangle is `showHubDueSoonWarning` (orange, last still due) / `showHubOverdueWarning` (red, last overdue) in `ui/cards/hubDueSoon.ts`, both pending ≥ ₹1 — do not pass a looser `dueSoon` override. Hub paint gate `cardsHubPaintGate`: ledger tiles show while trackers load; tracker fail keeps cards + `LoadErrorState` Try again; a later credit-card refresh fail keeps last tiles + the same inline Try again (`showCardsErrorInline`). A cards-query fail with no ledger tiles still keeps loaded tracker tiles + that inline Try again. Trackers-only keeps last tracker tiles on tracker fail. Full-screen cards/tracker error only when there are no cards and no trackers. Select card picker: whole tracker row is Intelligence purple (`rowAccent`) + trailing **Bill** chip (`billTrackerHubPickerOption`). Tracker detail: same `CardsCycleCard` as ledger cards (`buildTrackerDetailCycles`; `hideLedgerExtras`; **Paid** is **—** when no payment rows, same on hub `lastPaidMinor`). Hub last box: omit Due · Paid · Pending when the statement amount is blank (`hideLastMoney`). Cycle log UI: `features/billTracker/ui/BillTrackerCycleLog` (thin route; period-range title). Statement auto-saves from the calculator (in-field X clears); payments are inner subcards (date = amount size); Fully paid heading is **Fully paid** plus a purple ** - date** only while the toggle is on (`paid_ticked_on_iso`). Green via chips (`billTrackerPaidVia` / `fullyPaidViaCompactLabel`): cycle log **Toggle** / **Payment** pills (both when both); tracker cycle cards under the period (**Toggle** / **Payment** / **Tog+Pay**); hub tracker last-due chip the same compact labels when paid. Paid (maths or tick) uses `moneyFlow.income.screenTint`. Writes go through `useBillTrackerCycle`. Fully paid = maths **or** tick; maths win if the tick is off; blank statement never auto-pays. Names unique vs every account. README lists host hooks. |
| Settings | Tab chrome `/(tabs)/settings`. Data hub `/settings/backup-restore` → Excel / Full backup / **Attachments hub** (`/settings/attachments` → backup, restore, all). Display prefs, masters, master-scope, recurring, SMS Helper, App PIN. Bill tracker master: `/settings/bill-trackers`, `-new`, `-edit?id=` (doorway on Accounts, not a root tile). **SMS mappings** code exists but is **off** (`SMS_MAPPINGS_ENABLED`) — no Intelligence tile until the owner asks. |
| Overlays | `/recurring-catch-up`, `/sms-inbox`. First-launch `/onboarding` redirects to tabs while `SHOW_DATA_MODE_ONBOARDING` is false |
| Feature | `features/smsMappings` — **code in place, deliberately off.** `SMS_MAPPINGS_ENABLED = false` in `features/smsMappings/config.ts` hides the Intelligence tile and skips SMS Add fill. Engine / store / screens / `sms_mappings` table stay. **Do not set this true unless the owner explicitly asks.** Do not rebuild silent Autofill. README lists host hooks. |
| Feature | `features/smsPayeeAliases` — discardable. `SMS_PAYEE_ALIASES_ENABLED` (default **true**). Aliases on Settings → Payees (SMS Helper chips). Exact whole-phrase SMS Add Payee fill (name + aliases). README lists host hooks. Turn off in `config.ts` only. |
| Feature | `features/budget` (Wayfinder) — tab **Budget** (`app/(tabs)/budget.tsx`). Discardable. README lists host hooks. Parked `wouldExceedBudgets` unwired. Page chrome: `FilterChipStrip` (saved-row count via `buildBudgetFlowChips` / `countBudgetsByFlow` — same badge as Recurring; one **Categories** chip via `buildBudgetPageFilterChips` opens `BudgetCategoryFilterSheet` — wrapping `FilterChip` boxes, multi-select, worst grain tone; empty = all; session-only; both views; time view hides grain wells that have none of the picked categories). Header **grid-outline** (left of **+**) flips to category boards (`BudgetCategorySection` / `budgetCategoryBoards` — prototype C; grain chips are `FilterChipStrip` (Year→Day, Cards fill/outline, green/amber/red via `budgetGrainChipTone` from the parent bar); selected card uses grain label; category ⋮ acts on that parent). **calendar-outline** switches to time boxes. Session-only; default category. Period field is shared `BudgetPeriodStepper`. Linked scroll also selects that grain chip. Time view: one **Home type-group panel per grain** (`BudgetGrainSection` — `AccountTypeGroupSection` stroke + radii; `surfaceAlt` header band; recessed `backgroundElevated` well via `budgetGrainPaint` so `groupCardBoxStyles` cards lift; active parents use the `custom` blue rim; not Home period / calendar month nav). Empty grains default collapsed (`defaultCollapsedBudgetGrains`). Collapsed grain = the header band only (caret + title + tone pills + muted period label); the **whole band** is the expand hit (`width: '100%'` on the header pressable — padding is on the pressable, not around it). Period stepper only when open (`budgetGrainShowsStepper`): Home/Analysis field chrome (`space[52]`, `fieldBorder`); date line via `budgetPeriodRangeCopy` (Settings format; **Day** `formatIsoForDisplay` with ` · Wed`, other grains `formatIsoRangeForDisplay`). ‹ › hide when the neighboring box is outside that grain’s saved-card dates (`budgetGrainCanStep` — same hide-not-grey as Home; spacer keeps the label still). Progress is green / amber / red (`barColor` / `budgetCountPaint` — on-track is `moneyPositive`, not action `primary`). Spend integer %: **&lt;75** green, **75–90** amber, **after 90** red (`moneyNegative`), over-cap darker red (`accentRed` / `exceeded`). Income still 90% close / cleared. Parent cards: darker `groupCardBoxStyles` (same shell as Settings → Subcategories) with the same header hairline. Inner slices: denser `GradientSurface` `custom` (dates only when they differ from the parent — `budgetFillShowsDates`). Parent fill is the typed amount (all category postings). When the parent has sub slices, a last inner card **All other sub-categories (N)** uses leftover matching (`leftoverCardId`; not a stored row; tap for leftover postings, no Edit). Leftover shell is `GradientSurface` `system` (`budgetInnerSurfaceVariant` — same slate as Settings → Categories **Others**). No leftover card when there are no sub budgets, or when leftover fill is ₹0 (named slices use the whole parent amount — parent Spent follows those slices only; leftover fill still subtracts every slice when the parent box is not in force). Sub dates must stay inside the parent (`budgetRangeContainedIn` / `budgetEditorDateLimits`); blank slice end inherits a closed parent end. Title row = emoji/name/% + top-right ⋮ (`BudgetParentMenuSheet`: **Add sub-category** / **Linked (N)**). Linked sheet: `groupCardBoxStyles` per parent + centered `BudgetPill` (`label` only, `formatBudgetGrainLabel`). Do not copy the well. Tap a Linked row scrolls to that card (`budgetLinkedScrollY` / `ensureGrainOpen` / `groupCardBoxStyles.highlighted` — same flash as Subcategories, not the transaction list); dates as Subtext under the parent name; spent / remaining / bar sit on the shell (no nested metric well; muted brackets under Spent when `rawNetMinor !== spentMinor`). Cards: `LeadingEmoji` + `budgetCardIcon`. Tap budgeted sub → full-page `/budget/transactions` (`BudgetDrillTransactionsScreen` → `TransactionDrillPage`; `titleIcon` + `compactHeader`; stored cards keep the **Edit budget** footer). Tap parent / leftover → `BudgetBreakupSheet` (select-sheet pad + `BudgetSheetHead`: category emoji + `BudgetPill` grain in fill-bar tone + left fill / Spent / Remaining or Over by; signed net per sub with emoji + name; dashed **Show all transactions**; tap row or Show all pushes `/budget/transactions`). Budget drill lists: leftover matching, newest date first, `groupByDay` (`buildDaySections` + `LedgerDaySectionHeader`; day net from this list; no nested `SectionList`). Analysis drill pages stay flat amount-desc. Footer **Edit budget** on stored cards only. Tap **%** → `BudgetPaceSheet` matrix (Budget · Spent · Safe × smaller grains; `budgetPaceRows`; same `BudgetSheetHead` as breakup; Spent brackets when `rawNetMinor !== spentMinor`; divisor captions under cells; sideways-scroll amounts; overlay footer is Edit on stored cards then `BUDGET_PACE_SPENT_HINT`). Add/Edit leave: shared `useUnsavedLeaveGuard`; dirty via `isBudgetEditorDirty` + `snapshotsEqual` (empty subcategory is `''`, never string-concat `null`). Do not fork a second card kit. |
| Feature | `features/cashbackCap` — discardable cap rules on credit-card cashback %. Doorway: **Cashback rates** header **shield** → `/settings/cashback-cap-rules`. Rule = card + multi **%** (from cashback rates master) + period kind + cap ₹; each **%** at most one rule per card. Auto reversal `max(0, raw−cap)`; optional override in Analysis **Cashback amount** report **Cap buckets** (`CashbackCapAnalysisReportBridge`). A failed cap reload keeps buckets already shown and puts the error above them (`listRefreshPaint`); the full cap error card shows only when no buckets have loaded. Bucket raw is the **full cap period** (host loads `capCoverageSpan`); cards show a RAW/REV/NET **matrix** (Total + FIFO slices vs the Analysis window — previous dates / **Current Period** / later dates; skip empty and skip Current Period when it is the whole cycle; ₹0 when the slice has days). Analysis/Cards window total is the **FIFO slice** (earlier dates keep the cap first) + uncapped % in the window. Analysis account chip: credit card with billing day → custom = statement cycle containing the period-field **start**; ‹ › steps cycles. All / non-card → month grain (restore month offset if snapshotted). Statement quarter/half/year groups are non-overlapping (aligned to close month), not rolling last-N. Ledger cards stay raw per-txn. Not a ledger txn. README lists host hooks. UI screens import from `features/cashbackCap/ui/*` (not barrel — avoids pulling RN into storage). |
| Feature | `features/rewardConversion` — discardable. One `1 pt = ₹X` per account (`accounts.reward_point_value_paise`, DEFAULT 100) + a create-time snapshot on each transaction; cashback ₹ = `round(amount × % × paise / 1_000_000)` (`convertedCashbackAmountMinor`; **2-arg `cashbackAmountMinor` stays identity**). **No points wallet** and **no per-txn override**. Doorway: **Cashback rates** header **swap-horizontal** ring left of the shield → `/settings/reward-conversion` (ring omitted + route redirects when `REWARD_CONVERSION_ENABLED` is false). New manual / SMS / copy / recurring-post / Excel-import / bulk Apply cashback % rows stamp the card's current value; **templates store none** (posts read live); Edit keeps its snapshot until the account or % changes. **Apply to existing cashback (N)** (hidden at 0) = WarningDialog then **one write**: account value + `cashback_rate_set = 1` restamp by primary account (expense → outflow, income → inflow; 0% included; no `transactions.account_id`; templates untouched). Cap rules still match card + **nominal %**; cap ₹ is converted. Pill `5%*0.25 CB` (plain at ₹1.00, bare `0% CB`); well `5%*0.25` + signed ₹ `valueAccent`; By-rate / matrix pair by `{ % , value }` with flag-on sort nominal % → effective → count (the nominal `Cashback %` filter sheet is unchanged). Writes still stamp while the flag is off. README lists host hooks. UI screens import `features/rewardConversion/ui/*` (not barrel). |

---

## 4. SHARED COMPONENTS

> **AI RULE:** Before creating a new component, check this section and inspect the referenced file.

| Component | File | Use when |
|---|---|---|
| `Screen` | `ui/components/Screen.tsx` | Any screen shell (`scroll`, `edges`, `contentStyle`) |
| `Button` | `ui/components/Button.tsx` | Any CTA — no second button system (`BUTTON_HEIGHT = 48`) |
| `AppPressable` | `ui/components/AppPressable.tsx` | Gesture-handler pressable for form/dialog CTAs. `FORM_ACTION_PRESS_PROPS` lives here. Do not use RN core Pressable on FormFooter / dialogs. |
| `EmptyState` | `ui/components/EmptyState.tsx` | List / overlay empty (icon + title + body + optional CTA) — Home, Recurring, catch-up, SMS inbox (Scan inbox / Open settings via `smsInboxEmptyPaint`), Analysis, ledgers, **All attachments**, **Settings master lists** (`ManageListEmpty`). Bleed lists (`LedgerDaySectionList` `bleedHorizontal`) wrap empty in `LedgerDaySectionListEmpty` so the card keeps Screen 12px L/R. Do not fork a second empty card. |
| `dashedButtonChrome` | `ui/components/dashedButtonChrome.ts` | Day-pill soft wash + dashed `strokeStrong` for `DashedFieldButton` only. Do not use on `Button`. |
| `DashedFieldButton` | `ui/components/DashedFieldButton.tsx` | Full-width dashed outline field. **View all categories**, Archive **Show/Hide**, **Load next N**, months-hub **Recent Transactions**. Uses `dashedButtonChrome`. Do not fork another dashed field. |
| `CollapsedArchiveSection` | `ui/components/CollapsedArchiveSection.tsx` | Archive **Show archive · N** / **Hide archive · N** — wraps `DashedFieldButton`. Home + Settings → Accounts + Cards. Do not fork another archive header. |
| `Toggle` | `ui/components/Toggle.tsx` | Boolean switch. Search **Hide archived accounts** uses `HideArchivedAccountsToggle`. Analysis uses `HideArchivedAccountsHeaderButton` (`HeaderIconButton`; tap toggles). Same session flag — do not invent a third hide state or put the Search row back under Analysis chips. |
| `LedgerLoadNextButton` | `ui/components/LedgerLoadNextButton.tsx` | Recent / Analysis sheet **Load next N** footer — wraps `DashedFieldButton`. Global tab + ledger Recent (`RECENT_TXN_PAGE_SIZE`) + Analysis sheet (`ANALYSIS_SHEET_PAGE_SIZE`, `bleedHorizontal={false}`). Search and Cashback report have **no** Load next (full list). |
| `MoneyPolarityPill` | `ui/components/MoneyPolarityPill.tsx` | Green / red / zero amount pill. Day-header **Net** + account header **Bal** + card-statement **Paid** / **Cycle charges** group totals. Tone via `moneyPolarityPillTone` in the same file. Do not fork another polarity pill. |
| `AccountBalanceStack` | `ui/accounts/accountLedgerChrome.tsx` | Account header: name + **Bal on {date}** (`accentPurple`) + **signed** `+/−` amount in `MoneyPolarityPill`. Second centered **Remaining limit** line when set: card = `limit + Bal` (`availableCreditMinorForLedger`); non-card = `Bal − minimum` floored at 0 + `(₹X short)` (`remainingAboveMinimumMinor` in `domain/minimumBalance.ts`); shared `resolveAccountRemainingDisplay` in `ui/accounts`. Tap opens read-only `AccountBalanceDetailOverlay`; which rows show is `accountBalanceDetailRows` (card: balance, remaining, credit limit, billing cycle day, grace; other accounts: balance, remaining, minimum only). Caption split: `accountBalanceCaption.ts`. Months hub, month list, Recent. Same stock sign as Home / Settings (`stockBalanceAmountDisplay`). Do not restyle this line back to plain muted text or fork a second detail popup. |
| `GlobalTransactionLedgerCard` | `ui/components/GlobalTransactionLedgerCard.tsx` | Multi-account txn row (tab, search, Analysis lists, catch-up, linked partners). Archived pots: `accountArchived` / `accountToArchived` from `globalListAccountPresentation`. Do not map those flags by hand. Signed cashback under the amount comes from the shared card (`ledgerSignedCashbackMinor`) — do not pass a local caption. |
| `LoadErrorState` | `ui/components/LoadErrorState.tsx` | Load-failure card (`EmptyState` + **Try again**). Use on any screen that can reload (tabs, ledger, search, notes doorway **and read/edit**, attachments, catch-up, recurring detail/edit, profile Settings gate, **Settings → Accounts**, **Excel export**, **Create backup**, **New account**, **New/edit txn**, **New recurring**, **Edit account**, master scope gate / account picker). Not-found uses `EmptyState` + Back (no Try again). Do not fork muted “Try again” text or a “Retry” button. |
| `LoadingSpinner` / `LoadingCenter` | `ui/components/LoadingSpinner.tsx` | First-load / full-screen wait — always **large** + `colors.primary`. Tabs, forms, SMS Helper, ledger, Settings lists. Do **not** use inside `Button`, `FormFooter`, photo decode, or list “load more”. |
| `FormFooter` | `ui/components/formFooterStyles.tsx` | Form Cancel / Delete / Save shelf — three `Button` chips (`secondary` / `danger` / `success`). Equal width on View slots, never `flex: 1` on Button. Full-screen forms keep default safe-area lift. Overlay editors (Budget Add/Edit, **MasterEditorModal**, **card payment reminder**, attachment rename) pass `safeArea={false}` — `CenteredOverlay` already pads the card. Do not bring back the tinted segmented dock. Save/Delete/Cancel share `createExclusiveActionLock`; pass the async write (`onSave={handleSubmit}`), not `() => void handleSubmit()`. React `saving` alone is not enough. |
| `WarningDialog` | `ui/components/WarningDialog.tsx` | Confirm / notice — **not** `Alert.alert`. Actions stack full-width. Colour = action via `dialogActionPaint`: stay **primary** chip, go **success** chip, destroy **danger** chip. Same chip as Settings Cancel — no solid fill. Confirm holds `createExclusiveActionLock` until `onConfirm` settles — pass the async write, not `() => void fn()`. Body chrome is `WarningDialogBody` + `warningDialogStyles` (pad 16/16/14). SMS Helper permissions + capture dialogs import that body — do not copy title/message/details styles. Optional `WarningDetail.valueColor` for Granted/Missing. |
| `dialogActionPaint` | `ui/components/dialogActionPaint.ts` | One colour rule: `confirmPaint(destructive)` → success / danger chip. Stay/dismiss on popups is `DIALOG_DISMISS_VARIANT` (primary). Do not hand-pick go/destroy hues. Do not add a solid-fill `filled` prop. |
| `UnsavedChangesDialog` | `ui/components/UnsavedChangesDialog.tsx` | Dirty leave (Keep editing / Discard) — Transaction, Account, notes, masters, **recurring template**. Footer **Cancel** uses the same dialog as Back (`requestLeave`). Same paint rule as every other popup. Do not fork. |
| `CatchUpBatchConfirmDialog` | `ui/recurring/CatchUpBatchConfirmDialog.tsx` | Catch-up Accept all / Cancel all — WarningDialog + Keep + count/impact. Do not fire those writes without this. Row Cancel uses `catchUpRowCancelCopy` + the same WarningDialog (Keep / Skip). SMS inbox uses **Dismiss** (not Cancel) — different word, reversible on Hard refresh. |
| `CenteredOverlay` + `OverlayHostProvider` | `ui/components/CenteredOverlay.tsx`, `ui/overlay/OverlayHost.tsx` | Modals/sheets; never nest `Modal` under keyboard scroll. Exports are `OverlayHostProvider` + `OverlayPortal` — there is no `OverlayHost` component. `OverlayPortal` updates the portaled node without clearing the host slot (clear-on-children-refresh remounts the Modal and skips sheet enter). Wait for Modal `onShow`, then start the shared-value rise on first card `onLayout` (`overlayShouldStartEnterMotion`) so a heavy list body cannot spend the enter clock during Yoga. Do not attach Reanimated `entering` on the first Modal frame or in the same commit as 40 ledger rows. Sticky CTAs (Search Filters Cancel/Apply, Analysis + Home custom-range Cancel/Apply, Tags **Done**, SMS Helper **Grant / Open settings**) use `OverlaySheetFooter` in the `footer` slot — not the scrolling body. Do not copy the gap-10 / H12 / T12 / B14 row. Do not wrap FormFooter in that component. `OverlayContentReadyProvider` publishes `visible && enterSettled` for `OverlayAutofocusField`; `keepKeyboardOnOpen` skips the open-time `Keyboard.dismiss()` on single-field popups and stores a mid-enter IME height to apply once the enter lock settles. |
| `AppHeader` / `HeaderIconButton` | `ui/components/AppHeader.tsx` | Tab chrome. Tab-root titles pass `titleColor={tabBarAccent(route)}` to match the pill; drill-ins omit it. Circular header actions (Add / Search / SMS / catch-up / notes / reminder / Analysis hide-archived) use **one** `HeaderIconButton` + optional `badge`. Glyph size is `iconSize.header` (22). Page Add is always **`add-outline`** (never solid `add`) — Home, Transactions, ledger, Recurring, Settings `ManageListToolbar`, Budget header. Cashback rings: apply = `pricetag-outline`, statement = `%` → `CardStatementCashbackReportSheet` (amount / rate; `cardStatementCashbackReportHref` + `lockScope`) — not `gift-outline`. Press opacity `HEADER_ICON_PRESSED_OPACITY` (0.88). Title-line accessory is `titleRight` (Cards source cycle = selected `FilterChip` at default chip type, smaller than the title) — not `right` (icon rings, vertically centered with eyebrow). Excel **Download template** stays the labeled chip — do not fork another ring or labeled header CTA. Months-hub Recent is a dashed **Recent Transactions** field, not a header ring. |
| `FloatingTabBar` | `ui/components/FloatingTabBar.tsx` | Bottom tabs. Paint from `tabBarItemPaint` (Copilot section hues; Settings is metal; pill fills never `accentRed`). Cards pill only: red count circle (`cardsTabBadgePaint` + `useCardsTabPendingCount`) for live cards + bill trackers whose last statement is Due soon or Overdue. Hidden at 0. `99+` above 99. Also `useTabBarScrollPadding`. Do not copy a second tab bar or a second pending count. |
| `GroupAddRing` | `ui/components/GroupAddRing.tsx` | Primary-soft **solid `add`** — add a child under a parent group. Default **36px**: Settings → Subcategories. **`compact` 24px**: bill-tracker cycle log. Budget parents do **not** use this ring — they use a vertical ⋮ (`ellipsis-vertical`) that opens `BudgetParentMenuSheet` → `ActionOptionSheet` (**Add sub-category** / **Linked (N)**). Time view: ⋮ on the parent card. Category view: ⋮ on the category header (selected grain). Subcategories keep 36px. Do not copy this ring. Do not swap it for `HeaderIconButton` `add-outline`. |
| `groupCardBoxStyles` | `ui/components/groupCardBox.ts` | Darker outer parent box (`colors.surface` + 1.5 `strokeStrong`). Settings → Subcategories **and** Budget groups. Budget parents on the grain well also take `budgetCardOnGrainWell` (`custom` blue rim) so they lift off `backgroundElevated` — fill stays this shell, not a Home `AccountCard`. `highlighted` is the scroll-into-view flash (primary border + `primarySoft`) — Subcategories deep-link **and** Budget Linked. Inner rows stay `GradientSurface` `custom`. |
| Field primitives | `AmountField` (`clearable` = search close-circle, writes `''`), `DateField` (`react-native-ui-datepicker`), `TimeField` (`TimeWheelColumn` + `timeWheel.ts`), `TextField`, `RemarksField`, `SelectField` (`badgeLabel` trailing pill: Inv orange default, Cards tracker **Bill** `badgeTone: 'purple'`; sheet row is check then Bill/Inv/card so the mark sits on the right edge), `EmojiIconField`, `MoneyText`, … | Forms / money display. Do not add a second date or time picker. `TIME_WHEEL_ROW` lives in `pickerSheetStyles.ts` — pass it into worklets; do not default to that import (UI runtime crash). AM/PM is a 2-row finite snap (`finiteWheelSnapOffset`) — do not `withDecay` + `rubberBandEffect` on it (labels fly off-screen). Hours/minutes still decay + loop. Emit selection when the wheel settles, not on every tick. **Remarks:** one grow-with-text notes field (txn + recurring + detail). `View` shell like TextField; padding on the input so the tap hits the native field. Do **not** wrap the notes `TextInput` in `AppPressable` / `FORM_ACTION_PRESS_PROPS` (Android keyboard opens then closes). Grow from `onContentSizeChange` only (`remarksGrowHeight`) — Android contentSize already includes padding; do not add a mirror `Text` (stutters / caret jumps to the end of the word). Do not set `lineHeight` or `letterSpacing` on the Android notes input. Keep `scrollEnabled` on. Suggestions + tick stay. Suggestion panel is **absolute on the well’s top edge** (`bottom: '100%'`) and grows **up** — do not put it in-flow above the input (that hides the well under the keyboard). Best match is last (nearest the field). Inner list is RNGH `ScrollView` (exclusive pan) — do **not** set parent KeyboardAwareScroll `scrollEnabled={false}` while the panel is open (Android then cannot scroll the list). Pin best-match to the well only until the user drags. Accept tick overlays the well (out of flow) so the first match cannot shrink the input. Host `TransactionFieldGroup` uses `remarksFieldGroupStyle` (overflow visible + zIndex) — do not unclip every field group. **Typed fields** (TextField / Remarks / Search…) use `useBufferedTextInput` — do not pass a controlled `value` that can lag native IME. |
| `SelectSheetTitle` / `OverlaySheetFooter` / `selectSheetListMaxHeight` | `ui/components/selectSheetStyles.tsx` | Open picker title + optional Manage gear (right). FieldLabel / SelectField also take a **leading** title action immediately left of the gear (`onLeadingPress` — Cashback % report is the first consumer). `selectSheetStyles.sheet` is the overlay body pad (16 / 16 / `layout.screenHorizontalPadding`) — SelectField, Tags, Search Filters, **and MasterEditorModal** import it; do not copy a local 16-all-around pad. `OverlaySheetFooter` is Cancel/Apply/Done/Grant (gap 10 · H12 · T12 · B14; equal width on slots). Option-list maxHeight for `SelectField` + `MultiSelectPillRow` — short lists include `SELECT_SHEET_SHORT_LIST_FIT_SLACK` so the 3-row type sheet does not clip. Do not invent a second picker maxHeight. |
| `ActionOptionSheet` | `ui/components/ActionOptionSheet.tsx` | Title + unlabeled option rows (`selectSheetStyles` sheet/title/row). Optional leading 24px icon well (Budget ⋮: compact `add` / `link-outline`). **Attach** omits icons. Do not copy a third title+row overlay. Selected-state pickers (Analysis Period, Home grain) stay on their own sheets. |
| `manageSubcategoriesHref` | `ui/components/masterManagePaths.ts` | Subcategories list + optional `categoryId` scroll deep link from Subcategory sheet gear |
| `useReopenSheetAfterManageGear` | `ui/hooks/useReopenSheetAfterManageGear.ts` | Sheet-gear → Manage → Back reopens that picker; gate in `manageGearReopenGate.ts`. Latest `openSheet` lives in a ref so inline `onReopen` cannot consume the gate on closeSheet re-render. |
| `TransactionForm` + builders | `ui/components/TransactionForm.tsx`, `buildTransactionInput.ts`, `buildAccountInput.ts` | Txn/account save payloads. Account form chrome is `AccountForm.tsx`. Recurring payload is `ui/recurring/buildRecurringTemplateInput.ts`. Recurring editor is `ui/recurring/RecurringTemplateForm.tsx` (god file — read fully; do not fork). |
| `TransactionLedgerCard` | `ui/components/TransactionLedgerCard.tsx` | **Single-account** ledger row (month / Recent / statement). Multi-account lists use `GlobalTransactionLedgerCard`. Do not mix them. Green tick = hand flag OR `bankCheckTick` (`showsReconciledTick` from `domain/bankCheck`) — one badge, never two. Signed cashback ₹ under the amount when `cashbackPercentBp` is set (`ledgerSignedCashbackMinor` from the cash-flow `amountMinor`); amber pill from `ledgerPills` — `5%*0.25 CB` when the stored point value is not ₹1.00, plain **N% CB** at ₹1.00, bare **0% CB**; omit both when no rate — never **No CB**. Caption colour is `cashbackCaptionColor`. Link (`link-outline`), attachment (`document-attach-outline`), and source (SMS / recurring / excel from `transactionSourceIcon`) marks sit side by side in one in-flow bottom-right row (Ionicons `TRANSACTION_SOURCE_ICON_SIZE` 15) — not absolute over remarks. |
| `LedgerDaySectionList` | `ui/components/LedgerDaySectionList.tsx` | Day-sectioned txn lists. Pair `LedgerDaySectionHeader` + `ledgerDaySections.ts`. Date pill + bridge + Net wrap are **siblings** on that header (`inlineWrap` `maxWidth: 55%` is vs the full row). Do **not** wrap Net in a nested column — it shrinks the pill on every list. Cashback-report day CB is a **second line under that row** (right-aligned, same pad as Net) — never inside the Net wrap. Cashback date list bleeds like `TransactionDrillList` so the header pad is the screen inset. Bleed empties wrap `LedgerDaySectionListEmpty`. Drill lists (`TransactionDrillList`) cannot nest this SectionList — reuse **`LedgerTxnDivider` / `LedgerTxnRows`** on Screen `background` (do not `gap` cards on overlay `surface`). |
| `AccountLedgerTxnListScreen` | `ui/accounts/AccountLedgerTxnListScreen.tsx` | Month + Recent list host — keep those routes thin. |
| `TransactionFilterSheet` / `sheetLayoutReadyOnOpen` | `ui/components/TransactionFilterSheet.tsx`, `overlaySheetReady.ts` | Search filter sheet. Do not hold chrome for stale `Keyboard.metrics()`. Seed draft on the opening render (not `useEffect`). Still blur + dismiss before open. Enter waits for Modal `onShow` then first card `onLayout`. In-sheet **Search…** is `SearchQueryField` (no `onClose`, no autoFocus — X clears the query only, not ticks / not **Clear all**) + **Clear all** chip; **Filters ▾** jump (`ActionOptionSheet` + `CenteredOverlay` `scrollRef`); type **↓ Exp · ◈ Inv · ↑ Inc · ⇄ Trf** (same wrapping `Chip` well as Account / Payee). |
| `TransactionFormCategoryPair` | `ui/components/TransactionFormCategoryPair.tsx` | Category · Subcategory UI + gears — **Transaction + Recurring** (do not fork a second pair) |
| `masterOptionLabel` | `ui/components/transactionFormOptionLabels.ts` | Emoji + name **in the option string** for master **picker** rows (category / sub / payee / mode). Transaction form, Recurring (local copy still in `RecurringTemplateForm` — do not merge that god-file unless already editing it), Budget Add/Edit sheets. Budget **cards** use `LeadingEmoji` + bare name (`budgetCardIcon` in `features/budget/ui/budgetPaint.ts`). Do not prefix icons by hand. |
| `TransactionSearchActiveChipStrip` | `ui/components/TransactionSearchActiveChipStrip.tsx` | Removable filter pills on `/transactions/search` (browse + link — do not fork). Full label, one line; row scrolls. Do not restore `maxWidth` / label `flexShrink` (ellipsis). Shared `horizontalChipNoTruncate`. |
| `SearchQueryField` | `ui/components/SearchQueryField.tsx` | Every **Search…** box (Settings, SMS, Filters, SelectField, Tags). `onClose` = dismiss the box. Omit `onClose` = typed × clears text only (not the pick). `hideSearchKeyboard` + `SearchQueryClearButton` blur then dismiss so a closed IME does not reopen. × slot width is always reserved (first character must not shrink the input). `useBufferedTextInput` — do not pass controlled `value`. Do not fork a second Search… well. Page Notes/T-id is `TransactionSearchQueryField`. |
| `TransactionSearchQueryField` | `ui/components/TransactionSearchQueryField.tsx` | Search + Apply cashback **Search transactions** header well (search icon + query + ×); fields are chosen in Filters → Search fields. Same buffer + reserved × slot as `SearchQueryField`. Do not copy the well. |
| Manage lists | `ui/components/ManageListToolbar.tsx`, `ManageSortableList.tsx`, `MasterEditorModal.tsx`; **`ui/masters/`** `SimpleMasterManageScreen.tsx`, `simpleMasterConfigs.ts`, `SimpleMasterSettingsRoute.tsx`, `ManageListEmpty.tsx` | Settings master manage. Type-to-find: search icon + `SearchQueryField` + `matchesSearchQuery`. Toolbar **+** is `add-outline` (same as Home / ledger). Drag off while a query is typed. True empty uses shared `EmptyState` + **Add …** (`ManageListEmpty`). Search miss stays **No matches**. Do not fork a second Search… well or empty card. Do not drop SimpleMaster files into `ui/components/`. Generic editor-extra slots (`extraInvalidTitle` invalid-dialog title, default `'Could not add'`) — feature `enhance*` wrappers pass their own copy; do not hardcode feature titles in the screen. |
| `GradientSurface` | `ui/components/GradientSurface.tsx` | Card / Settings / manage row gradients |
| `HubActionCard` | `ui/components/HubActionCard.tsx` | Backup & Restore nested hubs (Excel, Full backup, Attachments). Tones: `primary` blue, `export` green, `masters` amber. Palette: `hubActionCardTone.ts`. Do not copy a local Excel/Full-backup action card. |
| `HomeBalancesSummary` / `HomePeriodFlowWidget` | `ui/components/HomeBalancesSummary.tsx`, `HomePeriodFlowWidget.tsx` | Home swipe widgets 1 & 2 — shared `HOME_WIDGET_CARD_HEIGHT` shell in `homeScreenStyles.ts` |
| `FilterChipStrip` | `ui/components/FilterChipStrip.tsx` | Single-select chips (Home types, Cards hub, Analysis breakdown, Budget flow, Budget category-board grains, **Categories + Subcategories** All/Expense/Income) via `selectedKey`. Tones: blue / green / amber / red / **purple** (Intelligence; Cards Trackers cycle). Kind chips: All=`blue`, Expense=`red`, Income=`green` (`ui/masters/kindFilterChips.ts`). Per-chip `selected` wins (`isFilterChipSelected`) so several chips can fill at once (SMS inbox cycling row). Optional `count` badge (Recurring, Budget). Omit `onPress` for a display-only chip (SMS inbox match count — number only, selected paint so the figure is white). Optional leading `emoji` and nested `onClear` X (Budget Categories pill — X does not open the sheet). Home **Accounts:** row uses `fill` so the strip scrolls in leftover width. Full label on the scroll row (`horizontalChipNoTruncate`) — do not cap chip width. Do not restyle Cards / Settings chips as a side-by-side title unless asked. Do not `setLoading(true)` on Categories kind tap (unmounts chips + list). |
| `AccountCard` | `ui/components/AccountCard.tsx` | Home `variant="home"` + Settings list. **Balance / Outstanding** well uses `MoneyText` `signed` (`+/−`). Home 2×2 period cells: one line `amt (n)` via `ledgerPeriodFlowLineDisplay`, **same type style as Last txn date** (`metricVal`), shrinks to fit. Do not put count back on a second `N txns` line. Settings manage cards are a separate layout (not this home 2×2). |
| `LastTxnMetricTitle` | `ui/components/LastTxnMetricTitle.tsx` | Last-txn well title: `Last txn (3 days ago)` via `RelativeDayHint` + optional reconciled tick. Home + Settings → Accounts. Tick never shrinks; purple hint does. Copy helper: `lastTxnMetricTitleLabel.ts`. Do not fork another days-ago title. |
| `RelativeDayHint` | `ui/components/RelativeDayHint.tsx` | Purple days-from-today (`today` / `N days ago` / `in N days`). DateField, txn form/detail, recurring start, Analysis sheet, Last-txn titles. Copy SSOT: `formatRelativeDayFromTodayLabel`. Unit word: `relativeDayUnitWord` (always lowercase). |
| `signedCashFlowAmountDisplay` | `ui/presentation/cashFlowAmountDisplay.ts` | Signed +/− amount text + polarity colour — **Home widget + account cards + account month hub + day-header Net + Search scroll Exp/Inv/Inc/NET**. Home account-card 2×2 + month-hub Exp/Inv/Inc/Trf/Net use `ledgerPeriodFlowLineDisplay` (`amt (count)`). Search **Trf** uses `homePeriodFlowLineDisplay` (unsigned volume, transfer colour). Day-header Net pill uses `ledgerDayHeaderNetDisplay` (`Net amt (count)`). Do not fork a second `amt (n)` string or go back to unsigned `formatMoneyMinor` on that pill. Transfer chrome label is **Trf** (`ledgerPeriodFlowLabel`) — never **Xfer**. |
| `ledgerDayTypeCountSegments` | `ui/presentation/ledgerDayTypeCounts.ts` | Catch-up + Excel import day-header type counts. **Exp / Inv / Inc / Trf** — drop zeros; mixed days append `·` total. Spoken label for a11y. Do not inline `E / I / T` again. |
| `stockBalanceAmountDisplay` | `ui/presentation/cashFlowAmountDisplay.ts` | Stock +/− (opening / current / closing / Home Balance·Outstanding·Net / type-group sum). Same helper as signed cash-flow. Do not paint those with unsigned `formatMoneyMinor`. |
| `formatTransactionLinkLabel` | `ui/presentation/transactionLinkLabels.ts` | Link picker / form chip / detail chip (`T-id · date · amount`). Pass **form / primary** `amountMinor` + `type` — do **not** pass already cash-flow-signed list `amountMinor` (double-flips a spend). Spend − / refund + / income + / transfer unsigned (same as global ledger cards). |
| `recurringListAmountDisplay` | `ui/recurring/recurringListAmount.ts` | Recurring list amount — same sign/colour as catch-up / global ledger card. |
| `buildRecurringListFilterChips` / `filterRecurringTemplates` | `ui/recurring/recurringListFilter.ts` | Settings → Recurring **All / Active / Ended / Paused** chips + filter + icon/pill paint. Ended = last scheduled date on/before end has been crossed (`domain/recurring/scheduleEnd.ts`); Paused wins. Chrome is `FilterChipStrip`. Do not fork a second status filter. |
| `countBudgetsByFlow` / `buildBudgetFlowChips` | `features/budget/domain/flow.ts`, `features/budget/ui/budgetFlowChips.ts` | Budget Expense / Income / Investment counts. Same `FilterChipStrip` `count` badge as Recurring. Count = saved rows (parent + leftover slice), not the visible grain window. Do not fork a second Budget chip strip. |
| `defaultCollapsedBudgetGrains` / `BudgetFillTitle` / `BudgetFillMetrics` | `features/budget/ui/budgetGrainCollapse.ts`, `BudgetFillRow.tsx` | Empty time-box sections start collapsed. Parent title row (emoji/name/`BudgetLinkedMark` when `budgetShowsLinkedMark` / %) sits beside a vertical ⋮ (`budgetParentMenuItems` / `BudgetParentMenuSheet` — Attach chrome). Spent/bar well is full width. Linked mark is display-only orange `link-outline` after the category name (time parent card + category-board header); open **Linked (N)** from ⋮ only — do not put tappable Add/Linked chips on the card. Do not wrap cards inside the grain header card. |
| `WeekdayMaskPills` | `ui/recurring/WeekdayMaskPills.tsx` | Recurring **Weekly (multiple days)** Mon–Sun row. One nowrap equal-flex row so Sun cannot wrap. Do not inline another weekday chip row in `RecurringTemplateForm`. Not `FilterChipStrip` / type chips / Analysis pills. |
| Recurring tags | `recurring_template_tags` + `RecurringTemplateForm` `MultiSelectPillRow` | Same tag chips as Add transaction. Catch-up Accept / Edit→Save copies `tagIds`. Do not add link / files / SMS / reconciled on the rule. |
| `KeyboardAwareScroll` | `ui/components/KeyboardAwareScroll.tsx` | Form soft-keyboard scroll — only measure descendant TextInputs (sibling search route must not trigger scroll). Nested lists (Remarks suggestions) isolate with RNGH `ScrollView`, not by disabling this scroll. `useSuppressPreKeyboardFocusScroll` is the only `scrollEnabled={false}` lock (SMS Helper “+” chips) — counted, Android-only. |
| `ViewOnlyHintStrip` | `ui/components/ViewOnlyHintStrip.tsx` | Read-only detail banner (default “View only page · Tap Edit…”). Pass `message` when there is no Edit (archived-account txn). **transaction + recurring template + account notes read** — do not fork |
| `smsRescanCopy` | `ui/sms/smsRescanCopy.ts` | SMS inbox + Helper **user words**: row **Dismiss** / header **Dismiss all**; Hard refresh must say **dismissed SMS will be shown again**. Storage fingerprint state stays `cancelled`. Do not call SMS hide **Cancel** (catch-up keeps Cancel / Skip). |
| SMS inbox parse filter | `domain/sms/inboxParseFilter.ts`, `ui/sms/SmsInboxParseFilterRow.tsx` | Parse-quality chips (Account / Date / Time / Amount). There is **no** function named `inboxParseFilter`. Barrel: `SMS_INBOX_PARSE_FILTERS_OFF`, `cycleSmsInboxParseFilter`, `filterSmsInboxCandidatesByParse`, kinds. Bucket helpers stay on the file for tests. Labels in `smsInboxParseFilterPaint.ts` (own chip model — do not import `FilterChipItem` there). Chrome is `FilterChipStrip` `fill` + display-only count `FilterChip` on the right (number only, selected so the figure is white; `formatGroupedCount` + `amountDisplayFormat`; includes Search). Doorway `?accountId=` is separate. **Dismiss all** ignores these chips. Do not put chip state in the URL. |
| `formatMessageDateFarLabel` | `domain/sms/messageDateMismatch.ts` | SMS inbox **N days far received vs parsed** (native tray omits parse cautions). Far rule: parsed date vs arrival — date-only > 1 calendar day; with time > 24h. Do not reuse `RelativeDayHint` (that is days-from-today). Do not shorten back to `N days far` or `Date far from received`. |
| `useAttachmentsZipImportConfirm` / `useAttachmentsZipOverwriteConfirm` | `ui/attachments/useAttachmentsZipImportConfirm.tsx`, `useAttachmentsZipOverwriteConfirm.tsx` | After pick: rematch confirm, then overwrite if files exist. Both wrap `useCountWarningConfirm` — do not copy a third promise+WarningDialog. Copy: `attachmentsZipImportCopy.ts` / `attachmentsZipOverwriteCopy.ts`. |
| `attachmentParentHref` | `ui/attachments/attachmentParentHref.ts` | All-attachments **T-12** / note label → `/transactions/{id}` or `/accounts/{id}/notes`. Filename still opens fullscreen. |
| `CountCell` / `CountGrid` / `CountSplitCard` | `ui/components/CountCell.tsx` | Compact count well (number on top, small label). `CountGrid` + `CountCell` = separate wells (Create backup / Restore). `CountSplitCard` = one well with vertical dividers (All attachments). Integers use `formatGroupedCount` from `domain/money` (Settings amount grouping, **no decimals**). Pass `amountDisplayFormat`. Tones: `exp`/`inc`/`inv`/`xfer` (money), `ok` (green), `warn` (amber). Color the **number only** unless `selected` (soft well wash). Do not use `FieldLabel` for these counts. Excel export uses shared `CountCell`/`CountGrid`; its per-account I/E/T cells and Excel import still keep local wells (import ungrouped). |
| `AttachmentsAllScreen` / `AttachmentsAllListRow` | `ui/attachments/AttachmentsAllScreen.tsx`, `AttachmentsAllListRow.tsx` | Host + one list row. Route stays thin. Summary + sort live in the list header (scroll away). Three full-width `CountSplitCard`s (stacked). Do not squeeze these onto one row — large counts clip. Reloads on focus (`useFocusEffect` + `useSoftRefreshLoading`) so re-attaching a missing file updates when you come back — do not go back to mount-only `useEffect`. Filename tap still opens fullscreen. Rename is **not** on the list row — only fullscreen `create-outline`. |
| `filenameExtension` / `filenameStem` / `applyAttachmentRename` / `shareHandoffFilename` | `domain/attachments/filename.ts` | Last suffix + name without it + stem-only rename (keeps extension). Share/Open last-segment display name. All attachments shows stem + extension pill. Do not parse dots in the screen. Do not rewrite `storage_key` to rename. |
| `copyAttachmentForSystemShare` | `ui/attachments/shareHandoff.ts` | Cache copy named `original_filename` for Share / Open. Disk stays `attachments/{uuid}`. Do not copy into `attachments/temp`. |
| `AttachmentFullscreen` | `ui/attachments/AttachmentFullscreen.tsx` | Shared viewer. Photos: top-bar **open-outline** Open in system app (same `openAttachmentWithSystemApp` as PDF) + floating **− 100% +** (tap % to reset; Zoomable ref) + pinch/double-tap. PDF/other keep the body Open button. Missing: hint only. Open and Share unmount the viewer via `useHideOverlayForSystemScreen` before the system app / share sheet, and show it again when that screen closes. Do not add a second zoom library. |
| `AttachmentRenameOverlay` / `useAttachmentRename` | `ui/attachments/AttachmentRenameOverlay.tsx`, `useAttachmentRename.tsx` | One rename sheet (`CenteredOverlay` + `TextField` + `FormFooter` `safeArea={false}`). All attachments preview + view-only transaction detail persist immediately (`AttachmentReadSection`). Edit form/notes patch the draft until Save. Fullscreen `create-outline` (same as txn/note **Edit**) calls `onRename={openRename}`. Do not put rename on the All attachments list row. Do not nest a second Modal inside `AttachmentFullscreen`. Viewer sync after draft change is `nextVisibleAttachmentDraft`. |
| `formatAttachmentBytes` | `domain/attachments/bytes.ts` | KB → MB → GB (1 decimal) for All attachments, Attachments backup, and full-backup summary. `importExport/fullBackup` re-exports. Do not copy a local `formatBytes`. Excel export still uses always-MB `formatAttachmentBytesAsMb`. |
| `attachmentAggregates` | `domain/attachments/aggregates.ts` | All-attachments cards: file count, found / not found, unique txns (all / found / missing), size (missing = 0 bytes). |
| `listTransactionAttachmentLabels` | `storage/local/attachments.ts` | Batch T-id map for All attachments. Pair with `listAccountNoteAttachmentLabels`. Do not `getFirstAsync` per row in the screen. |
| `attachmentIsMissing` / `MISSING_FILE_LIST_LABEL` | `domain/attachments` | Linked record, file bytes gone. Strip + All attachments grey + warning mark. Do not invent a second “missing” string. |
| `toAttachmentDraftItems` | `ui/attachments/toAttachmentDraftItems.ts` | Stored-row → draft + disk presence (read + Edit). Uses storage for bytes; domain only owns the draft type. Do not put this in `domain/`. Pair with `AttachmentFormSection` / `AttachmentReadSection`. |
| `selectAttachmentsAllFilter` / `filterAttachmentsAll` / `attachmentsAllFilterEmptyCopy` | `ui/attachments/attachmentsAllFilter.ts` | All attachments split-card filter (overview = all; Found / Not found tap-again = all) + empty-filter copy. Chrome is `CountSplitCard`. Do not add a `FilterChipStrip` on this page. |
| Cash-flow calendar | `ui/analysis/AnalysisCalendar.tsx` | Composer. Grid: `AnalysisCalendarGrid`. Chrome: `AnalysisCalendarChrome`. Landscape: `AnalysisCalendarLandscape`. Washes + month chips: `calendarChrome.ts` (`buildCalendarSummaryItems`, `calendarTypeKpiMatrixFromItems`). Type KPI matrix: `AnalysisCalendarTypeKpiMatrix` (portrait, **locked** — do not revert to chips). Domain: `domain/analysis/calendarView.ts` (`filterCalendarLinesForSummary` for chip/column → month sheet; Type KPIs: `sumCalendarTypeKpis` → Inflow / Outflow / Net + `(count)`). Reuse `TransactionDrillList` — do not fork a second list (full-page `TransactionDrillPage`; landscape pane `AnalysisTransactionPane`). List pages 40 + Load next (`analysisSheetPaging.ts`); pass the full sorted list from `useAnalysisTransactionSheet` (rebuilds after Edit/Back; rows that no longer match drop off). Portrait day/chip pushes full-page `/analysis/transactions` (the route rebuilds the tap query on its own load; stays mounted on Back so scroll + paging stay). **Hide the shared Analysis period bar** (`showPeriodField: false` in `analysisScopeChromeFlags`) — month nav is the only period control; keep Account + Category chips. Portrait uses the same 12px Screen inset (do not re-add edge bleed — it clips Monday). Never `require('expo-screen-orientation')`. Do **not** merge Type/Cash-flow pills with Investments report pills (different labels + `radii.pill`). Do **not** merge this 3×3 fold with `AnalysisMatrix`. Landscape weeks: min height for 3 Type lines + clip overflow (never `minHeight: 0` — amounts bleed into the next week). Landscape day/chip tap **stays landscape** and hosts `AnalysisTransactionPane` in the 75% pane. Do not stack CenteredOverlay on the landscape Modal. Txn detail is still portrait; Back restores landscape + the rebuilt list (`restoreLandscapeRef` + parent `useReopenSheetAfterManageGear` — pane must not own that gate); scroll + Load next survive the Modal unmount in `useAnalysisTransactionSheet` (`hostedRestore` / `onSnapshotChange`). Rail/Android Back dismisses the list first. |
| `AnalysisCategoryDonut` / `buildCategoryDonut` | `ui/analysis/AnalysisCategoryDonut.tsx`, `categoryDonut.ts` | All-categories **Category share** donut (`react-native-svg`): top `CATEGORY_DONUT_TOP` (palette length) + **Others**. One token-derived palette + `colorByCategoryId` feeds both the ring and the list legend dots (`AnalysisHubCategoryList` `dotColorByCategoryId`). Slices at `CATEGORY_DONUT_LABEL_MIN_FRACTION` (5%) get an outside **%** + leader/arrow in the slice colour (`donutCallouts`). Drag around the ring to rotate (`donutRotationAfterDrag`). Slices are **not** tappable — SVG stroke hit-boxes open the wrong slice; list rows still open `useAnalysisTransactionSheet`. Do not add a second chart palette or chart dependency. |
| `AnalysisCategoryTrend` / `categoryTrend` / `analysisFlowSolid` | `ui/analysis/AnalysisCategoryTrend.tsx`, `categoryTrend.ts`, `analysisFlowColors.ts` | Categories report **Category trend** line (`react-native-svg`): one point per window period, same order as the matrix columns. Series = `matrixColumnTotals` of the rows on screen — Category chip = that category, else the all-categories total. Pure geometry in `categoryTrend.ts`; the plot is as wide as the matrix columns and **scrolls horizontally** when the window is longer than the card (`categoryTrendContentWidth`, `CATEGORY_TREND_MIN_CELL_W` = matrix column width) so labels never squeeze. **Pinned Y-axis** + bottom **X-axis**; Y labels via `formatCategoryTrendAxisAmount` (`2k` / `100k`, not L/Cr, no ₹). Flow colour is single-owner `analysisFlowSolid` (also used by `AnalysisMatrix`) and column totals single-owner `matrixColumnTotals` (`domain/analysis/aggregation.ts`, also the matrix footer). One period = one dot; empty table = no chart. Do not add a second chart palette, chart dependency, or a second totals fold. |

Feature UI folders (do not re-home): `ui/sms`, `ui/recurring`, `ui/analysis`, `ui/cards`, `ui/accounts`, `ui/attachments`, `ui/masters`, `ui/excel`, `ui/backup`, `ui/pin`, `ui/notifications`, `ui/orientation`, `ui/calculator`. Import Analysis / Cards **by path** — those folders have no `index.ts` barrel.

---

## 5. SHARED UTILITIES, HOOKS & VARIABLES

> **AI RULE:** Before creating a utility, hook, helper, constant, or service, check this section and the codebase.

### 5.1 Shared variables / tokens (reuse — do not invent duplicates)

| Symbol | File | Notes |
|---|---|---|
| `APP_NAME` | `ui/branding.ts` (re-export of `domain/branding`) | Chrome eyebrow / product display name: `Where'd my money go (WM$G)` |
| `APP_SHORT_NAME` | `domain/branding.ts` (also `ui/branding`) | **WM$G** — SMS permission copy, Excel workbook `creator`, template Instructions title, full-backup file prefix (`WM$G-backup-…embackup`). Do not hardcode `Expense Manager` on those surfaces. |
| `colors`, `moneyFlow`, `settingsSectionAccents`, `rgbaFromHex` | `ui/theme/tokens.ts` | Canvas, polarity, Settings group accents. **Action blue is two roles:** fill hex `PRIMARY` (`#1d4ed8`) as `primary` (solid account pills, selected FilterChip, focused Home tab); on-navy ink `PRIMARY_INK` (`#6bb6ff`) as `primaryInk` (labels, outline chips, Button / dashed-button text). `accentBlue` / `switchGlyphOn` **alias fill** `primary`. `primaryGlow` / `primarySoft` / `accentBlueSoft` / `btnPrimaryBorder` / Settings Data solid **derive from ink**. Fill ladder `primaryA*` stays on `PRIMARY` (selected `primaryA92`). Same derive: `moneyPositive` → success ladder + income heatmap; `moneyNegative` → danger ladder + expense heatmap; `moneyFlow` borders are `successA40` / `dangerA40` / `slateA40`. `docs/COLOR-USAGE-AUDIT.md` is **stale** (2026-08-26 “19 files with hex”); hex lives in tokens. Role-named rungs (`primarySoft`/`primaryGlow`/`btnPrimaryBorder`, all `switch*`, `btn*`, `scrim*`, `calendar*Soft`, `accent*Soft`, …) were kept so each element stays independently re-themeable. Do not reintroduce `#3d82ff` or `61, 139, 255` on everyday chrome. Android tray `#00B4FF` is OS tint, not in-app chrome. Warning / danger / money: `btnWarning*`, `btnDanger*`, `moneyPositive`/`moneyNegative` — no gold `#f0c14a`, Material yellow `251,191,36`, pastel chip text, or extra-red `220,60,60`. |
| `radii`, `space`, `fonts`, `fontSize`, `iconSize`, `textStyles`, `layout` | `ui/theme/tokens.ts` | Spacing / type / screen padding. Corners: `card` 18 (cards), `md` 14 (fields), `sm` 12 (compact wells / Excel interiors / SMS keyword + and reset), `pill` 9999 (circles / chips / FormFooter Buttons). Type: Excel + form amount + calculator use `fontSize` keys only (`xs`…`5xl`, `emoji`). Do not invent 9 / 25 / 32 / 36 / 40. Form amount is `4xl`; calculator result is `5xl` (same as Settings format preview). Icons: `header` 22, `chevron` 18, `empty` 28, `close` 18 — do not invent 14 / 16 / 20 / 26 on those jobs. Analysis period / calendar / hub carets use those keys. Calendar month-arrow wells stay **36×36** (not `HeaderIconButton`). |
| `cardGradients`, `screenCanvasGradient` | `ui/theme/tokens.ts` | Via `GradientSurface` / `Screen` |
| `motionDuration`, `motionStagger`, `motionDistance`, `motionEasing`, `overlayExitDuration`, `toggleSpring` | `ui/motion/tokens.ts` | Single motion clock. Fade / push / sheet plus named **`toggleSpring`** `{ damping: 28, stiffness: 420, mass: 0.4, overshootClamping: false }` (Toggle bounce only — do not convert to `withTiming`). Overlay + calculator sheet travel is **`motionDistance.card` = `screen` = 72** (do not restore 36 — it reads as no motion). Do not invent a Cards/Search-only distance. |
| `stackMotion`, `tabMotion` | `ui/motion/navigation.ts` | Expo Router transition presets |
| `MotionView` | `ui/motion/MotionView.tsx` | In-screen fade for intrinsic-height sections (Home cards, Analysis report body inside ScrollView; optional `style`). Do **not** wrap a flex-fill list (Search / Apply cashback %) without `flex: 1` — unstyled Animated.View collapses it to 0 height. Copy Search `resultsWrap`. |
| `SwapFadeView` / `useSwapFadeStyle` | `ui/motion/SwapFadeView.tsx` | Replay a 140ms opacity fade when a `swapKey` changes in place (Analysis window/scope, Cards filter, Budget view/flow/grain, Home period/type filter, Excel steps, WarningDialog copy, Screen wash). Skips first paint; never remounts children; reduced-motion safe. Do not use for per-row list animations, search typing, or background refreshes. |
| `DisclosureChevron` | `ui/motion/DisclosureChevron.tsx` | One forward chevron rotated 90° over the fade clock for expand/collapse headers (Budget grain, Analysis hub/matrix, Cap buckets). Do not swap `chevron-forward` / `chevron-down` glyphs. Pair revealed bodies with `MotionView` (no layout/height animation or `LayoutAnimation`). |
| `useModalShowFade` | `ui/motion/useModalShowFade.ts` | Native full-screen Modal fade driven by `onShow` + `useOverlayMount` exit (PIN lock, attachment viewer). Starts hidden on native so the clock is not spent off-screen; resets after the exit hold so a remounted Modal waits for its own `onShow`. Do not attach Reanimated `entering` inside a fresh `animationType="none"` Modal. |
| `SCHEMA_VERSION` (=38), `DATABASE_NAME`, `PHASE_A_TABLES`, `PHASE_A_PRODUCT_TABLES` | `storage/local/schema.ts` | Schema truth. v28 = `budgets`; **v29** = `bill_trackers*` (`features/billTracker`, discardable, `CREATE IF NOT EXISTS` — no wipe); **v30** = `cashback_rate_set` (blank ≠ 0% on txns + recurring); **v31** = `idx_transactions_recurring_occurrence` (one recurring post per template + date); **v32** = `cashback_cap*` (`features/cashbackCap`, discardable); **v33** = `sms_mappings` (`features/smsMappings`, discardable); **v34** = drop retired SMS autofill tables; **v35** = `payee_aliases` (`features/smsPayeeAliases`, discardable); **v36** = `reward_point_value_paise` on accounts + transactions (`features/rewardConversion`, discardable; ALTER DEFAULT 100); **v37** = `bank_check_days` (saved bank amount per account per day, `CREATE IF NOT EXISTS`); **v38** = `accounts.minimum_balance_minor` (nullable non-card floor, idempotent ADD COLUMN). `PHASE_A_PRODUCT_TABLES` = tables minus `schema_migrations`. |
| `SHOW_DATA_MODE_ONBOARDING` | `storage/mode/dataModeFlags.ts` | Currently `false` |
| `MASTER_TYPES`, `MASTER_SCOPE_SWITCH_TYPES`, `MasterType` | `domain/masters` (re-exported storage) | Six master kinds; five Settings switches |
| `STARTER_*`, `DEFAULT_SMS_KEYWORDS` | `storage/local/masterSeeds`, `smsKeywordDefaults` | Seeds |
| `FULL_RESCAN_DAYS` (90), `FULL_RESCAN_MAX_MESSAGES` (100) | `domain/sms/syncWindow.ts` | SMS rescan window |
| `ANALYSIS_REPORT_IDS`, `ANALYSIS_REPORTS`, `ANALYSIS_HUB_GALLERY` | `ui/analysis/analysisReports.ts` | Report gallery |
| `ANALYSIS_MATRIX_*` / `analysisMatrixRowAlign` / `cashbackRatesRowHeight` | `ui/analysis/analysisMatrixChrome.ts`, `cashbackRatesRowHeight.ts` | Matrix row box. Sticky split: same `height` on label + data (do not nest that height on a bordered child). Column wells: row-major `analysisMatrixRowAlign`. |
| `ANALYSIS_FLOWS`, `isAnalysisFlow` | `domain/analysis/lines.ts` | Type-chip allowlist including **`all`**. Chip picker list is inlined in `AnalysisChrome` (`FLOW_OPTIONS`) — do **not** `ANALYSIS_FLOWS.map(newHelper)` at module load (Metro HMR leaves new named exports undefined and crashes the tab). Copy helper: `analysisFlowChipLabel`. |
| `calendarTransactionSheetHost` | `ui/analysis/calendarSheetHost.ts` | Day/chip list: `modal` in portrait, **`hosted` inside the landscape Modal** (never nest `CenteredOverlay`). Rail/Android Back = `landscapeOverlayBackAction`. |
| `emptyHomePeriodFlowTotals`, `HomePeriodStatLine`, `HomePeriodFlowTotals` | `domain/money/homePeriodTypes.ts` | Shared Home line/totals shapes. Barrel exports these from here — do not import them across `cashflowScope` ↔ `homePeriodSummary` (Metro require-cycle). |
| `RECENT_TXN_PAGE_SIZE` (50) | `ui/components/recentTxnPaging.ts` | Recent list paging |
| `ANALYSIS_SHEET_PAGE_SIZE` (40) | `ui/analysis/analysisSheetPaging.ts` | Analysis/Budget/Card drill list first page + Load next. Parents pass the **full** sorted list — do **not** `.slice(0, 40)` at open. Cashback report lists the full set (no pager). |
| `captureAnalysisSheetTxnRestore` / `captureListScrollRestore` | `ui/analysis/analysisSheetTxnRestore.ts` | Drill-list Back snapshot: keep Load next + scroll Y while a restore is pending (`TransactionDrillList`; landscape hosted snapshot lives in `useAnalysisTransactionSheet`). Full-page drill routes stay mounted on Back; other full-page lists (Cashback amount, Search, Global, ledger) use `captureListScrollRestore` + `useRestoreTxnListScroll`. Dismiss / new list starts at the top. Do not snapshot rows. |
| `useRestoreTxnListScroll` | `ui/analysis/useRestoreTxnListScroll.ts` | Capture Y before pushing a txn; restore when content is tall enough. Filter change on Cashback clears the snapshot (`clearRestore`). |
| `analysisLinesForSheetQuery` / `analysisSheetPaintFromQuery` | `ui/analysis/analysisTransactionSheetQuery.ts` | Analysis drill **tap** (category / day / chip / **cashback-rate** / **breakdown-field**) → matching rows. Rebuild from latest lines after Edit/Back. Do not snapshot `transactions` in a screen. Called from `useAnalysisTransactionSheet` (landscape pane) and `AnalysisDrillTransactionsScreen` (full-page route). |
| `searchEmptyBody` / `searchResultCountLabel` / `searchResultTotalsVisible` | `ui/presentation/searchEmptyCopy.ts` | Search empty copy + count caption **centered** under the search field, **above filter chips** (**N transactions** idle / **N matches** with query or filters, including 0). Flow strip (`LedgerPeriodTotalsRow` `scroll`) only when `searchResultTotalsVisible` (count > 0). `fontSize.sm`. Full history — do not mention newest-N or Load next. Do not restore `searchPoolCap`. Count uses `formatGroupedCount` + profile `amountDisplayFormat`. Transfer label is **Trf** (`ledgerPeriodFlowLabel`) — never **Xfer**. Search NET title is **NET (Exp+Inv+Inc)** (`ledgerPeriodNetFormulaParts` — Exp/Inv/Inc in flow colours; Trf not in Net). |
| `listRefreshPaint` | `ui/presentation/listRefreshPaint.ts` | Shared last-paint gate: `loading` → spinner; `error` + 0 rows → `LoadErrorState`; 0 rows → empty; else **list** (even when `error` is set → inline error). Consumers: Settings → Accounts (`accountsSettingsPaint` wrapper), Transactions tab, Search, account-wise master picker (`MasterAccountPicker`), Analysis cashback cap buckets, All attachments, Excel export, Create backup, Attachments backup counts, Analysis hub/reports, Budget tab, Cards hub (`cardsHubPaintGate` — extend tracker-fail banner; do not invent a tracker paint cache), card/tracker detail, cycle log, Recurring list/catch-up/Detail+Edit, SMS Helper + SMS mappings, Settings hub, Master scope, SimpleMaster + categories/types/subs, Display prefs (`ProfileSettingLoadGate`), App PIN, **Settings → Bill trackers**. Catch: `setError` only. Do not invent a second paint cache. |
| `analysisChromeWindowCaughtUp` / `analysisHeavyBodyBusy` | `ui/analysis/analysisHeavyPaint.ts` | Cashback amount/rates: keep period+chips, spinner the body until the loaded window matches the field. `analysisReportDefersHeavyBody`. Do not unmount on tab re-focus (that stays `listRefreshPaint`). |
| `horizontalChipNoTruncate` | `ui/components/horizontalChipNoTruncate.ts` | Sideways-scroll chip rows: full label, no `maxWidth` / label shrink. Search applied filters + `FilterChipStrip` + Search flow totals cells. Do not use on wrapping chip wells. |
| `categorySearchFlowGroup` / `groupFilterChipsByFlow` | `ui/presentation/transactionSearchLabels.ts` | Filter sheet **Category** + **Subcategory** subsections only (Expense · Investment · Income). Do not group Account / Payee / Tags the same way. |
| `visibleFilterSheetChips` / `FILTER_SHEET_JUMP_SECTIONS` | `ui/presentation/filterSheetSearch.ts` | Filter-sheet option Search… (Account / Category / Subcategory / Payee / Payment mode / Tags). Keep selected chips visible; hide empty long lists while searching. Jump-to-section catalog + `filterSheetSectionScrollY` (`space[8]`, same as Subcategories / Linked). Do not invent a second matcher — `matchesSearchQuery`. |
| `searchLoadAccountId` | `domain/transactions/transactionSearch.ts` | One selected account → load that account only; none or 2+ → full ledger then client filter. Not a 400-row window. |
| `categoryIdsNarrowedBySubcategories` | `domain/transactions/transactionSearch.ts` | Search category/subcategory: a subcategory pick narrows **only its parent**. Pass subcategory→parent map into `matchesTransactionSearch`. Do not global-AND subcategory across every selected category. |
| `TRANSACTION_SEARCH_FIELDS` / `matchesTransactionSearchQuery` / `toggleTransactionSearchField` | `domain/transactions/transactionSearch.ts` | Search box matches selected row fields (default all: Account · Category · Subcategory · Remarks · Payment mode · Payee · Tags · Cashback · Amount · Transaction ID). Amount matches plain + Indian/Western grouped (`1000` / `1,000`). `filters.searchFields`; custom subset = active group; empty subset matches only blank query. Candidate names come from `transactionSearchCandidateFromRow` (`ui/presentation/transactionSearchCandidate.ts`) — do not fork mapping in a screen. |
| `headerIconBadgeText` | `ui/components/headerIconBadge.ts` | Header ring count (`9+` / `99+`). Pass the string as `HeaderIconButton` `badge`. |
| `analysisZeroAmountCopy` | `ui/analysis/analysisFlowLabels.ts` | Analysis “₹0” / “$0” copy from `currencySymbol`. Not for formatted money. |
| `attachmentsAllPaint` | `ui/attachments/attachmentsAllPaint.ts` | All-attachments chrome via `listRefreshPaint`. Error + 0 rows → `LoadErrorState` (never empty). Refresh fail with rows keeps the list + inline error. |
| `smsInboxEmptyPaint` | `ui/sms/smsInboxEmptyPaint.ts` | SMS inbox empty: Scan inbox / Open settings / scanning / parsing-off / **sync-failed** (Try again — not “No SMS candidates”). Inbox does not use `SmsPermissionCallout`. |
| `findSmsCandidate` | `domain/sms/findCandidate.ts` | Tray / Add inbox lookup: exact fingerprint, then `hashAlias`, then unique SMS body. Do not exact-match the tray id. |
| `resolveSmsAddPaint` | `ui/sms/smsAddPaint.ts` | SMS Add paint: wait until `inboxReady` **and** not refreshing before “SMS candidate not found”. Ready as soon as `findSmsCandidate` hits. |
| `accountsSettingsPaint` | `ui/accounts/accountsSettingsPaint.ts` | Settings → Accounts: thin `listRefreshPaint` wrapper. Error + 0 rows → `LoadErrorState` (never “No accounts yet”). Refresh fail with rows keeps the list. |
| `notesReadPaint` / `notesPadParentHref` | `ui/accounts/notesReadPaint.ts` | Account **and tracker** notes **read + edit**: any load error → `LoadErrorState` (never an empty pad). Hide the pad until load succeeds. Empty→Edit on index/read is the **doorway** for a new pad — not the post-Delete leave. After Delete, `notesPadParentHref` → account `/accounts/{id}` or tracker `/cards/trackers/{trackerId}` (never notes index/read). Save still `back()`. Read screen chrome is shared in `ui/accounts/AccountNotesReadScreen.tsx` (both routes pass only their storage loader) — do not fork a tracker read view. |
| `excelExportPaint` | `ui/excel/excelExportPaint.ts` | Settings → Excel export via `listRefreshPaint` (`ready`/`empty` mapped). Error + 0 rows → `LoadErrorState` (never “No transactions yet”). Refresh fail with rows, or a masters-only summary (`hasSummary` + Include masters), keeps the summary + inline error. Spinner only before first success (`useSoftRefreshLoading`). |
| `fullBackupCreatePaint` | `ui/backup/fullBackupCreatePaint.ts` | Create backup via `listRefreshPaint` (`list` → `ready`; no empty chrome). Error or no summary → `LoadErrorState`. Refresh fail with counts keeps the summary + inline error. Catch must not `setCounts(null)`. Spinner only before first success. |
| `newAccountPaint` | `ui/accounts/newAccountPaint.ts` | New account: types/profile fail → `LoadErrorState` (never an empty type list). |
| `outcomeWash` / `outcomeTitleColor` | `ui/presentation/outcomePaint.ts` | Success / fail screen chrome (restore + Excel import). Green = income `screenTint` + `moneyPositive`; red = expense `screenTint` + `moneyNegative`. Pair with `Screen` `canvasTint` + `useOutcomeHeaderWash`. Do not invent a third wash. |
| `OutcomeFailedStep` | `ui/components/OutcomeFailedStep.tsx` | Shared commit-fail body (title + “try again”). Restore + Excel import. Do not fork a second fail screen. |
| `ARCHIVE_ACCOUNT_CONFIRM` / `ARCHIVED_ACCOUNT_VIEW_ONLY_HINT` | `ui/accounts/archiveCopy.ts` | Archive / unarchive confirm + archived txn strip. |
| `globalListAccountPresentation` / `ledgerAccountPillIsArchived` | `domain/transactions/globalListPresentation.ts` | From/To labels + archived pill flags. Analysis (`analysisLineToLedgerCard`), catch-up, Excel preview, and global enrich must call this — do not add a fifth account-label helper. |
| `BUTTON_HEIGHT` / `COMPACT_BUTTON_HEIGHT` | `ui/components/Button.tsx` | CTA heights. SMS Helper permissions **Grant / Open** use this `Button`. Soft/Hard refresh stay `SmsHelperAction` (long wrapping labels). |
| `FORM_FOOTER_DOCK_HEIGHT` | `ui/components/formFooterStyles.tsx` | `= BUTTON_HEIGHT` (48). Form clearance / dock height. Do not invent a second footer height. |
| `TIME_WHEEL_ROW` | `ui/components/pickerSheetStyles.ts` | Pixel row height for time wheels. Pass into `timeWheel.ts` worklets — never as a default argument. |
| `sheetLayoutReadyOnOpen` / `overlayWaitsForNativeShow` | `ui/components/overlaySheetReady.ts` | Overlay does not wait on IME. Native Modal enter waits for `onShow` (`overlayWaitsForNativeShow`). Ignore IME resize during `OVERLAY_IME_RESIZE_LOCK_MS`. Do not hold Search Filters for stale keyboard height. |
| `hrefAfterNewTransactionSave` | `ui/navigation/afterNewTransactionSave.ts` | Copy Save → `/transactions/{id}`. Blank / SMS / catch-up still `back()`. |
| `navigateToTab` | `ui/navigation/navigateToTab.ts` | Switch an existing tab. Same shape as `pushSettingsScreen`. Do not `router.push` a tab href. |
| `pushSettingsScreen` | `ui/navigation/settingsNavigation.ts` | Settings hub tiles + nested Settings pushes. Same shape as `navigateToTab`. Do not `router.push` a Settings href from the hub. |
| `parsedAttachmentFilename` | `storage/local/attachments.ts` | Domain compose + Zod for both txn and note filename UPDATEs. |
| `smsKeywordChipPalette` | `ui/sms/SmsKeywordChips.tsx` | Expense/income chips = `moneyFlow` + money polarity. |
| `SmsKeywordAddPopup` | `ui/sms/SmsKeywordAddPopup.tsx` | One Add-keyword popup for group sections + per-account editor (A4 shape: dashed add row, field + variant preview + inline dup error + disabled Add). |
| `SmsKeywordResetConfirmDialog` | `ui/sms/SmsKeywordResetConfirmDialog.tsx` | Shared confirm for all SMS Helper resets (↻) + single-pill removes — WarningDialog + same `SmsKeywordChipWell`/`SmsStaticChip` wells (removed · N / added back · M). Diff `diffSmsKeywordsForReset`, copy `smsKeywordResetCopy` (+ `smsKeywordRemoveCopyForSingle`). |
| `BACKUP_FILE_EXT` / `FULL_BACKUP_FORMAT_VERSION` | `importExport/fullBackup` | `.embackup` |
| `inNextDaysLabel` / `lastStatementDaysLabel` / `lastDueDatePillLabel` | `ui/cards/cardsCopy.ts` | Cards date pills. **0 → today**, **1 → tomorrow**, else `in next N days`. Last close uses **yesterday / N days ago**. Last due countdown then **Paid**. Do not print `in next 0 days`. Hub last box is **first**, then current. Last title centers in leftover space before the status pill (`textAlign: 'center'` on the flex title — do not left-align). Hub current + last share `HubStatementDatesRow` in `CardsHubCard` — do not fork a second date triple. |

Default display formats live in `domain/dates` / `domain/money` (`DEFAULT_DATE_DISPLAY_FORMAT`, `DEFAULT_AMOUNT_DISPLAY_FORMAT`, `DEFAULT_FY_START_MONTH`, …).

### 5.2 Hooks catalog (reuse these)

#### Context / chrome hooks

| Hook | File | Returns / purpose |
|---|---|---|
| `useDataMode` | `storage/mode/DataModeContext.tsx` | `mode`, `userId`, `isLoading`, `saveMode` |
| `usePinLock` | `ui/pin/PinLockProvider.tsx` | PIN session (fail-closed wall; hides splash) |
| `useSms` | `ui/sms/SmsProvider.tsx` | Full SMS Helper session API |
| `useSmsNotificationTapOpen` | `ui/sms/useSmsNotificationTapOpen.ts` | Queues tray tap; opens Add after `inboxReady`. Waits while inbox refresh is in flight unless the SMS is already in the list (`findSmsCandidate`). One tap router. |
| `useNoticeDialog` | `ui/hooks/useNoticeDialog.tsx` | `{ showNotice, showError, dismissNotice, noticeDialog }`. `showNotice` = amber (`noticeDialogTone`); `showError` = red. Forms use the same helper for Check your details vs Could not complete. |
| `useOverlayMount` | `ui/motion/useOverlayMount.ts` | Keep overlay mounted through exit animation |
| `useModalShowFade` | `ui/motion/useModalShowFade.ts` | Shared full-screen native Modal fade: `onShow`-gated opacity + exit through `useOverlayMount`; resets after exit so a remount waits for `onShow` again. PIN lock + attachment viewer use it; landscape calendar still uses its portal grid/panel fade. |
| `useHideOverlayForSystemScreen` | `ui/motion/useHideOverlayForSystemScreen.ts` | Unmount a popup, wait `afterOverlayExit`, run the Android system screen, show the popup again only when that promise settles. `showAgain` cancels the trip and returns true when one was in progress (header icon / bell). Callers: SMS Helper permissions, card-reminder Save/Grant, attachment viewer Open/Share, Attach chooser, backup “Also save the photos?” and “Restore photos now?”. Do not copy the trip. Setting `visible` false is not enough (`useOverlayMount` keeps the Modal). |
| `useOverlayContentReady` / `OverlayAutofocusField` | `ui/components/overlayContentReady.ts`, `OverlayAutofocusField.tsx` | Delayed autofocus for single-field popups only (master Name, Rename file, Add alias, Reversal amount, Reward conversion, SMS keyword). Field stays mounted from the first frame (tappable immediately, visible during exit); focus runs via `focusHostTextInput` once `CenteredOverlay` enters its content-ready state (native `onShow` + first card layout + enter duration). Hosts pass `keepKeyboardOnOpen` when opening from an already-open keyboard. Do not add a timer hook; search sheets, multi-field forms, and wheel pickers stay unfocused on purpose. |
| `useOverlayHandoff` / `afterOverlayReplace` | `ui/motion/useOverlayHandoff.ts`, `afterOverlayExit.ts` | Close overlay A then open B. Wait `overlayExitDuration` only when A is still showing. Nested pickers on an editor stay `replacing: false`. Budget uses this; Add transaction category → subcategory still calls `afterOverlayExit` directly. Do not fold into `afterOverlayClosed` (next-frame, not the sheet clock). |
| `useEnterTransitionReady` | `ui/navigation/useEnterTransitionReady.ts` | `boolean` — gate after enter transition. Sheet tools return `SheetEnterShell` and skip SQLite until true (Search, Add/Edit txn, txn view, New/Edit account, notes edit, New/Edit recurring, catch-up). Analysis stack reports (`loadEnabled`) and **Apply cashback %** do the same — do not start `listAnalysisLines` mid-push. |
| `SheetEnterShell` | `ui/navigation/SheetEnterShell.tsx` | Solid canvas fill during stack enter. Do not wrap in `Screen` on sheet routes. Do not put this style on `transactionScreenStyles`. |
| `useStackPathTitle` | `ui/navigation/useStackPathTitle.tsx` | Set stack title from path |
| `useAccountPathSegment` / `useAccountScopedPathTitle` | `ui/navigation/useAccountPathTitle.ts` | Account-scoped titles |
| `useUnsavedLeaveGuard` | `ui/navigation/useUnsavedLeaveGuard.ts` | `{ dialogVisible, keepEditing, discardAndLeave, allowLeaveOnce, requestLeave }` |
| `formFooterCancelLeave` | `ui/navigation/formFooterCancelLeave.ts` | Footer **Cancel** on txn / account / recurring / notes. Wraps `requestLeave` (same dialog as Back). Do not `allowLeaveOnce` first. |
| `useManageListSearch` | `ui/masters/useManageListSearch.ts` | Type-to-find for Settings manage lists **and** SMS inbox. Filter via `filterRowsBySearchQuery` / `matchesSearchQuery`. Query is ephemeral (not URL). Field X is `closeSearch` via `SearchQueryField` `onClose`. Filters / SelectField / Tags omit `onClose` so X clears the query only. SMS haystack is `smsInboxSearchHaystack` (body + account name + type + date). Do not fork a second Search… box. |
| `useBufferedTextInput` | `ui/components/bufferedTextInput.ts` | Typed TextInput vs Android IME. Native field stays uncontrolled while typing; parent `value` is applied only for Clear / suggestion pick / seed (`applyExternalText` / `nativeTextWrite`). `TextField`, `RemarksField`, `SearchQueryField`, `TransactionSearchQueryField`, notes edit pads, `PickerSheetTypeField`, `EmojiIconField`. Parent must echo the exact raw string while typing — normalize on open/save (e.g. tags `#` / trim) and use `applyExternalText` for external changes. Do not pass `value={query}` on a field that re-renders a list each keystroke. |
| `useSoftRefreshLoading` | `ui/hooks/useSoftRefreshLoading.ts` | `{ loading, beginSoftLoad, markSoftPainted, clearSoftPainted }` — no flash on re-focus. Analysis hub keeps this. Cashback amount/rates **user** filter changes use `analysisHeavyPaint` (body spinner) instead of painting the last list. |
| `useOutcomeHeaderWash` | `ui/components/useOutcomeHeaderWash.tsx` | Stack header tint for success/fail. Pair with `Screen` `canvasTint` + `outcomeWash`. |

#### Data / screen hooks

| Hook | File | Returns / purpose |
|---|---|---|
| `useHomeOverview` | `ui/hooks/useHomeOverview.ts` | Home accounts, balances, period controls (`setPeriod`, `stepPeriod`, `periodFlowTotals`, `reload`, …), and `cardWarningByAccountId` (`hubWarningKind` from `loadCreditCardStatusList`; cached in Home paint; card-status failure never fails Home) for the Home `CreditCardBadge` orange/red warning triangle |
| `useAccountLedgerData` | `ui/accounts/useAccountLedgerData.ts` | Ledger lines, month summaries, **signed** header balance (`formatSignedMoneyMinor`), format prefs |
| `useAccountNotesEntry` | `ui/accounts/useAccountNotesEntry.ts` | `{ hasNotes, openNotes }` — ledger month / Recent **and** Cards card-detail header. Pair with `AccountNotesIconButton`. Do not fork a second sticky-note ring. |
| `useBillTrackerNotesEntry` | `features/billTracker/ui/useBillTrackerNotesEntry.ts` | Same `{ hasNotes, openNotes }` for Cards **tracker** detail. Do not open SQLite in `app/cards/trackers/[trackerId]/index.tsx`. |
| `useTransactionDetail` | `ui/hooks/useTransactionDetail.ts` | Txn + resolved master labels, running balances, `setIsReconciled` |
| `useTransactionFormMasters` | `ui/hooks/useTransactionFormMasters.ts` | Masters + scopes + format prefs for form |
| `useTransactionFormOptions` | `ui/components/useTransactionFormOptions.ts` | Select options, cashback accent, `moneyFlow` tint |
| `useCashbackPercentSuggest` | `ui/hooks/useCashbackPercentSuggest.ts` | Add/Edit Cashback % chips + auto-fill policy (SMS payee sibling). Hide when filled; None shows chips and **does not** instantly re-auto-fill the same match. Edit/copy with a % already set is not overwritten. Math is `suggestCashbackPercents` only. |
| `useCashbackSuggestSpends` | `ui/hooks/useCashbackSuggestSpends.ts` | Focus/account reload of `listCashbackSuggestSpends` — not a paint cache. |
| `useGuidedTransactionEntry` | `ui/hooks/useGuidedTransactionEntry.ts` | Guided blank/SMS open-request ids + calc. Order: type → account → amount → **date → time** → cat → sub → **remarks** (`remarksFocusRequestId`). Blank: date/time always open after amount (today/now seed is not a pick). SMS: skip date/time (`initialGuidedPickFlags`) — timestamp already comes from the message (time empty when unparsed). Time **Clear** continues; **Cancel** stops. Last step focuses Remarks + keyboard via `afterHostImeFocus`, then `focusHostTextInput` until `keyboardDidShow` (one `focus()` is dropped while the Modal window lets go, and JS will not ask again). A finger tap cancels the retry so it cannot blur under the touch. Do not `suppressPreKeyboardFocusScroll` on remarks (below the fold). Does not open payment/payee/tags/cashback. |
| `useReopenSheetAfterManageGear` | `ui/hooks/useReopenSheetAfterManageGear.ts` | Close overlay → push → Back reopens. Picker Manage gears **and** the landscape hosted `AnalysisTransactionPane` (pass `onReopen`; full-page drill routes use the stack Back instead). Do not put `openSheet` on the focus-effect deps — hold it in a ref. |
| `useRemarkSuggestions` | `ui/hooks/useRemarkSuggestions.ts` | `string[]` past notes |
| `buildTransactionSearchHref` | `ui/navigation/transactionSearchRoute.ts` | Link/ledger doorway into `/transactions/search` (same screen — do not fork). Also `parseSearchRouteAccountIds` / `collectDraftTransactionAccountIds` |
| `publishTransactionLinkPick` | `ui/navigation/transactionLinkPick.ts` | Link pick bridge back to form |
| `useAnalysis` | `ui/analysis/useAnalysis.ts` | Analysis hub/report state + aggregations + setters. **Hide archived** is a module session flag (default off = include); every Analysis route shares it. Chrome is `HideArchivedAccountsHeaderButton` (hub `AppHeader` right + stack `headerRight`). Load `listAccountsIncludingArchived` and filter with `filterAnalysisLinesHiddenArchived`. Do not add a SQLite column. Do not mix `listAccounts` (live) with unfiltered lines. Budget is unchanged. |
| `useCalendarLandscapeLock` | `ui/analysis/useCalendarLandscapeLock.ts` | Uses `ui/orientation/screenOrientation.ts` (`lockLandscape` / `lockPortrait`). Missing native module = no-op. |
| `useAnalysisTransactionSheet` | `ui/analysis/useAnalysisTransactionSheet.ts` | One drill opener for hub + all-categories + report/calendar + breakdown ranked rows. Pushes full-page `/analysis/transactions` (`analysisDrillRoute.ts` carries the **tap** + scope; route rebuilds from latest `useAnalysis` lines via `analysisTransactionSheetQuery.ts`). Local hosted query state only for the landscape calendar pane. Do not snapshot `transactions` in screen state. |
| `useCardsHub` / `useCardsDetail` | `ui/cards/useCreditCardStatus.ts` | Cards hub list / one-card status |
| `useCardStatementData` | `ui/cards/useCardStatementData.ts` | Statement cycle detail data |
| `useCardPaymentReminderChrome` | `ui/cards/useCardPaymentReminderChrome.tsx` | `{ headerButton, dialog }`. Overlay Save is FormFooter `safeArea={false}` `onSave={onSave}` — not homemade Buttons. Save that will open notification or exact-alarm settings, and Grant, go through `useHideOverlayForSystemScreen`. Bell calls `showAgain`. A fresh open reloads saved prefs. Bringing the dialog back during Save keeps the unsaved switch and time, and does not write them. |
| `useRecurringTemplate` | `ui/recurring/useRecurringTemplate.ts` | `{ userId, template, loading, error, reload }`. Catch must not `setTemplate(null)`. |
| `usePendingCatchUpCount` | `ui/recurring/usePendingCatchUpCount.ts` | `{ count, loadSucceeded }` — 0 is not confirmed empty until a load succeeds. |
| `settingsCatchUpDoorOpens` | `ui/recurring/pendingCatchUpPaint.ts` | Settings Recurring header opens catch-up unless a successful load said 0. |
| `createExclusiveActionLock` | `ui/components/exclusiveActionLock.ts` | Sync mutex for Save / Accept / Confirm / **inbox Add navigate** (not React state). Used by FormFooter (MasterEditorModal is a consumer), WarningDialog confirm, catch-up, Excel commit, `smsInboxAddNavigate` (held until SMS New unmounts). Do not invent a second lock on the master modal. |
| `useSmsRescan` | `ui/sms/useSmsRescan.ts` | Soft/hard rescan chooser + confirm |
| `useSmsHelperPermissionsChrome` | `ui/sms/useSmsHelperPermissionsChrome.tsx` | `{ headerButton, dialog }` OS permissions. Grant / Open settings use `useHideOverlayForSystemScreen`. The wait is `openApplicationDetailsSettings` settling (screen closed). Do not use `Linking.openSettings` as that wait. |
| `useSmsHelperFeatureChrome` | `ui/sms/useSmsHelperFeatureChrome.tsx` | `{ headerButton, dialog }` feature toggles |
| `useMasterScopeGate` | `ui/masters/useMasterScopeGate.ts` | `{ loading, scope, needsAccountPicker, error, hasPainted, reload }`. Default `'global'` is not a successful load. |
| `useOptionalAccountIdParam` | `ui/masters/useOptionalAccountIdParam.ts` | `string \| undefined` from route |
| `useMasterEmojiPicker` | `ui/emoji/useMasterEmojiPicker.ts` | `string[]` recent/preset emojis |
| `useProfileSettingScreen` | `ui/hooks/useProfileSettingScreen.tsx` | Profile pref load/save (`saveOptimistic`, `runWrite`) + `ProfileSettingLoadGate`. Spinner only before first successful paint; refresh fail keeps pickers (`loadFailed` only when never painted). |
| `useManageSortableList` | `ui/hooks/useManageSortableList.ts` | `{ rows, load, onDragEnd, runAz, busy, … }` |
| `useReorderWriteChain` | `ui/hooks/useReorderWriteChain.ts` | `{ persistOrder, awaitPendingWrites }` |
| `useSmsMappingSeed` | `features/smsMappings/ui/useSmsMappingSeed.ts` | `{ fill, ready }` — feature-only; SMS New seed. Match rules live in the feature engine (`features/smsMappings/domain`) — never in UI. |
| `useCountWarningConfirm` | `ui/attachments/useCountWarningConfirm.tsx` | Promise + WarningDialog. Zip import/overwrite wrap this — do not copy a third. |

### 5.3 Domain modules (pure)

| Folder | Purpose |
|---|---|
| `domain/branding` | `APP_NAME` / `APP_SHORT_NAME` (re-exported by `ui/branding`). No folder barrel. |
| `domain/text` | `firstGrapheme` (`firstGrapheme.ts` — **no barrel**). Emoji / letter-icon truncation. |
| `domain/money` | Minor units, formats, running balance, calculator, reporting/home flow. Home line/totals: `homePeriodTypes.ts`. Integer **counts** (not money): `formatGroupedCount` — same Settings grouping as amounts, never decimals. Do not `toLocaleString('en-IN')` for counts. Ledger-card cashback caption: `ledgerSignedCashbackMinor` (cash-flow signed amount; `null` % = hide). View-only detail uses `formSignedCashbackMinor` (form columns; same hide rules). Form-amount reports keep `signedCashbackAmountMinor`. Cashback ₹ helpers: `convertedCashbackAmountMinor` (amount × % × point value, rounded once); 2-arg `cashbackAmountMinor` is the neutral-100 identity (flag-off / discard path); signed / form / ledger helpers take an optional `rewardPointValuePaise` default 100. |
| `domain/dates` | ISO dates, home/analysis periods, statement windows, payment grace, transaction time. Month titles: `formatYearMonthLabel` (`YYYY-MM` → `August 2026`; bad input returns the key). Do not hand-build `MMMM yyyy` in UI. Home windows: `resolveHomePeriodWindow` only (no `homePeriodRange` wrapper). Cold-start snap: `snapHomePeriodToLatestData` (dated modes forward to latest books day; custom/all_time untouched) + `clampHomePeriodStateToBounds`. **FY chunks:** `fyChunkRange` / `fyChunkIndex` / `formatFyChunkLabel` (`fyChunk.ts`) — Analysis Quarter **and** Budget Quarter / Half-year. Tests lock April Q2 = 1 Jul–30 Sep. `fyStartYearFromYearMonth` / `fyStartYearFromParts` is the only FY-start-year rule. Do not inline `calMonth >= fyMonth` or a second quarter window. Last-txn: `formatLastTxnIsoForDisplay` (weekday). Everyday ranges: `formatIsoRangeForDisplay` (no weekday — both ends **`to`**, open start **`From`**, open end **`Until`**; Search chips / ledger Recent). Analysis period `range` + window navigator also join with **`to`** (`buildAnalysisWindow` / `formatAnalysisWindowRange`). Compact period **labels** may stay `1 Aug–3 Aug`. Card/tracker form live helpers: `statementPeriodLiveLabel` + `paymentDueFromGraceLabel` (Settings `DateDisplayFormat`, no weekday — do not hardcode `d MMM yyyy`). FieldLabel hints: `BILLING_CYCLE_DAY_HINT` / `PAYMENT_GRACE_PERIOD_HINT`. Chrome: `CycleLiveHint`. Period e.g. dates use `previousStatementCloseIso`, not close-minus-one-month. Settings date-format on Analysis titles is still later work. |
| `domain/masters` | Scope, Others guards, emoji normalize, letter icon, investment category flag |
| `domain/listOrder` | Dense sort + alphabetical plan |
| `domain/transactions` | Type allowlist + validation, search/link/copy, global list presentation, note suggestions, **cashback bulk-apply rules** (`cashbackApply.ts` — Account-wise = one account; transfers never get a %), **cashback % suggestions** (`suggestCashbackPercents` in `cashbackSuggest.ts` — account + cat + sub + payee; empty payee = no-payee bucket, not category-only; no-rate in the denominator, not a pill; 100% one stored rate → `autoFillPercentBp`). UI must call this — do not re-sum in a screen. Category **matrix** lives in `domain/analysis`, not here. |
| `domain/sms` | Parse, fingerprint, keyword gate, sync window, inbox parse-filter/search/scope; **amount = `extractAmountMinor`** in `extractAmount.ts` — first currency helper, then closest number in ±24 (equal distance → after the helper). Not `no.` / A/c, not later Avl Bal. If the window is empty but a currency marker exists, largest number in the body. Word boundaries are `isSmsWordChar` in `keywordGate.ts` (payee aliases and SMS mappings call it). The live tray copies that ASCII class in `plugins/smsLiveNativeSources.js`. |
| `domain/creditCardStatus` | `buildCreditCardStatus` FIFO/CF (no SQLite) + payment-reminder planning (`paymentReminder.ts`) + statement charge **category rows** (`statementCategorySpend.ts` — cycle `deltaMinor`, Others / No subcategory same ids as Analysis) |
| `domain/analysis` | Period grains + aggregation + calendar Type/Cash-flow view (`calendarView.ts`) + investment report + **cashback rates matrix** (`cashbackRatesReport.ts`). **Quarter** windows come from `domain/dates` `fyChunkRange` (not a local formula). Type chip allowlist is `ANALYSIS_FLOWS` in `lines.ts` (includes **`all`** = no type filter; category matrix still drops transfers). Hide archived: `filterAnalysisLinesHiddenArchived`. Hub list is `hubCategoryRowsFromMatrix` only (no `buildTopChanges` / `buildTopCategoryRankings`). Cashback earn: non-transfers including **no rate** and **0%** as different buckets (`buildCashbackReport` + `filterCashbackReport`); line filter SSOT is `cashbackReportSourceLines` (useAnalysis + cap host — do not fork transfer/flow). Date-desc list; UI pages it. Blank vs 0% is `cashback_rate_set` (`readStoredCashbackPercentBp` / `storedCashbackColumns`). Type chip omits Transfer. Purple cashback-% chip is multi-select. Price-tag ring on Cashback **and** Cashback rates. Cashback rates: `{ % , rewardPointValuePaise }` pair × count by cat/sub and payee/mode × account (`buildCashbackRatesReport`; payee rows expand payment modes like category → sub, incl. **No payment mode** via `ANALYSIS_NONE_PAYMENT_MODE_ID`; sheet filter `paymentModeId` on `filterAnalysisLinesForCashbackRate`); first-column **N of M** is cashback vs all spends on the visible account columns (`cashbackRatesRowTxnCounts`); gallery id `cashback-rates`. Categories / Payees are `FilterChip` on the Analysis chrome row (both blue, next to All accounts — `afterChips`; do not put a second `FilterChipStrip` under the title). `lockScope` still shows those two chips. Matrix columns fill leftover width (`fillColumnWidths`). CC statement % ring opens the same report with `lockScope` (this card + cycle custom range); **Categories** rows also show **No Cashback Rate × n** for blank-% spends (`includeNoRateByCategory` + `pinnedAccountId` on `buildCashbackRatesReport`; tap `noRateOnly` on sheet filter — hidden when 0; not on Payees; hub unchanged). **Apply cashback %:** header price-tag ring left of Hide archived → `/analysis/cashback-rates-apply` (Search chrome + ticks + that account’s rate chips + FormFooter Apply + WarningDialog). Pre-seed Expense · window · No cashback %. Account-wise cashback rates = one account (chips via `filterMastersForScope`). Write is `updateTransactionsCashbackPercentBp` (same `cashback_percent_bp` as Edit; one paint invalidation). Do not apply from the matrix. |
| `domain/recurring` | Patterns, catch-up candidates (cap 24), template validate. `collectPostedDates` merges txn dates + `lastPostedDate`. `nextDueAfterResolve` ignores stale remaining that is already posted/skipped; empty remaining advances from the latest posted/skipped date. Listing excludes `postedDates`. Template Save pointer is `nextDueAfterTemplateSave` (new calendar from current `next_due`; not `nextOccurrenceAfter(lastPostedDate)`). List **Ended** is `recurringScheduleHasEnded` (last occurrence on/before end crossed; not end date alone). |
| `domain/attachments` | Limits, draft **types**, filename rename, bytes, zip restore, missing-file, fullscreen chrome, **path-safe storage key** (`isSafeAttachmentId` / `canonicalAttachmentStorageKey`). Disk presence mapping is UI (`toAttachmentDraftItems`). |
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
| Accounts / types | `listAccounts` (live only) / `listAccountsIncludingArchived` / `create/update/delete/reorder*`, `getAccountDeleteImpact`, `isCreditCardType`. Archive **and** delete pause recurring on that account. `deleteAccount` **deletes** Account-wise masters + `cashback_rates` (do **not** `SET NULL` into global unique indexes). |
| Profile / PIN | `getUserProfile`, `updateCurrency|Date*|Amount*|Fy*|HomePeriod|…`, `setAppPin` / `verifyAppPin` / `clearAppPin` |
| Masters | categories, subs, modes, tags, payees, cashbackRates CRUD + A→Z; `getMasterScopeMap`, `convertMasterScope` (calls `clearAllPaints()` after a successful rewrite) |
| Transactions | `create/update/deleteTransaction`, `updateTransactionsCashbackPercentBp` (Cashback rates Apply — same `cashback_percent_bp` as Edit, one invalidation; not a loop of `updateTransaction`), `detachSmsFromTransaction` (storage + `runDbWrite`; not a raw `application/` UPDATE), ledger/home/search/global recent, `listGlobalDayTotalsForIsoDates` (full-day Net for dates on the current Global page), reconcile, link search, `listCashbackSuggestSpends` (this account’s expense/income rows for form chips — transfers excluded; blank vs 0% via `cashback_rate_set`) |
| Paint | Home / Cards / global recent: `read/write/invalidate*PaintCache`. Global recent also stores last-good full-day Net (`dayTotals`) on that same cache — do not invent a second cache. Ledger session: `read/write/invalidateAccountLedgerMemoryCache` + `read/writeAccountLedgerPresentationCache`. `invalidatePaintsForAccounts(userId, ids, kind?)` (`ledger` default, `accounts` from account CRUD), `invalidatePaintsForAttachmentChange`, `clearAllPaints` (wipe / restore / Excel / **`convertMasterScope`**), `subscribeAccountBooksInvalidation` (not attachments), `getPaintEpoch` / `bumpPaintEpoch`. Investment-flag writes and profile display-pref saves call `invalidatePaintsForInvestmentFlagChange` and `invalidatePaintsForProfileDisplayPrefs` (epoch bump plus Home, ledger, Cards, and global recent; profile reads do not clear paints). |
| SMS helper | fingerprints, keywords, sync watermark, feature toggles — those writes go through `runDbWrite`. Helpers used *inside* an existing account/txn write (`clearSmsFingerprintsForTransaction`, **`upsertSmsFingerprintAddedInWrite`**, **`createTransactionInWrite`**) stay unwrapped so the queue cannot deadlock. SMS Add Save (`saveSmsTransaction`) passes `smsFingerprint` into `createTransaction` so expense + “used” share one `withDbTransaction`. Catch-up Accept uses `createTransactionInWrite` inside the same write as the cursor advance. |
| Cards | `loadCreditCardStatusList`, `loadCreditCardStatusForAccount`, statement context |
| Attachments / notes | CRUD + temp promote; account note body/attachments |
| Recurring | templates CRUD (`recurringTemplates`) including `tagIds` via `recurring_template_tags`; catch-up list/accept/cancel (`recurringCatchUp`) copies those tags onto the post; Accept is one `runDbWrite` + `withDbTransaction` (unqueued `createTransactionInWrite` + cursor). Unique index + SELECT-before-insert. Nested `runDbWrite` deadlocks. |
| Analysis lines | `listAnalysisLines` |
| Freemium stubs | `getTransactionCreateAllowance`, `getAttachmentMutatePlanTier` |
| Wipe | `wipeAllLocalUserData` |
| Shared internals | `sqliteErrors` (`isUniqueConstraintError`, `userFacingErrorMessage`), `denseSortUpdate` (`buildDenseSortOrderUpdate`), `normalizeOptionalText`, `normalizeMasterIcon`, `masterListWhere`, `masterLookups`, `ids` (`newId`/`nowIso`), `paintLoadTiming`. Prefer these over a new copy. |

### 5.5 Application / capture / importExport entry points

| Module | Public seams |
|---|---|
| `application/sms` | Barrel `application/sms/index.ts`: `processLiveSms`, `runCatchUpSync`, `runFullRescan`, `saveSmsTransaction`, `buildSmsTransactionSeed`, parse context, plus `buildSmsAddHandoff` / detach / fingerprint helpers |
| `application/cards` | **No barrel** — deep-import `syncCardPaymentReminderSchedule.ts`, `statementHorizonSyncGate.ts`, `coalescedAsyncRunner.ts`. Seams: `syncCardPaymentReminderSchedule(scope?)`, `resolveCardPaymentReminderSyncScope`, `needsStatementHorizonSync` / `markStatementHorizonSynced` / `resetStatementHorizonSync` (full books replace), `createCoalescedAsyncRunner` |
| `capture` | `check/request/recheckSmsReadPermission`, `openSmsSystemSettings`, notification + battery + **exact-alarm** helpers, `subscribeToIncomingSms` (inbox only), `syncSmsLiveNativeGate` (ordered temporary-write + rename publishes complete `sms_live_native.json` snapshots; failures surface via SMS errors), `readDeviceSmsInbox`, `isSmsFeatureAvailable` |
| `importExport/excel` | `validateImport` → `commitImport`; masters validate/commit; `buildExportWorkbook` / template. Cashback blank = no rate, `0` = explicit 0% (`cellToCashbackBp` + `storedCashbackColumns`); transfer cashback % rejected. Import headers: only Date + Type required to exist; optional/unused columns may be omitted (row rules enforce per Type); numeric amounts >2dp rejected; Excel Date cells use UTC civil day; self-links + duplicate Transaction Id rejected. Linked Parent Id (export-only) is authoritative for parent direction; without it a single Linked Transaction Id prefers a Transaction Id in the sheet over a live device T-id. Include masters ON writes export-only **Accounts** (notes, attachment names, Color, Sort Order, Reward Point Value, Minimum Balance), **Account Types**, **Bill Trackers**, **Recurring**, **Budgets** + six masters with Sort Order; Payees template/read includes optional Aliases (create only); template omits export-only sheets/Sort Order. Masters import validates names/aliases/name lengths/tag separators/Others subcategory and loads payee phrase pool. |
| `importExport/fullBackup` | serialize / parse / `commitRestore` / `orderRowsForInsert` (budget + linked-txn parents before children, cycle fallback) / `refreshLiveChromeAfterRestore` / `findBackupIntegrityProblem` (`.embackup`; `budgets` + `bill_tracker*` silent cargo; pre-v28 files wipe live budgets; pre-v29 files wipe live trackers). Serialize **omits `pin_hash`**. Restore rewrites attachment `storage_key` to `attachments/{id}` (`canonicalAttachmentStorageKey`; unsafe/duplicate ids refuse). Fingerprint `transaction_id` + cap rule/rate/override + bank-check account refs + account type names + per-table owner `user_id` + duplicate attachment ids are in the pre-DELETE integrity check; schema < v16 / > app / format / shape / 64 MB / 200k rows / 1M-char cells caps are validated before parse/DELETE; `commitRestore` re-validates shape + schema + integrity itself. `PRAGMA foreign_key_check` is fail-closed (`assertForeignKeyCheckResult` - throw or orphan rows both `RESTORE_ORPHAN_MESSAGE` / ROLLBACK). Post-commit FK pragma failure returns `foreignKeysRestored: false` (never rejects after SQL commit); paints clear + chrome refresh are non-throwing; profile update checks changes >= 1 inside txn. `clearAttachmentFilesAfterRestore` clears permanent files AND abandoned `attachments/temp` drafts (temp list errors fail cleanup). Summary/wipe warnings cover budgets, trackers (incl. cycles/payments/notes), cap rules/rates/overrides, bank check days, notes, SMS memory/mappings/sync/keywords, aliases, transaction/recurring tags, master scope settings, per-attachment-table misses; serialize reads in `runDbReadSnapshot`. |
| `importExport/attachments` | zip export/import of txn + account-note + **bill-tracker-note** files; `files/{original name.ext}` (`uniqueShareHandoffFilename`); older `files/{uuid}` zips still restore. `exportAndSharePresentAttachments` (Create offer + Attachments Backup); `pickAndImportAttachmentsZip` (Restore offer + Attachments Restore - **required** `confirmImport` after plan, optional overwrite confirm); `shouldOfferCreateAttachmentsZip` / `shouldOfferRestoreAttachmentsZip`. Reject copy: `attachmentsZipNoMatchMessage` in `attachmentsZipRestoreCopy.ts`. Manifest validates duplicate normalized ids/paths, blank/whitespace fields, path escapes, 2MB cap; export manifest byteSize = actual decoded bytes. Omitted `files/` members rematch by exact id (legacy layout only), simulated exported filename, then unique original filename (never strip an extension to guess an id); preflight matched zip members (`missingMatchedZipFiles`) before writing bytes; writes stage `.part` files, back up existing dest to `.bak` and restore both on failure; after bytes swap sync DB `byte_size` (decoded) + manifest filename/content_type in one txn (`syncRestoredAttachmentMetadata`; failure rolls back files + DB). A failed zip never rolls back a successful `.embackup`. |
| `importExport/fullZipExport` | One-tap Full ZIP Export (`exportAndShareFullZip`): root `.xlsx` (Include masters ON) + `.embackup` + attachments `.zip` when present bytes exist, packed via `fullZipPack` (`buildFullZipFileName` / `packFullZipBase64`). All DB reads share one `runDbReadSnapshot`; reuses the three existing exporters + `shareCacheFileThenDelete`; one shared timestamp for all names. Temp files deleted in `finally` and the outer zip is deleted on failure/throw, but kept on `saved` (share unavailable) so the hub notice can show its filename. |
| `plugins` | `withAndroidSmsPermissions.js` (Kotlin + tray icons + SMS ProGuard keep) + `withLockFontScale.js` (Android `fontScale = 1.0`) + `withAndroidDevVariant.js` (debug **WM$G - Dev** / `….app.dev`; ids in `androidDevVariantIds.js`) + `withAndroidDevicePrivacy.js` (Auto Backup off; overlay stripped from release). All in `app.json`. |

### Path alias

- `@/` → repo root (`tsconfig` / Jest `moduleNameMapper`).

---

## 6. ARCHITECTURAL DECISIONS & PROJECT RULES

### Horizontal layers over feature folders

- **Decision:** Default = `domain` + `storage` + `ui` + thin `app`. `features/*` only for discardable experiments (`smsMappings`, `budget` + README).
- **Important:** Do not move core ledger into `features/`. Do not add Zustand.

### Docs authority

- **Code** wins for “what ships.” **PRD** wins for “what we still want.” User-visible behaviour → update `docs/IMPLEMENTATION.md` same change set. UI → `docs/UI.md` + tokens.
- This Ledger is a short AI map — not a second IMPLEMENTATION inventory.

### Money & schema invariants

- Money = integer **minor units** only. `SCHEMA_VERSION` is schema truth.
- Signed money rounding = `roundHalfAwayFromZero` in `domain/money` (calculator, cashback ₹, effective %). Do not `Math.round` a signed paise value.
- Write path rejects a txn/template whose active amount is **+0 or −0** (`collectTransactionInputRuleIssues`). `displayToMinor('-0')` is `+0`.
- Never invent float balances or hand-edit DDL from screens.
- **Do not squash `runMigrations`.** New installs use CREATE (`schema.ts`). The owner’s phone already has a ledger even though the app is not in a store. Keep data-rewriting steps (v4, v6, v10, v19, v30, …). Stamp `schema_migrations` after **each** step (`advanceSchemaVersion`) — never only at `SCHEMA_VERSION` after the whole runner. v19 UPDATE + stamp share one transaction. Hard CHECK/DDL still may need a **dev DB wipe**.
- **Account Home Trf volume** = `abs(net)` of that account’s transfer legs (not outbound-leg sum). Portfolio widget stays unique-txn one-way volume. Do not “fix” account volume to match portfolio.

### Hard AI hazards (do not “simplify”)

| Hazard | Wrong move | Right move |
|--------|------------|------------|
| Stale Home / ledger / Cards | Second cache or skip invalidation | Existing paint caches + `invalidatePaints*` only. **`convertMasterScope` must `clearAllPaints()`** — do not invent a second cache. |
| Wrong balances | Re-sum in a screen | `domain/money` + storage ledger / home APIs |
| Account Trf vs portfolio | Change account volume to outbound-leg sum “like Home page 2” | Account Home Trf = `abs(net)` of that account’s legs. Portfolio stays unique-txn one-way volume. |
| Squash schema “not live” | Delete `runMigrations` / keep CREATE only | Device already has a ledger. CREATE = new installs; keep data-rewriting steps. Hard CHECK/DDL may still need a wipe. |
| Schema stamp only at the end | Write `schema_migrations` once as `SCHEMA_VERSION` after all steps | Stamp after each step (`advanceSchemaVersion`). A later throw must not re-run v19. |
| Date bugs | `new Date(userString)` product parse | `domain/dates` |
| Analysis / Budget Quarter | A second FY-chunk formula (1–12 month used as 0–11) | `fyChunkRange` / `fyChunkIndex` in `domain/dates`. Tests assert April Q2 = 1 Jul–30 Sep. Budget Half-year uses chunk size 6. Do not add another quarter helper. |
| Analysis archived vs live list | `listAccounts` (live only) on the chip/report while totals still include archived lines | One Hide archived flag (default off = include). Load `listAccountsIncludingArchived` + `filterAnalysisLinesHiddenArchived`. Session flag in `useAnalysis` (all Analysis routes). Analysis chrome is `HideArchivedAccountsHeaderButton` (header ring, tap toggles). Search keeps `HideArchivedAccountsToggle`. Do not put the labeled row back under Analysis chips. Do not add a SQLite column. Budget stays unfiltered. |
| Enable SMS mappings unasked | Flip `SMS_MAPPINGS_ENABLED` to “finish” or polish the feature | Leave **false**. Code is parked on purpose. Turn on only when the owner **explicitly** asks. |
| SMS parse | Regex in a card / route | `domain/sms` → `application/sms` → `capture` |
| SMS amount | Leftmost in window, or closest to a later helper | **`extractAmountMinor`** in `extractAmount.ts` — first currency chip + closest number in ±24 (equal distance → after the helper) |
| SMS tray shows `Rs 165` / `INR 300` | Native `\d{1,3}` without a non-digit after it | Same bounded token as `extractAmount.ts`. Line is Amount \| Payee \| Date \| Time. Payee only on one saved name/alias. Rebuild + reinstall. |
| Live SMS tray after prebuild | Manifest-only `SmsLiveReceiver` without Kotlin sources | Plugin must **write** `SmsLiveReceiver`; `npm run verify:android-sms` |
| Live SMS silent after Home (Vivo) | Skip native while `IMPORTANCE_FOREGROUND` / `isVisible`, or boot Headless JS / FGS to parse then notify | **SmsLiveReceiver is the sole live-notification poster in every app state.** JS updates the inbox only. Receiver posts NotificationCompat immediately from saved native settings; no JS heartbeat or app-visibility skip. Rebuild + install the matching JS/native APK. |
| Live SMS tray hours late / only on open | `TIME_INTERVAL` 5s wait, or in-process `setTimeout` then `trigger: null` | Post immediately (`trigger: null` on the JS path; native `notify` on the receiver). Do not sleep. Do not schedule `TIME_INTERVAL`. |
| Tray still shows Expo logo | Edit `app.json` / plugin only and claim fixed | Icons are **APK resources**. Need small + large drawables + meta-data, then **rebuild + uninstall/reinstall**. Metro reload never changes tray icons. |
| Analysis crash `Cannot find native module 'ExpoScreenOrientation'` | `import` / `require('expo-screen-orientation')` (Metro reports first failed require as fatal; try/catch cannot catch it) | `requireOptionalNativeModule` in `ui/orientation/screenOrientation.ts`. Overlay still opens. |
| Calendar button does not rotate the phone | `app.json` `"orientation": "portrait"` (iOS Info.plist has no landscape) or Metro reload after adding the package | `"orientation": "default"` + lock portrait at launch + lock landscape before the wide view. Then **native rebuild + reinstall**. |
| Manage UI | New Sortable from scratch | `useManageSortableList` / `SimpleMasterManageScreen` |
| Android crash | `Modal` under keyboard scroll | `OverlayHost` / `CenteredOverlay` |
| Popup missing after a system screen, next Back flashes it | Leave any Modal mounted across App settings, exact-alarm settings, a share sheet, or a camera/files picker. Or treat `Linking.openSettings` as “user is back” | `useHideOverlayForSystemScreen`: unmount, wait `afterOverlayExit`, then start the system screen. Show the popup again only when that promise settles. Header icon / bell uses `showAgain`. No `Linking.openSettings` fallback. Do not copy the trip into a second hook. |
| PIN fail-open on cold start | `ready && pinEnabled` so the lock is off until the DB read, or `catch` leaves `pinEnabled` false | `pinLockCoversApp` until status is known; `PinLockProvider` hides splash (not font load); thrown hash read stays locked. PIN / calculator / receipt-fullscreen Modals need their own `GestureHandlerRootView` (copy `CenteredOverlay`). |
| `Error measuring text field` | Form KASV measuring search TextInput under stack | Descendant-only scroll in `KeyboardAwareScroll`; `Keyboard.dismiss` before link push |
| Remarks empty well is two lines / IME dies on another line / caret jumps to end of word | Mirror `Text` + contentSize both driving height, adding pad on top of Android contentSize, `lineHeight` / `letterSpacing` on the Android notes input, or `scrollEnabled={false}` | One grow path: `onContentSizeChange` → `remarksGrowHeight`. No measure `Text`. Android contentSize already includes pad. No `lineHeight` / `letterSpacing` on the Android input. Keep `scrollEnabled` on. Suggestions + tick stay. Do not wrap in GH Pressable. |
| Ghost / doubled keys in Remarks or Search | Controlled `value={query}` while the list re-renders, or mounting × / the remarks tick so the field shrinks on the first character | `useBufferedTextInput` — do not pass `value` back while typing. Reserve the search × slot; overlay the remarks tick. Clear / pick use `applyExternalText`. |
| God-file edit | Mid-file rewrite | Read full module or split with same exports + tests |
| Recurring catch-up third txn | Advance `next_due` only from the row just tapped, or rely on React `busyKey` | `nextDueAfterResolve` + `postedDates` listing + idempotent Accept; `createExclusiveActionLock` on the catch-up screen |
| Recurring template Save hides unpaid catch-up | `nextOccurrenceAfter(lastPostedDate)` on template update | `nextDueAfterTemplateSave` (listing under the new calendar from current `next_due`). Amount/name/tags keep a still-valid earlier date. Do not jump from last-posted alone. |
| Card reminder exact alarms | Ask only on bell Off→On, or assume the grant for installs already On | Save with the bell On asks once per install (`shouldAskCardExactAlarm` + `storage/prefs/cardExactAlarmAsk`) and always on Off→On. Foreground reschedule re-writes the alarm, so a later grant becomes exact. |
| Refresh fail hides last list | `error ? LoadErrorState` while rows exist | `listRefreshPaint` — full-screen only when nothing to show. Consumers: Settings Accounts, Transactions tab, Search, account-wise master picker, Analysis cashback cap buckets, All attachments, Excel export, Create backup, Attachments backup counts, Analysis, Budget, Cards hub/detail/cycle log, Recurring list/catch-up/template, SMS Helper/SMS mappings, Settings hub, Master scope, manage lists, Display prefs, App PIN, Settings → Bill trackers. Catch: `setError` only. Do not invent a second paint cache. |
| Filter sheet 2–3s / no animation | Hold chrome until IME hide, **or** attach enter on the first Modal frame (Android window opens later → rise is off-screen; delay then snap with no keyboard), **or** attach `entering` in the same commit as a heavy list (category/subcategory sheets) | Do not hold chrome for IME. Wait for Modal `onShow`, then start shared-value rise on first card `onLayout`. Ignore IME resize during the sheet clock. Still blur + dismiss before open. Cancel/Apply via `footer`. |
| Overlay replace looks like no animation | Close A and open B in the same moment (Budget breakup → list, ⋮ → Add/Linked) | `afterOverlayReplace` / `useOverlayHandoff`. Nested date/category pickers on an open editor are not a replace. Do not invent a Budget-only overlay. Do not clear `OverlayPortal` on children refresh. |
| Cashback amount stuck then snaps | Keep the unpaged list mounted while period/account/type/filter/hide-archived change, or load SQLite during stack enter | `useEnterTransitionReady` + `SheetEnterShell` on the report route. `analysisReportDefersHeavyBody`: wait overlay exit (`useOverlayHandoff`), unmount the list, `LoadingCenter`, then fade (`MotionView`). Do not attach `entering` on every ledger card. Hub still uses `listRefreshPaint` (no spinner on re-focus). |
| Cashback amount Back jumps to top | Cap bridge `setCapsReady(false)` unmounts the list on analysis reload after Edit | Keep last cap paint (`useSoftRefreshLoading` on `CashbackCapAnalysisReportBridge`). Restore scroll Y with `useRestoreTxnListScroll` (also Search / Global / ledger). Hosted landscape drill pane reopens rebuilt on Back; full-page drill routes stay mounted on Back. |
| Apply cashback % shows N matches, blank list | Wrap the `flex:1` SectionList in unstyled `MotionView` (Animated.View sizes to 0; dock sits under the chips; empty canvas below) | Search sibling: `resultsWrap` `flex:1` is a Screen child. Do not wrap a flex-fill list in `MotionView`. |
| Matrix column 1 row ends above column 2 | Stack label column vs data columns independently, `minHeight`, or nest the row `height` on a bordered child | Sticky split (Categories / Investments / Cashback rates): same `height` both sides (`ANALYSIS_MATRIX_ROW_H` / `cashbackRatesRowHeight`) — never also on the inner cell. Column wells (calendar Type KPI, Budget pace, Cap buckets): one `analysisMatrixRowAlign` row per logical row. |
| Form Cashback % suggestions | Re-sum usage in the screen, fall back to category-only when payee is empty, auto-fill after None, overwrite Edit/copy, or `router.push` to Analysis | `suggestCashbackPercents` + `useCashbackPercentSuggest`. Empty payee = no-payee bucket. Hide/show like SMS payee pills. Report icon left of gear → `CashbackRatesReportOverlay` (`CenteredOverlay`, this account, all history). Recurring has no chips. |
| SMS tray tap opens Home | `router.push` from listener/consume, or 600ms + cancel on remount | Queue in `smsNotificationTap.ts`; open only from `useSmsNotificationTapOpen` when `inboxReady` |
| SMS tray Add says candidate not found | Exact `smsFingerprint` after live `hash:…` / inbox `dev:{_id}` | `findSmsCandidate` (hash alias + unique body). Wait while inbox is refreshing. Do not declare miss on the tray id alone. |
| SMS Save leaves inbox still offering Add | `createTransaction` then a second queued fingerprint write | `saveSmsTransaction` passes `smsFingerprint` into `createTransaction` (same `withDbTransaction` + unqueued `upsertSmsFingerprintAddedInWrite`). Nested `runDbWrite` deadlocks. Masters Excel import uses the same rule (`runDbWriteOrInTxn` on create). |
| Catch-up Accept nested write | `createTransaction` then `advancePostedCursor` (second `runDbWrite`) | One `runDbWrite` + `withDbTransaction`: unqueued `createTransactionInWrite` then `advanceTemplateCursor`. Unique index `idx_transactions_recurring_occurrence`. Do not invent a catch-up mutex. |
| Restore confirm omits Budget / trackers | Preview only I/E/T + attachments | `computeCountsFromTables` + `liveFeatureWipeWarnings`. Confirm lists budgets / trackers / notes / SMS memory. Old files with 0 of those still wipe live rows — the copy must say so. |
| Zip restore corrupt / bomb | Write bytes as they inflate; React `busy` only | Size vs manifest + uncompressed cap; `{id}.part` then final; failure deletes dests this run; `createExclusiveActionLock` on Backup / Restore; load the zip once for plan + import. |
| Draft attach orphan file | Promote temp then `create` | Insert the row first, then promote. Wrong-size permanent is replaced from temp. Create throw leaves temp only. |
| Inbox Dismiss hides a card that never saved | Optimistic slide with no error handler | Failed `upsertSmsFingerprintCancelled` restores the card and sets `syncError`. No Dismiss confirm. |
| `(tabs)` removed natively but not from JS | `router.push` to a tab (`/budget`, `/(tabs)/cards`) from inside tabs | `navigateToTab` (`ui/navigation/navigateToTab.ts`). `push` stacks a second `(tabs)` on the root native stack. Root `(tabs)` screen: `gestureEnabled: false`. |
| Attachments zip “no matching records” after full restore | Exact UUID only; `zip.file('manifest.json')` at zip root; `application/zip` picker only | Restore `.embackup` first (records must exist). `planZipRestore` last-segment id + unique filename/size fallback. `findZipManifestFile` for wrapping-folder zips. **Also rematch `files/` members omitted from the manifest** (`listZipAttachmentMembers` — owner: 9 files in zip, 4 restored, skipped 0). Picker: zip / x-zip-compressed / octet-stream. |
| Attachment rename moves/copies the file | Rewrite `storage_key` or change the extension | UPDATE `original_filename` only via `applyAttachmentRename` (stem; keep extension). Disk stays `attachments/{uuid}`. Zip rematch is still id-first. Use `parsedAttachmentFilename` for both table UPDATEs. |
| Share/Open attachment looks like a bin / UUID | Pass `attachments/{uuid}` (no extension) to Sharing / VIEW | Copy to cache via `copyAttachmentForSystemShare` using `shareHandoffFilename`. Do not rename the stored file. |
| Search: pick A + B then B.1 hides all of A | Global AND on `subcategoryIds` | Per-parent: `categoryIdsNarrowedBySubcategories` + parent map into `matchesTransactionSearch`. Un-narrowed selected categories stay whole. |
| Time AM/PM empty / laggy wheel | `withDecay` + `rubberBandEffect` on 2 rows, or `runOnJS` every index | `finiteWheelSnapOffset` + settle-only emit. Hours/minutes keep decay + loop. |
| Metro require-cycle WARN | File A imports B and B imports A | Shared types/empty factories in a third file (`homePeriodTypes.ts`). Cycles can leave exports undefined at load. |
| Dev + release both on the phone | Set `app.json` `android.package` to `.dev`, or set `applicationId` inside `buildTypes.release` | Plugin `withAndroidDevVariant.js` only: `defaultConfig` stays `com.wmsgmanager.app`; debug `applicationIdSuffix ".dev"`. AGP 8 rejects `applicationId` on BuildType (`assembleRelease` fails). Kotlin/SMS stay `com.wmsgmanager.app.sms`. Keep `app.json` `android.package` equal to `RELEASE_APPLICATION_ID`. Rebuild + reinstall. |
| Prebuild fails “namespace must stay com.wmsgmanager.app … Got com.wmg” | Move the dev-variant namespace guard back to a dangerous mod | Keep `plugins/withAndroidDevVariant.js` on **withFinalizedMod**. Template copy renames `com.helloworld` to the sanitized app name (`WM$G` → `com.wmg`); only the later `withPackageGradle` restores the release id, and finalised mods run after that. Do not move it back to `withDangerousMod`. |
| `No development build (com.wmsgmanager.app)` after `expo run:android` | Expo CLI reads `defaultConfig.applicationId` (release) after installing the `.dev` APK | `npm run android` → `scripts/run-android-dev.js` (`--app-id` from `androidDevVariantIds.js`). Do not change `app.json` `android.package` to `.dev`. Open **WM$G - Dev**, not the release icon. |

### Known maintainability debt (do not big-bang rewrite)

Live map: this file + `AGENTS.md` + `docs/IMPLEMENTATION.md`. Ledger↔code inventory: `docs/AI-LEDGER-SYNC-AUDIT.md`. Historical audit reports were deleted 2026-09-05. **Do not run a lookalike merge pass.** Do not restore deleted audit HTML/MD.

| Debt | Sev | Status |
|------|-----|--------|
| Paint / money / SMS agent hazards | P0 process | ✅ Phase 0 closed 2026-08-09 — Ledger + AGENTS hazards; typecheck + 1276 tests green |
| Near-duplicate helpers (clamp, Excel unwrap, paint error strings, …) | P2 | Catalogued 2026-08-18. Unused aliases deleted 2026-08-28. **Do not schedule a lookalike merge pass.** Fold a listed pair only when already editing that file. Do not merge §5 false positives (money sign, SMS keywords, paint caches, byte formatters). |
| Manage-list forks (accounts / categories / subs / account-types) | P1 | Fix when next editing those screens |
| Thick routes (search, catch-up, excel-import, new txn) | P1 | Extract to `ui/*` hosts when next editing |
| God files (`masterScopeConversion`, `RecurringTemplateForm`, AnalysisMatrix, …) | P1 | Split only when touching; preserve exports |
| Stray hex outside `tokens.ts` | P2 | Fold in when touching those files |
| `DataModeContext` React under `storage/mode` | P2 | Acceptable; don’t relocate casually |
| Giant form unit-test gaps | P2 | Add tests when splitting forms |

**Do not:** rewrite the app, remove paint caches, invent Zustand, or copy `features/*` layout for core ledger.

### Project Rules

1. **Testing:** Non-trivial logic → tests (`npm test`) + `npm run typecheck`. Jest only (`**/__tests__/**/*.(test|spec).(ts|tsx)`). Storage/import tests use in-memory SQL stand-ins (`createMemoryDb` / `createTableStore`) — they do **not** run real SQLite FKs/CHECKs. There is no Detox/Maestro. Prefer domain identities and existing mock journeys over a new test framework or `better-sqlite3`. Gold shapes: `runningBalance.test.ts`, `transactionSearch.test.ts`, `fyChunk.test.ts`, `transactions.test.ts` (storage), `roundTrip.test.ts`, `validateImport.test.ts`.
2. **Refactoring:** Smallest safe change; no drive-by restyles. Prefer opportunistic splits over rewrites.
3. **Dependencies:** Reuse installed libs first. Stack = this Ledger §2, not skill Vite stub.
4. **UI/UX:** Sibling screens + tokens only — no new hex.
5. **Errors:** Root `ErrorBoundary` is `ui/navigation/RootErrorBoundary` (tokens + **Try again**, Expo Router `retry`). Crash UI has its own `GestureHandlerRootView` — Expo Router `Try` replaces RootLayout. Notices via `WarningDialog` / `useNoticeDialog`.
6. **Organization:** Rules in `domain`/`storage`; screens thin.
7. **God files:** Extra care — see debt table + `AGENTS.md` §6.
8. **No duplication:** Search Ledger + codebase before new hooks/utils/components. Extend SimpleMaster / manage hooks instead of a fifth manage fork.
9. **Prototypes:** Do not treat HTML mockups or a restored `prototype/**` folder as production visual source of truth. Phone UI is `docs/UI.md` + tokens + shipped screens.
10. **Motion:** Three languages only — fade / push / sheet via `ui/motion`.

---

## 7. AI MODIFICATION LOG

> Record **ONLY significant changes** that future AI sessions need to know. Later rows supersede earlier ones — do not treat an old impact line as current law.

### 2026-12-26 — Transaction drill lists are full-page (removed `AnalysisTransactionSheet` popup)

- **Changed:** All transaction drills that used the `AnalysisTransactionSheet` popup (Analysis hub / all-categories / reports / calendar day+chips, Cards statement Show all / Paid / category / sub, Budget card / breakup sub / Show all) now push thin full-page routes: `/analysis/transactions`, `/cards/statement-transactions`, `/budget/transactions`. Shared body is `ui/analysis/TransactionDrillList.tsx` inside `TransactionDrillPage.tsx` (Screen 12px horizontal inset + bled list = standard card margins and `LedgerTxnDivider` on `colors.background`), with route href builders/parsers (`ui/analysis/analysisDrillRoute.ts`, `ui/cards/cardStatementDrill.ts`, `features/budget/ui/budgetDrillRoute.ts`) that rebuild the tap from live data. Landscape cash-flow calendar still hosts the same list via `AnalysisTransactionPane` in its 75% pane. Budget editor overlay is shared (`budgetEditorTargets.ts`, `useBudgetEditorActions.ts`). Card cycle partition is shared (`cardStatementCycle.ts`), statement fallbacks `CardStatementFallback.tsx`.
- **Reason:** Owner: transaction cards opened in a cramped popup-within-a-card; they should use the full page and normal screen-width spacing everywhere.
- **Impact:** Do not reintroduce a transaction-list modal/overlay. Non-transaction pickers (`BudgetBreakupSheet`, `BudgetLinkedSheet`, `BudgetPaceSheet`, `CardStatementCashbackReportSheet`, filter sheets) stay popups. Portrait calendar day/chip delegates to the route; landscape stays hosted (no second Modal), with scroll + Load next snapshot owned by `useAnalysisTransactionSheet` across the Modal unmount. Deleting the budget in `/budget/transactions` auto-returns; stale deep links keep the Budget not found fallback. New drill source = new route params + parser test, not a screen snapshot.

### 2026-12-26 — Motion gap audit: shared swap, disclosure, and native Modal fade

- **Changed:** Added shared `ui/motion` primitives: `SwapFadeView` / `useSwapFadeStyle` (replays a 140ms opacity fade on a changed key without remounting), `DisclosureChevron` (rotates one chevron over the fade clock), and `useModalShowFade` (`onShow`-gated native Modal fade with exit hold + per-open reset). Applied them to Analysis hub/reports/all categories, Home summary/type filter, Cards hub, Budget, Excel wizard steps, expand/collapse sections (Home archive/types, Budget grain, Analysis hub/matrix, Cap buckets, SMS received line), WarningDialog copy, Screen wash, PIN lock/attachment viewer, PIN dots/hint, inline error/banner feedback, and pressed feedback on chips/pickers/calendar days. Custom-range pickers replace their grain sheet via `useOverlayHandoff`. No per-row list fades, no height/LayoutAnimation, no money digit animation.
- **Reason:** Owner UX audit: state changes, disclosures, and full-screen Modals snapped with no motion where users expect confirmation.
- **Impact:** Use `SwapFadeView` (not keyed `MotionView` remounts) for in-place swaps; keep flex wrappers styled `flex: 1`; never attach Reanimated `entering` inside a fresh `animationType="none"` Modal (use `useModalShowFade`). Expand/collapse fades the body only, rows stay mounted. Reanimated reduced-motion is respected.

### 2026-12-26 — Overlay autofocus + field smoothness (owner UX audit)

- **Changed:** Replaced the blind 480ms `useOverlayFieldReady` timer with `OverlayContentReadyProvider` / `useOverlayContentReady` driven by `CenteredOverlay`'s native `onShow`, first card `onLayout`, and actual enter duration. `OverlayAutofocusField` keeps the real `TextField` mounted from the first frame and focuses through `focusHostTextInput` (which now accepts an already-open keyboard + focused field). Single-field popups pass `keepKeyboardOnOpen` (skip open-time `Keyboard.dismiss`, hold mid-enter IME height until enter settles). Manage lists memoize row/empty props and pass raw editor text (normalize tags only on open/save). `TimeField` isolates the sheet type box so typing doesn't re-render wheels; `PickerSheetTypeField` and note edit pads use `useBufferedTextInput`; `EmojiIconField` buffers input + memoizes the 28-cell grid; `SelectField` / `MultiSelectPillRow` size their sheets from unfiltered options; filter-sheet option search clears on next open (not during exit); search re-focus waits for sheet exit; `AmountCalculator` dismisses the host keyboard on open; recurring catch-up shows the created count inline instead of an OK popup.
- **Reason:** Owner: New category autofocus was laggy/haphazard, every field should feel natural, and the catch-up result popup was improper.
- **Impact:** Do not reintroduce a fixed focus timer or remount-on-ready shells. Do not control fields that re-render a list per keystroke. Recurring catch-up no longer shows `Created N…` in a notice dialog.

### 2026-09-14 — Categories report category trend line

- **Changed:** Categories matrix report adds a **Category trend** line chart below the table (`ui/analysis/AnalysisCategoryTrend.tsx` + pure `categoryTrend.ts`): one point per period in table order, at the matrix column width, in a horizontal ScrollView so long windows scroll instead of squeezing labels; series = the rows on screen (Category chip = that category, All categories = total line). Shared owners added: `matrixColumnTotals` (`domain/analysis/aggregation.ts`) now feeds both the matrix footer and the chart; `analysisFlowSolid` (`ui/analysis/analysisFlowColors.ts`) replaced the matrix's local flow-colour ternary.
- **Reason:** Owner asked for a line graph of the selected category at the end of the Categories report.
- **Impact:** Also shows on the account-drill variant (same report component). Single-period window = one dot; empty table = no chart. Extend `categoryTrend.ts` for chart math — do not fork totals or colours.

### 2026-09-14 — Breakdown rows open the txn sheet

- **Changed:** Analysis **Payees · modes · tags** ranked rows are tappable (`AnalysisRankedList` `onPressItem` → `useAnalysisTransactionSheet.openBreakdownField` → `breakdown-field` sheet query + `filterAnalysisLinesForBreakdown` in `domain/analysis/aggregation.ts`). Covers Payees | Modes | Tags and the No payee / No payment mode / No tags buckets.
- **Reason:** Owner asked the breakdown table to open its transactions like other Analysis lists.
- **Impact:** Bucket names + trim/flow rules live in domain next to the ranking builders — extend `filterAnalysisLinesForBreakdown` instead of filtering in the screen.

### 2026-09-14 — Reward point conversion (discardable)

- **Changed:** One `1 pt = ₹X` per account + create-time snapshot on each transaction (v36 `reward_point_value_paise`, DEFAULT 100). Cashback ₹ = `convertedCashbackAmountMinor` (amount × % × point value, one round); 2-arg `cashbackAmountMinor` stays identity. **No points wallet** / **no per-txn override**. Doorway = **Cashback rates** header ring → **Reward conversion** sheet (Save value / **Apply to existing cashback (N)** one-write restamp). Ledger pill `5%*0.25 CB`; form / detail well `5%*0.25` + `valueAccent`; By-rate / matrix key by `{ % , point value }` with flag-on sort (nominal % → effective → count) while the **Cashback %** filter sheet stays nominal. Cap rules still match nominal %; cap ₹ is converted. Backup + Excel Accounts column carry the value.
- **Reason:** Owner cards earn points; a “5%” card at ₹0.25/point is really 1.25% and the app claimed the nominal rate.
- **Impact:** Discardable `features/rewardConversion/` (README lists host hooks). `REWARD_CONVERSION_ENABLED = false` restores pre-feature math / strings / By-rate `|₹|`-first and matrix `%` desc / count; **writes still stamp**; stored paise stay. Flag on + every value ₹1.00 changes **only** the locked By-rate sort (matrix pairs merge). `domain/**` must not import the feature (numbers default 100).

### 2026-09-14 — Analysis All-categories donut

- **Changed:** All-categories screen adds a **Category share** donut (`react-native-svg` 15.15.4) between the period sub and the list: top 8 categories + **Others**, token-derived palette in `ui/analysis/categoryDonut.ts`. Slices at 5%+ show an outside **%** (slice colour, leader/arrow); drag around the ring to rotate; slices are not tappable (list rows open the sheet). List rows take `dotColorByCategoryId` (top 8 own colours, grouped rows slate) as the donut legend.
- **Reason:** Owner asked for a pie of category share on **View all categories**, with table colour dots that match the chart, then rotatable outside % labels and no wrong-category tap.
- **Impact:** Native rebuild + reinstall (Metro reload never adds the module). Do not add a second chart palette or chart library. Do not put `onPress` on the ring Circles.

### 2026-09-05 — Historical audit docs removed

- **Changed:** Deleted closed audit HTML/MD, `docs/outdated dump/`, `docs/superpowers/`, inventory xlsx dumps, and `AUDIT_PROGRESS.md`. Live map is this file + `AGENTS.md` + `docs/IMPLEMENTATION.md` + `docs/UI.md`. Kept user guide, Excel samples, and `docs/AI-LEDGER-SYNC-AUDIT.md`.
- **Reason:** Owner asked to drop docs that are not required. App layers were not moved.
- **Impact:** Do not restore those audit reports. Do not treat missing audit files as a bug.

### 2026-09-05 — Unique Android release signing key

- **Changed:** `plugins/withAndroidReleaseSigning.js` wires `assembleRelease` to gitignored `credentials/wmsg-release.keystore` (Expo `credentials.json`). Debug / Dev Client still uses `android/app/debug.keystore`.
- **Reason:** Android Developer Console needs a SHA-256 that is not the well-known RN debug cert.
- **Impact:** Back up `credentials.json` + the `.keystore` file. Do not register the debug fingerprint. Rebuild the release APK after this. Do not commit those two files.

### 2026-09-04 — Android applicationId is `com.wmsgmanager.app`

- **Changed:** `plugins/androidDevVariantIds.js` + `app.json` `android.package` to `com.wmsgmanager.app`. Debug is `com.wmsgmanager.app.dev`. SMS Kotlin / ProGuard keep is `com.wmsgmanager.app.sms`. Deep-link scheme stays `expensemanager`.
- **Reason:** Limited-distribution Android Developer Console only registers package names never seen on Android; `com.expensemanager.app` was already on a certified phone.
- **Impact:** New app on the phone (empty books). Old `com.expensemanager.app` install stays until uninstalled. Native rebuild + reinstall. Keep `app.json` `android.package` equal to `RELEASE_APPLICATION_ID`. Dev-variant + SMS plugins throw if they drift (`assertConfiguredReleasePackage`). Do not set it to `.dev`. Do not put `applicationId` on `buildTypes.release`. Restore books via Excel / full backup if needed.

### 2026-09-02 — Live SMS tray posts from the receiver (no JS wait)

- **Standing constraint:** Do **not** restore `TIME_INTERVAL`, in-process 5s sleep, Headless JS, or a live-SMS FGS. Those only showed the tray after the UI opened (JS timers freeze; headless shares the frozen JS thread).
- **Current:** `SmsLiveReceiver` is the sole live SMS notification poster in every app state and posts NotificationCompat immediately, independently of JavaScript. Title is Amount \| Payee \| Date \| Time (`formatSmsTraySummary`). Amount token matches `extractAmount.ts` (do not drop the non-digit bounds — `1651.75` was showing as `165`). Payee is the one quiet-fill name/alias, else omitted. Date/time mirror `extractDate.ts`. Gate file also stores payees, account keywords, payee scope, and profile date/time format. JavaScript updates the inbox only; queued events and catch-up never post the tray. Repeat native broadcasts replace the same body-hash tray id. Plugin `1.9.3`. `liveSmsNativeTray.test.ts` + `SmsProvider.live.test.tsx` enforce sole ownership; `smsLiveNativeConfig.test.ts` enforces ordered atomic snapshot publication + failure recovery; `verify:android-sms` checks generated-source freshness. Native rebuild + install the matching APK.

### 2026-09-01 — Typed fields skip stale Android IME value

- **Changed:** `useBufferedTextInput` / `nativeTextWrite` keep Remarks, Search…, Notes/T-id, and `TextField` **uncontrolled while typing**. Parent `value` is written only for Clear / suggestion pick / seed. Search × slot width is always reserved; remarks accept tick is overlaid (does not shrink the input).
- **Reason:** Fast typing could repeat the first letters or insert a double space — Android IME already applied the key, then a slow list re-render wrote a stale `value` (and the first character mounted × / the tick).
- **Impact:** Do not pass `value={query}` on a typed field that re-renders a list each keystroke. Clear / pick must use `applyExternalText`. Do not re-control TextInput to “sync” the parent.

### 2026-09-01 — Txn list Back keeps scroll

- **Changed:** Cashback cap bridge keeps last paint on Edit/Back (`useSoftRefreshLoading` — do not `setCapsReady(false)` and swap the list for a spinner). Full-page txn lists restore scroll Y via `useRestoreTxnListScroll` + `captureListScrollRestore` (Cashback amount / Top spends / Transfers, Search, Global Transactions, account ledger). Popup drills unchanged (`analysisSheetTxnRestore`).
- **Reason:** Scrolling Cashback amount, opening a txn, Edit, Back landed at the top because the cap reload unmounted the list.
- **Impact:** Do not flash `LoadingCenter` on the cashback report after the first cap paint. Do not invent a second scroll-restore helper — extend `analysisSheetTxnRestore`.

### 2026-08-29 — Test-suite Phase 3 closed (owner decisions)

- **Changed:** Locked account Home Trf volume as **abs(net)** (product, not a characterisation). Declined `better-sqlite3` / `node:sqlite` and Maestro/Detox. **Kept** incremental `runMigrations` (do not collapse to “latest CREATE only”) — the device DB is a real ledger even though the app is not in a store. Comments in `cashflowScope.ts`, `db.ts`, `AGENTS.md`, `IMPLEMENTATION.md`.
- **Reason:** Owner asked for the software decision on remaining Phase 3 gates and whether unreleased software still needs old migrations.
- **Impact:** Do not add Detox/`better-sqlite3`. Do not change account Trf volume to outbound-leg sum. Do not delete v4/v6/v10/v19/v30 rewrite steps to “simplify” schema. Status: `docs/TEST-SUITE-AUDIT-AND-PLAN.html` Phase 3 **Done**.

### 2026-08-29 — Test-suite Phase 3 (ungated: F9 rewrite+DST, F10 characterisation)

- **Changed:** Characterised account-scope transfer volume as `abs(net)` of that account’s transfer legs (out −2000 + in +500 → volume 1500, not outbound 2000; equal in+out → 0). Portfolio still unique-txn volume. Extra in-memory tests for data-rewriting migrations v4 type codes, v5 dense `sort_order`, v6 Ionicons→emoji, v10 `individual`→`account_wise`. `isoToLocalDate` is local noon on DST edges; `localDateToIso` uses local Y/M/D. No production behaviour change. Did not add better-sqlite3 / Maestro / Detox.
- **Reason:** Domain suites could stay green while Home account Trf volume, upgrade rewrites, or UTC-midnight Date shifted a civil day.
- **Impact:** Superseded by the Phase 3 closed row above. Account Trf = abs(net). Migrations stay. No better-sqlite3 / Maestro.

### 2026-08-29 — Test-suite Phase 2 (masters, cards, trackers, zip)

- **Changed:** Added in-memory tests: one credit-card fixture through `getAccountLedger` + `buildCreditCardStatus` (cash-flow stored opening; negative = debt; ledger current = Cards `outstandingDisplayMinor`); payee delete nulls txs + templates then removes the payee; cashback rate create/list/delete + duplicate % / 0%; bill-tracker storage create / name clash vs accounts / cycle payment CRUD with domain paid-maths; Device A backup → Device B `user_id` remap then zip rematch (last-segment id, unique filename+size, wrapping folder, missing member ≠ clean success). No production behaviour change.
- **Reason:** Domain/UI suites could stay green while Cards vs ledger sign, payee delete, tracker writes, or post-restore zip rematch broke.
- **Impact:** Status lives in `docs/TEST-SUITE-AUDIT-AND-PLAN.html`. Phase 3 ungated (F9 rewrite+DST, F10 characterisation) is Done. Remaining = F4 / E2E / F10 product — ask before better-sqlite3 / Maestro / Detox. Do not invent a second credit-card polarity.

### 2026-08-29 — Overlay chrome smash (UI audit tickets 01–06)

- **Changed:** `MasterEditorModal` uses Budget overlay chrome (`selectSheetStyles.sheet` + `sheetTitle` + `FormFooter` `safeArea={false}`). `OverlaySheetFooter` is the one Cancel/Apply/Done/Grant row. SMS Helper dialogs import `WarningDialogBody` / `warningDialogStyles`. Excel drop-zone / success / table cells use `space` (32/16/8). Named `iconSize.tab` / `calculatorKey` / `mediaHero*`. Investments 3-up pills stay (documented).
- **Reason:** UI consistency audit 2026-08-29 — leftover chrome forks, not a second palette.
- **Impact:** Do not copy overlay footer StyleSheets. Do not put amber Cancel on master add/rename. Do not convert Investments Outflows/Inflows/Net to `FilterChipStrip`. MasterEditorModal 16-all-around + homemade footer is gone (supersedes 2026-08-28 overlay-footers impact).

### 2026-08-29 — Test-suite Phase 1 (storage seams)

- **Changed:** Added in-memory tests that *call* `deleteAccount` (cascade vs a surviving second account), recurring storage Accept/Cancel/template Save (`nextDueAfterTemplateSave` keeps an earlier unpaid date), and `listAnalysisLines` mapping (inclusive dates, transfer null cats, archived, investment, blank vs 0% cashback, civil-day strip). No production behaviour change.
- **Reason:** Domain suites could stay green while account delete, catch-up writes, or Analysis SQL mapping broke.
- **Impact:** Status lives in `docs/TEST-SUITE-AUDIT-AND-PLAN.html`. Phase 2 (F5–F8) is Done. Still not real SQLite FK/CASCADE.

### 2026-08-29 — Regression-suite audit (high-ROI identities)

- **Changed:** Strengthened tests for inclusive date edges, FY `fyChunkIndex`, Analysis last-N ISO windows (frozen clock), Home as-of vs in-window flow, storage ledger after edit/delete, schema v19/v30 data rewrites, Excel export→import cell compare, backup recurring templates, and cross-feature money/search/budget journeys. No production behaviour change.
- **Reason:** ~2,400 existing tests were heavy on domain happy paths and SQL-mock CRUD; silent-breakage risk sat at layer seams (totals after write, unfrozen Analysis grains, migrations, Excel round-trip).
- **Impact:** Do not treat storage mocks as real SQLite. Do not add Detox/`better-sqlite3` without an explicit ask. Copy the gold test shapes in Project Rules §1.

### 2026-08-29 — Backup / Excel data-safety audit

- **Changed:** `.embackup` serialize omits `pin_hash`. Restore rewrites attachment `storage_key` to `attachments/{id}` and refuses path-escaping ids before DELETE. SMS fingerprint `transaction_id` is in the pre-DELETE integrity check. Excel import: blank cashback = no rate, `0` = explicit 0%; a Linked T-id that appears as a Transaction Id in this sheet links to the newly imported row. Date cells that are local midnight use the local civil day. Zip restore ignores `..` members; zip export refuses unsafe ids.
- **Reason:** End-to-end backup / attachment zip / Excel audit — silent 0% cashback loss, same-device Excel link pointing at old T-ids, PIN hash in the shareable file, zip-slip / storage_key escape.
- **Impact:** Do not put `pin_hash` back in the backup JSON. Do not treat Excel cashback `0` as blank. Do not prefer a live T-id over a Transaction Id in the same import sheet. Use `canonicalAttachmentStorageKey` — do not concatenate `attachments/` + raw backup ids.

### 2026-08-29 — Overlay rise starts after card layout

- **Changed:** `CenteredOverlay` still waits for Modal `onShow`, then starts a shared-value rise on the card's first `onLayout` (`overlayShouldStartEnterMotion`). Chrome stays mounted through exit so the reverse rise can paint. Analysis / Budget / Cards transaction lists use this same overlay — no second kit.
- **Reason:** Owner: tapping a category / subcategory (any transaction-list popup) still paused, then snapped in with no rise. Layout `entering` spent its clock while 40 ledger rows were measuring.
- **Impact:** Do not attach Reanimated `entering` in the same commit as a heavy overlay body. Do not start the rise on `onShow` alone. Web/Jest still skip the native-show wait and paint at rest.

### 2026-08-29 — Crash UI keeps a GestureHandlerRootView

- **Changed:** `RootErrorBoundary` wraps `GestureHandlerRootView` (Expo Router `Try` replaces RootLayout). `(tabs)/_layout` and Analysis stack reports (`AnalysisNativeStackShell`) have local roots too.
- **Reason:** Owner: Analysis tab threw `GestureDetector must be used as a descendant of GestureHandlerRootView`; Try again (GH Pressable) then crashed the recovery screen and froze the app.
- **Impact:** Do not put crash / tab Try again Buttons outside a GH root. Calendar portrait swipe still keeps its own wrap (no `flex:1` inside ScrollView).

### 2026-08-29 — Overlay enter waits for Modal onShow

- **Changed:** `CenteredOverlay` holds backdrop + card until RN Modal `onShow` (`overlayWaitsForNativeShow`). Ignore IME resize during `OVERLAY_IME_RESIZE_LOCK_MS`. `useOverlayMount` mounts on the opening render. Filter draft seeds on that render, not `useEffect`.
- **Reason:** Owner: Search → Filters with no keyboard still paused a beat, then the sheet popped in with no rise. Enter was playing while Android was still opening the native window.
- **Impact:** Do not attach overlay enter on the first Modal frame. Do not hold chrome for IME. Do not add a Search-only animation. Web/Jest skip the native-show wait.

### 2026-08-29 — Action blue is fill + on-navy ink

- **Changed:** `PRIMARY` `#1d4ed8` (`primary`) is solid fill only. `PRIMARY_INK` `#6bb6ff` (`primaryInk`) is labels, outline chips, Button / dashed-button text on navy. `primaryGlow` / `primarySoft` / `btnPrimaryBorder` derive from ink; `primaryA*` stays on fill. Home focused tab face is fill; idle Home glyph + title are ink.
- **Reason:** Dark fill made Analysis All accounts, months-hub Recent Transactions, and outline buttons unreadable.
- **Impact:** Do not paint on-navy type with `colors.primary`. Do not use `primaryInk` as a solid chip fill. Do not merge the two hexes.

### 2026-08-29 — Search Filters paints on open so the sheet can rise

- **Changed:** `sheetLayoutReadyOnOpen` always returns true. Search Filters still blurs + dismisses first. Holding chrome until IME hide (stale Android metrics) left a blank Modal then snapped the heavy card in.
- **Reason:** Owner: tapping Filters on Search had no animation.
- **Impact:** Do not wait on `Keyboard.metrics()` before painting overlay chrome. Do not add a Search-only overlay.

### 2026-08-29 — Bottom-nav fade matches shell fade

- **Changed:** `motionDuration.tab` is **140** (same as `fade`). Bottom tabs still fade, not slide.
- **Reason:** Owner: 80ms tab swap felt like no animation.
- **Impact:** Change `ui/motion/tokens.ts` only. Do not add a sideways tab slide.

### 2026-08-29 — Overlay sheet travel matches the calculator

- **Changed:** `motionDistance.card` is **72** (same as `screen`). Search filters, Cards/Analysis/Budget lists, pickers, and the calculator share that rise. Still FadeInDown, not full-window SlideInDown.
- **Reason:** Owner: the 36px overlay lift felt like no animation on Cards and Search.
- **Impact:** Change the clock in `ui/motion/tokens.ts` only. Do not add a per-screen distance.

### 2026-08-29 — Overlay replace uses the shared exit clock

- **Changed:** `afterOverlayReplace` + `useOverlayHandoff` wait `overlayExitDuration` when overlay A is replaced by B (Budget breakup / ⋮ / % / +). `OverlayPortal` updates the portaled node without clearing the host slot. Cards / Analysis / Budget pickers still use `CenteredOverlay` — no second overlay kit. (Transaction drill lists are full-page routes since 2026-12-26.)
- **Reason:** Owner: Budget and Cards popups felt like they had no animation. The miss was stacking two Modals, not a missing motion language.
- **Impact:** Do not open the next Budget sheet in the same tick as closing the previous. Nested pickers on Add/Edit stay stacked. Do not fold this into `afterOverlayClosed`. Do not add per-row MotionView on Budget boards.

### 2026-08-29 — Analysis Hide archived is a header ring

- **Changed:** Analysis **Hide archived accounts** moved from the labeled `HideArchivedAccountsToggle` row under the period chips to `HideArchivedAccountsHeaderButton` (`HeaderIconButton`, same ring as Home **+**). Tap toggles immediately. Hub: `AppHeader` `right`. Reports / All categories / account drills: `useHideArchivedAccountsStackHeader`. Search Filters still use the labeled switch.
- **Reason:** Owner: the Analysis row took too much space; wanted a top-right button like **+**.
- **Impact:** Do not put `HideArchivedAccountsToggle` back under Analysis chips. Do not open a popup before toggling. Do not give Search a header ring for this flag.

### 2026-08-28 — SMS tray tap finds inbox card after live hash→dev

- **Changed:** Tray tap Add looks up the inbox card with `findSmsCandidate` (exact id, then `hash:…` alias, then unique SMS body). Parse stores `hashAlias` on `dev:` candidates. Add waits while inbox refresh is in flight instead of showing “SMS candidate not found”. Notification payload includes `smsBody` so sender-format mismatches can still match.
- **Reason:** Live alert can post before inbox enrich; catch-up then lists the same SMS under `dev:{_id}`. Exact-id lookup showed a miss while the inbox card was still there.
- **Impact:** Do not exact-match `smsFingerprint` for tray Add. Do not declare miss while `syncing`. Reuse `findSmsCandidate` — do not add a second lookup.

### 2026-08-28 — Older audits are history (M0 + §7 walk)

- **Changed:** Docs only. Bank Excel `Data import/` removed from the working tree + `.gitignore`. Four older audits stamped “do not use as live truth.” Report §7 walked; this ledger stays a map (no 71-item dump). `createExclusiveActionLock` stays in `ui/components/exclusiveActionLock.ts`.
- **Reason:** Audit M0-01 / M0-02 + Step 5.
- **Impact:** Do not treat maintainability / near-duplicate / consistency / color audits as live instructions. Do not paste comprehensive-report §7 into this file.

### 2026-08-28 — Overlay footers + Settings hops + sheet pads

- **Changed:** Home custom-range Cancel/Apply, Tags **Done**, and SMS Helper Grant / Open settings sit in `CenteredOverlay` `footer` (same family as Search Filters / Analysis custom range). Settings hub hops use `pushSettingsScreen`. Select / Tags / Filters import `selectSheetStyles.sheet`. Categories + Subcategories kind chips are `FilterChipStrip` (`kindFilterChips.ts`); kind tap does not `setLoading(true)`.
- **Reason:** Audit M12-01 / M12-04 / M12-07 / M11-05 / M11-06.
- **Impact:** Do not put overlay CTAs in the scrolling body. Do not copy a local 12px sheet pad. Do not `router.push` a Settings href from the hub. Do not fold Categories into SimpleMaster. MasterEditorModal 16-all-around stays. Filter `sheetLayoutReadyOnOpen` is unchanged.

### 2026-08-28 — Leftover P3 honesty (ticket 12)

- **Changed:** `formatYearMonthLabel` lives in `domain/dates`. Restore FK check fail-closed. Zip restore preflights members. Root crash UI is `RootErrorBoundary` (tokens + Try again). Global tab day Net uses `listGlobalDayTotalsForIsoDates`; last-good full-day totals live on `GlobalRecentPaintCache.dayTotals`. Recurring Detail/Edit loads archived pots. Unused pause helper and SMS catch-up window helpers deleted. Merchant/balance keyword columns kept (no Settings chips).
- **Reason:** Audit leftover P3 + deferred M12-03.
- **Impact:** Do not hand-build `MMMM yyyy`. Do not swallow `PRAGMA foreign_key_check`. Do not treat a partial zip write as a clean restore. Do not add Settings chips for unused merchant/balance keywords. Do not export a second ErrorBoundary from `(tabs)` / Settings.

### 2026-08-28 — Analysis Hide archived + honesty

- **Changed:** Analysis **Hide archived accounts** (default off = include) is a session flag shared by every Analysis route. Loads include archived pots; hide filters lines and pots together. Custom / 1-period Top categories hides “vs prior”. Cashback report lists all matching txns (no Load next). Calendar month resyncs when the profile FY first loads. Unused hub ranking helpers deleted.
- **Reason:** Audit M5-04 / M5-01 / M5-03 / M5-07 / M5-06.
- **Impact:** Do not mix `listAccounts` (live) with unfiltered analysis lines. Do not add a SQLite hide column. Do not add a Budget toggle. Do not put Transfers on the gallery. Do not add another FY-quarter helper.

### 2026-08-28 — SMS one-save + Dismiss restore

- **Changed:** `saveSmsTransaction` passes `smsFingerprint` into `createTransaction` so the expense and “used” mark share one `runDbWrite` / `withDbTransaction`. Unqueued `upsertSmsFingerprintAddedInWrite` runs inside that write. Inbox Dismiss still slides away first; a failed hide write restores the card and sets `syncError`.
- **Reason:** Audit M9-01 (two writes could split) / M9-05 (failed Dismiss left the card gone with no error).
- **Impact:** Do not call queued `upsertSmsFingerprintAdded` after `createTransaction` (nested `runDbWrite` deadlocks). Do not add a Dismiss confirm. Amount parse is unchanged.

### 2026-08-28 — Disk / wipe / write-queue hygiene

- **Changed:** Account delete purges transaction receipt files (notes already did). Tracker delete purges note photos after SQLite. `convertMasterScope` calls `clearAllPaints()`. Forgot-PIN wipe resets group-by-type + card-reminder columns and drops the duplicate wipe-table name. SMS detach and smsHelper entry writes use `runDbWrite`.
- **Reason:** Audit M1-01 / M7-03 / M1-02 / M1-03 / M1-04 / M1-06.
- **Impact:** Do not purge files before SQLite succeeds. Do not invent a second paint cache. Do not wrap `clearSmsFingerprintsForTransaction` in a nested `runDbWrite` (deadlock).

### 2026-08-28 — Reminder FormFooter + inbox Add navigate lock

- **Changed:** Card-payment-reminder overlay Save is FormFooter (`safeArea={false}`, `onSave={onSave}`). Inbox Add holds `createExclusiveActionLock` in `smsInboxAddNavigate` until SMS New unmounts (one `router.push`).
- **Reason:** Homemade reminder Buttons skipped the shared Save lock (M12-02). Double-tap inbox Add stacked two New screens (M9-02).
- **Impact:** Do not add a reminder-only mutex or a second FormFooter lock on the inbox card. SMS Add Save still `back()`.

### 2026-08-28 — Storage shared internals listed in §5.4

- **Changed:** §5.4 now names helpers that already exist: `sqliteErrors`, `denseSortUpdate`, `normalizeOptionalText`, `normalizeMasterIcon`, `masterListWhere`, `masterLookups`, `ids`, `paintLoadTiming`.
- **Reason:** Docs-only audit ticket 01 (M1-05). A future session that missed these would copy them.
- **Impact:** Do not invent a second unique-constraint helper, dense-sort UPDATE, optional-text/icon normalizer, scoped-list WHERE, batch name map, id/timestamp, or paint-load timer. No new files.

### 2026-08-28 — Template Save pointer follows the new calendar (M8-01)

- **Changed:** `updateRecurringTemplate` sets `next_due` via `nextDueAfterTemplateSave` (catch-up listing under the saved pattern, from current `next_due`, posted/skip excluded). Posted occurrence dates for one template live in `listPostedOccurrenceDatesForTemplate`.
- **Reason:** After later-first Accept, amount/name/tag Save used `nextOccurrenceAfter(lastPostedDate)` and dropped an earlier unpaid date (❓ Q3 Option A).
- **Impact:** Do not jump `next_due` from last-posted alone. Walk from current `next_due`, not `start_date`. Accept/Cancel stay on `nextDueAfterResolve`. Do not rewrite posted occurrence transactions.

### 2026-08-28 — Unused leftovers only (no lookalike merge)

- **Changed:** Deleted unused aliases (`cashflowListLineMinor`, `cashflowTransferNeutral`, scope converters, `reportingLineMatchesFlow`, `emptyAnalysisTotals`), unused `listLastTransactionDates`, catch-up re-export `ui/recurring/exclusiveActionLock.ts` (callers use `ui/components/exclusiveActionLock.ts`), and the `prototype/**` sketch folder (never imported by the phone app). Removed `prototype:cc-status` script.
- **Reason:** Owner asked which files are required; then asked to drop only proven unused leftovers.
- **Impact:** Do not restore those aliases. Do not merge lookalike money/date/SMS helpers from `docs/NEAR-DUPLICATE-LOGIC-AUDIT.md`. Do not use old prototype HTML as visual source.

### 2026-08-28 — Exclusive Save lock on shared chrome

- **Changed:** `createExclusiveActionLock` lives in `ui/components/exclusiveActionLock.ts`. FormFooter, MasterEditorModal, and WarningDialog confirm hold the lock until the async Save/Confirm settles. Catch-up row Accept keeps its own lock. Budget `assertWrite` runs inside `runDbWrite`. Excel Confirm import wraps `runCommit`.
- **Reason:** Double-tap Save could insert two rows (txn / budget / tracker payment) before React `saving` painted.
- **Impact:** Pass `onSave={handleSubmit}` (the promise), not `() => void handleSubmit()`. Do not add a second mutex.

### 2026-08-28 — Counts follow Settings grouping (no decimals)

- **Changed:** `formatGroupedCount` moved to `domain/money` (`groupIntegerDigits`). Count wells / search caption / SMS inbox match count take profile `amountDisplayFormat`. Never decimals; `integer` format = no commas.
- **Reason:** Owner closed audit ❓ Q1 as Option A (M2-02).
- **Impact:** Do not `toLocaleString('en-IN')` for counts. Pass `amountDisplayFormat` into `CountCell` / `CountSplitCard`. Excel export now uses shared `CountCell`/`CountGrid` + grouped per-account cells (single-line shrink); Excel import local count wells are still ungrouped — do not swap their chrome.

### 2026-08-26 — Alpha-ladder collapse (Option B); color palette trimmed

- **Changed:** Twelve over-segmented **generic alpha-rung** tokens removed from `ui/theme/tokens.ts` and merged into their nearest surviving neighbour across 24 production files: `primaryA10→primaryA08`, `primaryA16→primaryA14`, `primaryA42→primaryA40`, `whiteA03/04/06→whiteA05`, `whiteA10→whiteA08`, `whiteA38→whiteA40`, `dangerA18→dangerA14`, `dangerA42→dangerA40`, `veilA15/20→veilA18`. Rule: collapse rungs ≤0.04 apart at low alpha (<0.20) or ≤0.02–0.03 mid; **role-named tokens kept** (`primarySoft`/`primaryGlow`/`btnPrimaryBorder`/`accentBlue`/`accentBlueSoft`, `stroke`/`strokeStrong`/`fieldBorder`, all `switch*`, `onPrimaryLabel`, `moneyNeutral`, `dangerSoft`/`successSoft`, `btn*`, `dialog*`, `scrim*`/`surfaceVeil*`/`sheetDropdown*`, `calendar*Soft`, `dividerSoft`, `chip*FillOn`, `accent*Soft`, `warning*`, `originChip*`) so each named element stays independently re-themeable (same keep-role rule as the `primaryBright` merge).
- **Reason:** Owner-approved Option B — reduce over-segmented alpha ladders. Unlike the `primaryBright` merge (naming cleanup, no pixel change), this **does shift pixels** by ≤0.04 alpha on subtle fills/borders.
- **Impact:** Unique color key names 148 → 136; distinct color values 147 → 135 (whole `tokens.ts`, measured via Node regex against git `7a56422` vs `1f91bf3`). Do not reintroduce the removed rung names. Full audit in `docs/COLOR-USAGE-AUDIT.md` §7.2. On-device spot-check recommended for the lowest-alpha white fills (0.03/0.04 → 0.05) on Settings cards and 0.06 → 0.05 chip/pill fills.

### 2026-08-26 — Debug APK is WM$G - Dev next to release

- **Changed:** `plugins/withAndroidDevVariant.js` (in `app.json`) keeps `defaultConfig.applicationId` as `com.expensemanager.app` and adds debug `applicationIdSuffix ".dev"` + launcher **WM$G - Dev**. Ids SSOT: `plugins/androidDevVariantIds.js` (plugin + battery `capture/android/androidPackage.ts`). Release `assembleRelease` stays **WM$G** / `com.expensemanager.app`. AGP 8 forbids `applicationId` on `buildTypes`. SMS ProGuard keep is written by `smsLiveNativeSources` on prebuild (do not hand-edit gitignored `proguard-rules.pro` only). `verify:android-sms` asserts the release id, suffix, SMS sources, tray icons, and permissions.
- **Reason:** Owner wants the Expo client and the release APK both installed, with SMS / notifications / battery working on the release APK.
- **Impact:** Do not change `app.json` package/name for this. Do not put `applicationId` inside `release { }`. Two icons = two SQLite stores. Native rebuild + reinstall; Metro does not retarget the id.

### 2026-08-26 — Full AI_LEDGER ↔ codebase sync

- **Changed:** Exhaustive audit in `docs/AI-LEDGER-SYNC-AUDIT.md`. Ledger map corrected: wrong paths (`AppPressable`, `FloatingTabBar`, `toAttachmentDraftItems`, OverlayHost export), `extractAmountMinor`, missing routes/folders (`storage/prefs`, `storage/sms`, `domain/text`, attachments hub, month/recent), installed reuse libs, hazard table now matches `AGENTS.md` §3.1 (plus Metro require-cycle). Named APIs were already real — this was under-listing + a handful of wrong files, not invented architecture.
- **Reason:** `/clean-maintainable-code` — ledger must match code so the next agent does not fork from a stale map.
- **Impact:** Re-read §2–§6 after this date. Full inventories stay in the audit, not in this map. Sister-doc schema numbers: README was 24; IMPLEMENTATION §7.3 opened at 16 (header already 28).

### 2026-08-26 — Bill trackers (not accounts)

- **Changed:** Discardable `features/billTracker` (schema **v29**). Own tables. Settings → Accounts dashed doorway. Cards hub title-line cycle All / Accounts / Trackers with counts (`BillTrackerSourceCycle`). Cycle log is typed amounts + tick, not ledger FIFO. Names unique vs **every account**. `notifyBillTrackerBooksChanged` reschedules the existing Android card-reminder jobs. Notes pad + All-attachments parent `bill_tracker_note`.
- **Reason:** Owner wanted statement/due tracking for cards that must not appear in account dropdowns.
- **Impact:** Do not store trackers in `accounts`. Do not show them in Add-transaction pickers. Discard via the feature README host-hook list.

### 2026-08-26 — Time wheel AM/PM snaps; no rubber-band empty column

- **Changed:** Finite 2-row AM/PM uses `finiteWheelSnapOffset` + `withTiming` (stays between AM and PM). Hours/minutes still `withDecay` + loop. Selection emits when the wheel settles, not on every index during a fling (`useAnimatedReaction` removed).
- **Reason:** AM/PM `withDecay` + `rubberBandEffect` flung both labels out of the 5-row window (empty for a moment). Per-tick `runOnJS` made hours/minutes feel laggy.
- **Impact:** Do not put rubber-band decay on the 2-row column. Do not add a second time-picker library unless this wheel is proven unfixable. Keep math in `timeWheel.ts` worklets with passed `rowHeight`.

### 2026-08-26 — Attachments hub uses the same cards as Excel

- **Changed:** Attachments hub paints `HubActionCard` (Backup green, Restore blue, All amber). Excel and Full backup hubs now use the same shared card; local copies removed.
- **Reason:** Owner: Attachments page cards should look like Excel and Full backup.
- **Impact:** Do not add a fourth hub-card copy. Tones live in `hubActionCardTone.ts`.

### 2026-08-26 — Attachments is a Backup & Restore hub

- **Changed:** Backup & Restore first page has three doorway rows (Excel, Full backup, Attachments). Attachments leaf screens live under `/settings/attachments`. Zip backup/restore/All logic is unchanged.
- **Reason:** Owner: nest Attachments like Excel and Full backup (try the extra tap; easy revert).
- **Impact:** Do not put Backup / Restore / All back on the first page unless the owner asks to revert. The Attachments hub uses `HubActionCard` like Excel / Full backup.

### 2026-08-26 — Share/Open uses the real filename

- **Changed:** Share and Open copy the UUID file to cache as `original_filename` (`shareHandoffFilename` + `copyAttachmentForSystemShare`). MIME is passed on share. Stored path stays `attachments/{uuid}`.
- **Reason:** Owner: sharing `A.pdf` sent the id with no extension, so the system treated it as a bin.
- **Impact:** Do not share/open the stored UUID path. Do not write handoff copies into `attachments/` or `attachments/temp`.

### 2026-08-26 — Search open date chips say From / Until

- **Changed:** `formatIsoRangeForDisplay` open start → **`From {date}`**, open end → **`Until {date}`**. Both ends still **`date to date`**. Same helper as ledger Recent (that path always has both ends).
- **Reason:** Owner: do not show `date to …` / `… to date` on Search chips.
- **Impact:** Do not restore `…` for a missing range side. Keep one helper — do not fork Search-only copy.

### 2026-08-26 — Sideways-scroll chips show the full label

- **Changed:** Search applied-filter chips no longer cap at 220px. `horizontalChipNoTruncate` (`flexShrink: 0`) is shared with `FilterChipStrip`. The row scrolls; labels stay one line with no ….
- **Reason:** Owner: long filter chip names showed … even though the chip row scrolls.
- **Impact:** Do not restore `maxWidth` or label `flexShrink` on those strips. Wrapping chip wells (filter sheet, SMS keywords) stay as they are.

### 2026-08-26 — Attachment names are renamable (label only)

- **Changed:** `applyAttachmentRename` keeps the extension and never touches disk. Storage write helper is `parsedAttachmentFilename` (domain compose + Zod) used by both table UPDATEs. Edit Save persists via `commitAttachmentDraft` `updateFilename`. UI: `AttachmentRenameOverlay` + `useAttachmentRename`. Fullscreen `create-outline` `onRename={openRename}` (form, view-only transaction detail, All-attachments preview). Not on the All attachments list. Dirty fingerprint includes the filename. Viewer follows draft via `nextVisibleAttachmentDraft`.
- **Reason:** Owner: rename attachments easily without breaking restore.
- **Impact:** Do not rename by moving `attachments/{uuid}` or changing the extension. Do not copy apply+throw into each table — use `parsedAttachmentFilename`. Zip rematch stays id-first (filename+size is only a fallback).

### 2026-08-26 — Search subcategory narrows only its parent

- **Changed:** `matchesTransactionSearch` takes subcategory→parent map. `categoryIdsNarrowedBySubcategories` lists parents that have a subcategory pick. Those parents keep only the picked children; other selected categories stay whole (A + B + B.1 → all of A, only B.1). Empty parent map keeps the old global AND.
- **Reason:** Owner: category with no subcategory pick disappeared when another category’s subcategory was selected.
- **Impact:** Search must pass the parent map. Do not restore a global `subcategoryIds` AND across every selected category.

### 2026-08-25 — Attachments zip rematch after full restore

- **Changed:** Zip restore matches on last path segment (`files/{id}` ≡ `{id}`), finds nested `manifest.json` (wrapping-folder zips), unique filename+size fallback, and clearer reject copy (0 records in books vs ids that do not overlap). Android picker also accepts `application/x-zip-compressed` and `application/octet-stream`.
- **Reason:** Owner: after delete-app → restore `.embackup` → restore zip, “No matching attachment records found.”
- **Impact:** Do not go back to root-only `zip.file('manifest.json')` or exact-UUID-only `planZipRestore`. Keep pick + importZip on `attachmentsZipNoMatchMessage`.

### 2026-08-25 — FormFooter is three Button chips

- **Changed:** `FormFooter` dropped the tinted segmented dock (icon-over-label amber / rose / green wells). It now renders the same `Button` chips as Settings / dialogs: Cancel `secondary`, Delete `danger`, Save `success`. Equal width on View slots; Button `style` is `width: '100%'` only. `FORM_FOOTER_DOCK_HEIGHT` = `BUTTON_HEIGHT` (48). Shared by txn / account / recurring / notes / Budget.
- **Reason:** Owner picked prototype **A** (`prototype/form-footer-modern`) so form Cancel / Save / Delete match the rest of the app.
- **Impact:** Do not rebuild a fused dock or put `flex: 1` on Button. Do not paint FormFooter with `btn*Bg` wells (those stay for caution strips only). Do not fork a transaction-only footer.

### 2026-08-25 — SMS inbox parse-quality cycling chips

- **Changed:** Inbox list header has Account / Date / Time / Amount cycling chips (`FilterChipStrip` per-chip `selected` via `isFilterChipSelected`) plus a matching count on the right. Cycle + match in `domain/sms/inboxParseFilter.ts` (small barrel). Labels in `smsInboxParseFilterPaint.ts` stay a paint model, not `FilterChipItem`. Home vs `?accountId=` doorway is unchanged. **Dismiss all** still hits the whole doorway, not the filtered rows.
- **Reason:** Owner: keep doorway scope; add parse-quality filters under the header. `/clean-maintainable-code`: deep module + Recurring-style paint/chrome split.
- **Impact:** Do not add a second inbox account picker. Do not put these chips in the URL. Do not make Dismiss all follow the chips. Do not import `FilterChipStrip` types into the paint helper.

### 2026-08-25 — Analysis txn sheet rebuilds after Edit (one controller)

- **Changed:** Hub + report/calendar popups share `useAnalysisTransactionSheet`. The tap is stored as a query; rows come from latest analysis lines (`analysisTransactionSheetQuery.ts`). Amount/date/category edits and deletes drop or update in the reopened list. Removed `useAnalysisHubTransactionSheet`.
- **Reason:** Owner: popup from Analysis still showed the old list after Edit → Back.
- **Impact:** Do not snapshot matching rows in screen state. Do not add a second Analysis sheet hook. Load next resets to the first page after a rebuild.

### 2026-08-20 — One `confirmPaint`; Button chip shares one ring token

- **Changed:** `dialogConfirmPaint` / `screenConfirmPaint` collapsed to `confirmPaint`. Primary/secondary share `pillChip`. Blue ring is `colors.btnPrimaryBorder` (Button + SMS Helper tiles). Removed unused `SmsHelperAction` `grow`.
- **Reason:** `/clean-maintainable-code` — two paint names were the same function; chip border was a raw rgba copy.
- **Impact:** New go/destroy CTAs use `confirmPaint`. Do not re-add `filled` or a second paint helper.

### 2026-08-20 — Button chip matches Create-backup Cancel (no solid fill)

- **Changed:** Every `Button` uses navy `surface` + hue border + hue label (the Settings Cancel chip). Removed `filled` / solid primary, green, and red fills. Create & share / Export & share / Backup & share are **success**. Attachments backup/restore now use shared `Button`. PIN keypad Cancel is `secondary`.
- **Reason:** Owner: all pills should look like Create backup Cancel (no solid fill); that screen’s Create & share colour was wrong; check every Settings page.
- **Impact:** Do not bring back `filled` or solid CTA fills. **Superseded 2026-08-25:** FormFooter is three Button chips, not a tinted dock. Excel Download template stays the header chip. New Settings CTAs use `Button` + `confirmPaint`.

### 2026-08-19 — Screen buttons use the same go / destroy hues as popups

- **Changed:** `screenConfirmPaint` sits next to `dialogConfirmPaint` (same success/danger, no solid fill). **Replace all data**, catch-up **Cancel all**, **Relearn**, SMS Helper Soft/Hard tiles now match the action. Form footer + sheet Cancel/Dismiss stay amber wells. `docs/UI.md` §6.1 rewritten from the Button inventory in code.
- **Reason:** Owner: check other buttons, not only popups; UI.md can lag the code.
- **Impact:** **Superseded 2026-08-20:** use `confirmPaint` (the two helpers were the same). Do not paint a wipe/skip/clear as `primary`. Do not fill form footers.

### 2026-08-18 — Analysis chrome un-parked (official blue, to-glue, tokens)

- **Changed:** Analysis scope chips use official `28, 108, 255` (not leftover `61, 139, 255`). Period field uses `iconSize.header` / `calendar` / `chevron`. Custom-range Cancel / Apply sit in `CenteredOverlay` `footer`. Period `range` + window navigator + Trends subtitle join with **`to`**. Transfers subtitle uses `windowRangeLabel` (no raw ISO). Calendar day amounts use `fontSize.xs`; month-nav uses `iconSize.header`; landscape glyphs use `iconSize.chevron`; grey wash is `moneyFlow.transfer.soft`. Investments KPI/pills use `fonts.bold`. Accounts mini-bars **Inc / Exp / Inv / Trf**. Cash-flow gallery desc is Type vs Cash flow. Hub expand carets are Ionicons. Report stack pad is `space[24]`.
- **Reason:** Consistency leftover chrome — tab no longer looks like a parked prototype.
- **Impact:** Do not merge Home vs Analysis period engines. Do not revert the calendar Type KPI matrix or merge it with `AnalysisMatrix`. Do not merge calendar Type / Cash-flow pills with Investments Outflows / Inflows / Net pills. Do not sign Analysis `MoneyText` or calendar month chips. Do not replace Analysis scope chips with `FilterChipStrip`. Do not nest `CenteredOverlay` in the landscape calendar Modal. Do not add PDF / print. Do not map `ANALYSIS_FLOWS` at module load in `AnalysisChrome` (keep inlined `FLOW_OPTIONS`). Settings date-format on Analysis titles is still later work.

### 2026-08-18 — Months-hub Recent is a dashed field under the FY bar

- **Changed:** Account months hub (`app/accounts/[id]/ledger.tsx`) no longer puts a `time-outline` `HeaderIconButton` beside the FY period field. **Recent Transactions** is a full-width `DashedFieldButton` under that field. The FY bar stretches to Screen L/R pad.
- **Reason:** Owner: clock icon was cramped; period field should use the leftover width.
- **Impact:** Do not put Recent back on a header ring on this hub. Same `/accounts/{id}/recent` push.

### 2026-08-18 — Popup button colour matches the action

- **Changed:** `dialogActionPaint` is the one rule: stay/dismiss = primary blue; go-forward = solid green; destructive = solid red. `WarningDialog` (and SMS Soft/Hard) use it. `Button` `filled` works for success and danger.
- **Reason:** Owner: restore and other popup buttons did not match the action; Keep editing / Discard were the intended pair.
- **Impact:** Do not hand-pick Button colours on a new popup. Do not add `cancelVariant` / `confirmFilled` knobs — colour is only `confirmDestructive` + `dialogActionPaint`. **Superseded 2026-08-25:** FormFooter is Button chips, not soft wells.

### 2026-08-18 — Dialog actions show full labels; Discard matches Keep editing

- **Changed:** `WarningDialog` stacks confirm actions full-width. `Button` shrinks long labels (`adjustsFontSizeToFit`) instead of clipping. Discard uses `danger` + `filled` (solid `accentRed`, white bold — same chrome as Keep editing primary).
- **Reason:** Owner: “Share attachments zip” was truncated; Discard looked unlike Keep editing.
- **Impact:** Do not put dialog CTAs back in a 50/50 row. Destructive popup confirms are solid red (see dialog-action paint).

### 2026-08-18 — SheetEnterShell lives next to the enter gate

- **Changed:** Shared `SheetEnterShell` in `ui/navigation`. Removed `enterShell` from `transactionScreenStyles` and the SMS inbox local copy. Account / notes / catch-up no longer import transaction form styles.
- **Reason:** `/clean-maintainable-code` — the blank fill is not a transaction-form style; future AIs were copying it from the wrong file.
- **Impact:** New sheet tools import `SheetEnterShell` + `useEnterTransitionReady`. Do not add a third enter-fill style.

### 2026-08-18 — Sheet tools wait for enter (same as Search)

- **Changed:** New/Edit account, Edit notes, New/Edit recurring, catch-up, and transaction view now use `useEnterTransitionReady` + `SheetEnterShell` before SQLite / spinner / form. `useTransactionDetail` and `useRecurringTemplate` take optional `{ enabled }` (edit only — recurring **detail** stays default-on).
- **Reason:** Those sheet routes were the same miss as Search — load and spinner ran during `fade_from_bottom`.
- **Impact:** Do not start those loads in `useEffect`/`useFocusEffect` without the enter gate. Recurring **detail** is a Settings fade hop — do not wait the sheet clock there.

### 2026-08-18 — Near-duplicate audit documented, not implemented

- **Changed:** Wrote `docs/NEAR-DUPLICATE-LOGIC-AUDIT.md` (true duplicates vs lookalikes that must stay). No code merges.
- **Reason:** Owner asked for the map, then chose not to consolidate while the app works. Saving is ~lines for future AIs, not user-visible.
- **Impact:** Do not start a cleanup session from that file. Do not merge SMS search with keyword matching, Home vs Analysis periods, the two byte formatters, or paint caches. Fold a listed pair only when already editing that file for a real request.

### 2026-08-18 — Search + filter sheet use the shared motion clock

- **Changed:** `/transactions/search` waits for `useEnterTransitionReady` before SQLite, spinner, and search-field focus (same gate as Add/Edit). Re-focus uses `useSoftRefreshLoading`. `CenteredOverlay` holds **backdrop + card** until the IME is gone; IME-hide fallback is `motionDuration.sheet` (not 120ms). Helpers: `sheetOverlayChromeVisible`, `sheetImeHideFallbackMs`.
- **Reason:** Native `fade_from_bottom` was fighting the opening keyboard, and the filter popup started its sheet enter while the IME was still sliding (backdrop first, card later).
- **Impact:** Do not focus Search or start the full-history load during the stack enter. Do not restore a short IME fallback or paint the filter backdrop without the card.

### 2026-08-18 — Jest Reanimated 4 / Worklets setup

- **Changed:** `jest.setup.js` now mocks `react-native-worklets` (`lib/module/mock`) then calls `require('react-native-reanimated').setUpTests()`. Removed the Reanimated 3 `react-native-reanimated/mock` factory.
- **Reason:** That factory loaded NativeWorklets and crashed `MasterAccountPicker.scroll` (`loadUnpackers` of undefined). Official Worklets + Reanimated 4 Jest setup.
- **Impact:** Do not restore a Reanimated-only `jest.mock` without the Worklets mock first.

### 2026-08-18 — Removed unused OverflowPillRow

- **Changed:** Deleted unused single-select `OverflowPillRow` and its overflow-width helper (`overflowPillVisibleCount` + test). Tags stay on live `MultiSelectPillRow`. Option `{ value, label }` type now lives next to that component.
- **Reason:** Owner asked to drop OverflowPill if MultiSelectPillRow already covers the live screens. Zero product callers.
- **Impact:** Do not restore OverflowPillRow. Tags / recurring tags = `MultiSelectPillRow` only.

### 2026-08-18 — Dead-code sweep (safe list only)

- **Changed:** Deleted unused `LedgerTypeTotalsRow`, unused `ui/text/firstGrapheme` re-export, unused `ui/analysis/index.ts` + `ui/cards/index.ts` barrels, unused SpaceMono font, unused aliases (`TYPE_LABELS`, deprecated `*ManageConfig` consts, SMS Cancel/Full-rescan aliases, `isFuzzySubsequenceMatch`, Excel sheet-name helpers, `SelectSheetRow`, unused motion-layer helpers), and unused packages `expo-symbols`, `expo-web-browser`, `prettier-plugin-tailwindcss`.
- **Reason:** Owner approved only the 1000% safe dead-code list (zero live callers).
- **Impact:** Import Analysis / Cards files by path, not `@/ui/analysis` or `@/ui/cards` barrels. Settings masters use `create…ManageConfig()`. Do not restore SpaceMono or the Expo template packages.

### 2026-08-18 — Removed unused in-form link search (250 cap)

- **Changed:** Deleted unused `useTransactionLinkSearch`, `searchTransactionsForLink` (250-row cap), and unused `TransactionLinkSearchOverlay`. Live link pick is `/transactions/search?mode=link` only.
- **Reason:** Owner asked to delete the leftover only if nothing used it. Zero live imports.
- **Impact:** Do not restore an in-form link overlay or a 250-row link pool. Link = shared Search screen.

### 2026-08-18 — Search loads the full history

- **Changed:** `listTransactionsForSearch` returns every matching-scope row (all accounts, or one account). Removed `TRANSACTION_SEARCH_POOL_LIMIT`, `resolveSearchPoolLimit`, `TransactionSearchPoolPage`, the Search banner, and Search **Load next 400**. Empty copy is `searchEmptyBody` (`searchEmptyCopy.ts`) — no “pool/cap” names. Load scope helper is `searchLoadAccountId`. `LedgerLoadNextButton` stays for Recent / Analysis only.
- **Reason:** Owner asked to drop the 400 cap everywhere in Search and not add a size-picker icon.
- **Impact:** Do not restore a 400 / 10k search window. Transactions tab Recent and Analysis sheets still page. Opening Search on a very large ledger may take a few seconds.

### 2026-08-18 — SMS tray tap waits until the app is hot

- **Changed:** Tray tap still uses the same listener + `consumeColdStartSmsNotificationTap` pair, but those only **queue** the SMS id (`ui/sms/smsNotificationTap.ts`). `useSmsNotificationTapOpen` (called from `SmsProvider`) pushes `/transactions/new?smsFingerprint=` after `userId` + `inboxReady`. Last OS response is cleared only after that push.
- **Reason:** The 600ms / `runAfterInteractions` open was cancelled when `navigateToAdd` remounted (and it ran before the inbox existed). Android then only brought the process to Home.
- **Impact:** Do not navigate from the consume callback. Do not add a second tap router. Metro reload is enough (no native rebuild).

### 2026-08-17 — Cards hub last statement first + leftover-centered title

- **Changed:** `CardsHubCard` paints Last statement above Current statement. Last title uses leftover-space `textAlign: 'center'` (left edge → status pill), not left-align.
- **Reason:** Owner asked last bill first, and the heading centered in the space before Due in N / Paid.
- **Impact:** Do not restore Current-first or left-aligned Last title. Shared date row is still `HubStatementDatesRow`.

### 2026-08-17 — All attachments reloads when you come back

- **Changed:** `AttachmentsAllScreen` uses `useFocusEffect` + `useSoftRefreshLoading` (same as Global Transactions). Mount-only `useEffect` left a stale **File not found** after re-attaching from T-id and pressing Back.
- **Reason:** Owner re-attached a missing file, pressed Back, and the index still showed not found until they left the page and opened it again.
- **Impact:** Do not revert this screen to mount-only load. Re-focus must re-check file bytes; first visit still shows the spinner.

### 2026-08-17 — UI.md full sync to shipped chrome

- **Changed:** Rewrote `docs/UI.md` against `tokens.ts` + live tabs / Settings / Cards / Analysis / empty-bleed / switch. Last synced **2026-08-17**.
- **Reason:** Guide still said three tabs, PIN “coming soon”, and missed Cards / Analysis / `LedgerDaySectionListEmpty`.
- **Impact:** Copy chrome from this file + tokens. Five tabs. Security group (pink `soon` token) is App PIN. Bleed empties wrap `LedgerDaySectionListEmpty`. Off-switch thumb is `#dce3ed`.

### 2026-08-17 — Style guide switch thumb matches live tokens

- **Changed:** `docs/UI.md` §2.7 off-thumb is `#dce3ed` (`switchThumbOff` in `tokens.ts`). Last synced **2026-08-17**. **Superseded** by the full UI.md sync above — same hex, now in the full guide.
- **Reason:** Audit #40 — notes still listed `#9aacbf`; the live `Toggle` uses the lighter knob.
- **Impact:** Copy `switchThumbOff` from tokens / this row. Do not restore `#9aacbf`.

### 2026-08-17 — Owner-facing user guide matches the shipped app

- **Changed:** Rewrote `docs/Expense-Manager-User-Feature-Guide.docx` + `docs/_guide_extract.txt`. Rebuild: `python scripts/build-user-guide.py`.
- **Reason:** The sharing guide still described three tabs, SMS Cancel, a first-launch Offline picker, and “charts not ready.”
- **Impact:** Tour must use phone copy (WM$G, five tabs, Dismiss, Keep editing / Discard, Investment as a reporting flag). Do not list Analysis / Cards / notes / recurring tags as missing.

### 2026-08-17 — SMS inbox far-date pill shows the day count

- **Changed:** `measureMessageDateFromReceived` + `formatMessageDateFarLabel`. Caution label is **N days far received vs parsed** (inbox + tray). Far rule unchanged.
- **Reason:** Owner asked why some SMS dates sit far from received, and wanted the gap named as received vs parsed.
- **Impact:** Do not put days-from-today (`RelativeDayHint`) on this pill. Do not restore `Date far from received` or drop “received vs parsed”.

### 2026-08-17 — Search filter sheet open + sticky Apply

- **Changed:** `CenteredOverlay` decides `sheetLayoutReady` before the first committed paint (`sheetLayoutReadyOnOpen`). Search filter button blurs + dismisses the keyboard first. `TransactionFilterSheet` Cancel · Apply use the overlay `footer` slot (not inside the scroll).
- **Reason:** Opening filters from the focused search field remounted the whole sheet after the IME hid — Expo dev felt like 2–3s with no enter animation. Apply was below the fold.
- **Impact:** Do not put filter CTAs back in the scroll body. Do not flip `sheetLayoutReady` in a `useEffect` after the card has already painted.

### 2026-08-17 — Ledger / card-statement empty card keeps Screen inset

- **Changed:** `AccountLedgerTxnListScreen` wraps `EmptyState` in `LedgerDaySectionListEmpty` (same as Global Transactions / search / SMS inbox).
- **Reason:** Bleed list cancelled Screen 12px; an empty statement looked edge-to-edge.
- **Impact:** Month / Recent empty ledgers get the same inset. Do not put raw `EmptyState` on a `bleedHorizontal` list.

### 2026-08-17 — SMS inbox has the same type-to-find as masters

- **Changed:** Inbox header search icon opens `SearchQueryField`. Filter uses `useManageListSearch` + `smsInboxSearchHaystack` (body, matched account name, type, date). Miss → **No matches**. Dismiss all still hits every pending row, not only the visible hits. No date filter / load more.
- **Reason:** Consistency audit #42 — inbox looked like a ledger with no find.
- **Impact:** Do not add a second inbox search box. Sender is not on `SmsCandidate` — do not invent an address column just for this.

### 2026-08-17 — Cards card detail has the account notes icon

- **Changed:** `/cards/[accountId]` header `right` is the same `AccountNotesIconButton` + `useAccountNotesEntry` as the ledger / Settings → Accounts. Opens that card’s notes pad.
- **Reason:** Consistency audit #41 — notes were only on the ledger stack; owner asked for the icon on the statements list, not Open ledger and not a second copy on each bill.
- **Impact:** Do not add + / SMS on the Cards hub or card detail. Do not fork a second notes ring. Individual statement still has no notes icon (same pad is on the parent).

### 2026-08-17 — Empty Settings master lists use EmptyState + Add

- **Changed:** `ManageListEmpty` wraps shared `EmptyState`. Tags / payees / modes / cashback / categories / account types / empty subcategories screen show the same empty card + **Add …**. Search miss stays **No matches**. Per-category “no subs yet” line inside a group box is unchanged (that box already has +).
- **Reason:** Consistency audit #18 — manage lists were a quiet sentence; Home / Recurring / Accounts already had the card + button.
- **Impact:** Do not add another manage empty layout. Do not put a full empty card inside every subcategory group.

### 2026-08-17 — Settings masters have type-to-find

- **Changed:** Search icon on `ManageListToolbar` opens the same **Search…** box as pickers (`SearchQueryField` + `matchesSearchQuery`). Wired on Accounts, types, categories, subcategories, tags, payees, modes, cashback. Drag is off while a query is typed. Empty query filter = **No matches**.
- **Reason:** Consistency audit #7 — Add transaction pickers search; Settings manage lists did not.
- **Impact:** Do not add a second manage-list search. Do not persist the query in the URL. Turn Sortable **off while the search box is open** (`searchOpen`), not on the first typed character — remounting ~40 subcategory drag lists on each keystroke is what made find-a-name feel stuck. While a query is typed, subcategories paint one flat static list.

### 2026-08-17 — Friendly notices are amber, not red

- **Changed:** `noticeDialogTone` — `showNotice` / form “Check your details” use `warning`. `showError` / “Could not complete” stay `danger`.
- **Reason:** Consistency audit #34 — “Nothing to catch up”, “name required”, “backup ready” used the red danger card.
- **Impact:** Do not hardcode `tone="danger"` on a friendly / validation OK notice. Use `noticeDialogTone`.

### 2026-08-17 — One first-load spinner

- **Changed:** `LoadingSpinner` / `LoadingCenter` — large, `colors.primary`. First-load screens (tabs, txn/account/recurring forms, SMS Helper, ledger, Settings lists) use it. Button / footer / photo / load-more stay small.
- **Reason:** Consistency audit #32 — some first loads were default-small, some large.
- **Impact:** Do not drop a raw `ActivityIndicator` on a first-load screen. Do not add skeleton placeholders unless asked.

### 2026-08-17 — Form Cancel asks like Back

- **Changed:** Transaction / Account / Recurring / notes footer **Cancel** uses `formFooterCancelLeave` → `requestLeave` (same dialog as Back). Keep editing / Discard use the same `dialogActionPaint` as every other popup.
- **Reason:** Consistency audit #14 + owner: yellow Keep editing / green Discard felt backwards.
- **Impact:** Do not call `allowLeaveOnce` on footer Cancel. Do not paint Discard as success green. Do not copy a fourth handleCancel — import `formFooterCancelLeave`.

### 2026-08-17 — SMS inbox empty has a next-tap button

- **Changed:** Inbox empty chrome is `smsInboxEmptyPaint` + shared `EmptyState`. No candidates → **Scan inbox** (header Soft/Hard chooser). Denied → **Open settings**. Inbox no longer uses `SmsPermissionCallout` (settings screen still does).
- **Reason:** Consistency audit #30.
- **Impact:** Do not put a second permission strip on the inbox. Excel export / All attachments stay button-less (not add-from-here screens). Search “no matches” stays button-less.

### 2026-08-17 — Card due-date example uses Settings date format

- **Changed:** `paymentDueFromGraceLabel` takes `DateDisplayFormat` and formats via `formatIsoForDisplay` (no weekday). Account form already had the pref; it now passes it through.
- **Reason:** Consistency audit #25 — helper said `15 Mar 2026` even when Settings was `MM-DD-YYYY`.
- **Impact:** Do not add a second `d MMM yyyy` formatter for this helper.

### 2026-08-17 — Relative-day hints use lowercase “days”

- **Changed:** Future purple hints are `in 3 days` (not `in 3 Days`). `relativeDayUnitWord` is the one lowercase unit for past and future; `formatRelativeDayFromTodayLabel` + `RelativeDayHint` both use it.
- **Reason:** Consistency audit #26.
- **Impact:** Do not capitalize Day/Days in this hint. Cards “in next N days” / “Due in N days” already lowercase — leave those helpers as they are.

### 2026-08-17 — Catch-up / import day counts say Exp Inv Inc Trf

- **Changed:** `typeCounts` day headers (catch-up + Excel import preview) use `ledgerDayTypeCountSegments` — **Exp / Inv / Inc / Trf**, zeros omitted. A one-expense day is `Exp 1`, not `E 1 Inv 0 I 0 T 0 · 1`. Mixed days still add `·` total.
- **Reason:** Owner: the old letter codes read as gibberish.
- **Impact:** Do not paint `E / I / T` on those pills. Ledger / Transactions day headers stay signed Net.

### 2026-08-17 — Everyday date ranges say “to”

- **Changed:** `formatIsoRangeForDisplay` joins with **`to`** (Search chips, ledger Recent). Same word as Home / Cards. Amount chips and Analysis ranges unchanged.
- **Reason:** Consistency audit #24 — owner chose **to**, not an en-dash.
- **Impact:** Do not reintroduce ` – ` on everyday date ranges. Analysis period ranges now also say **to** (see 2026-08-18 un-park).

### 2026-08-17 — Home search, Transactions filters, txn delete path, export-this-list, amount-sort, SMS-on-Transactions, Cards search/Add are owner choices

- **Changed:** Audit **#2**, **#3**, **#4**, **#5**, **#9**, **#10**, **#28**, and **#29** moved to deliberate / not-required. No code change.
- **Reason:** Owner: Home search is “find anything”; Transactions list is recent-all (Search is the filter place; no SMS icon — capture from Home or a ledger); posted txn is view first → Edit → Delete; Cards do not need search or an empty-state Add (picture of bills); one Settings Excel of everything is enough; money lists stay newest-first.
- **Impact:** Do not pass Home period into search, do not add filter chips or an SMS icon on the Transactions tab, do not put Delete on the view-only txn detail (or swipe-to-delete), do not add bill-only search or Add on Cards, do not add “export this search,” and do not add amount-sort on money lists, unless the owner changes their mind.

### 2026-08-17 — Everyday hues, SMS Helper buttons, manage name box

- **Changed:** One-off gold / Material yellow / pastel chip text / extra-red mapped to `btnWarning*` / `btnDanger*` / money tokens (card partial-pay date, SMS caution, keyword chips, restore banner). SMS Helper Grant / Open / Relearn / Clear use 48px `Button`. Soft/Hard refresh stay `SmsHelperAction`. Manage editor name field uses form `TextField` chrome (16px / `fieldBorder`); `listRowPreview` is Account form name only.
- **Reason:** Consistency audit #21 + #22 + #23.
- **Impact:** Do not reintroduce `#f0c14a`, `rgba(251, 191, 36, …)`, `#ffb0ba` / `#9af0c0`, or `rgba(220,60,60,…)`. Do not pass `listRowPreview` on `MasterEditorModal`.

### 2026-08-17 — One official action blue on everyday chrome

- **Changed:** `colors.primary` is the sole `#1c6cff` action blue. (`colors.primaryBright` was a same-hex alias and was merged into `primary` on 2026-08-26.) Everyday glow/ring rgba (Home/Cards chips, card shells, calculator, ledger today, notes pad, Excel drop) uses `28, 108, 255` (or `primaryGlow`). Analysis All-accounts / All-type chips now use the same official RGB (see 2026-08-18 un-park).
- **Reason:** Consistency audit #20 — two blues (CTA vs lighter rings).
- **Impact:** Do not paint `#3d82ff` or `rgba(61, 139, 255, …)` on everyday screens. Tray `#00B4FF` stays OS-only.

### 2026-08-17 — All attachments parent tap + short product mark

- **Changed:** Settings → All attachments: filename still opens fullscreen; blue **T-12** / **Account notes · …** opens that transaction or the notes doorway (`attachmentParentHref`). `listAccountNoteAttachmentLabels` now returns `{ accountId, accountName }`. `APP_SHORT_NAME` (`WM$G`) lives in `domain/branding` (re-exported by `ui/branding`). SMS permission ask + Excel `workbook.creator` / template title use it — not `Expense Manager`.
- **Reason:** Consistency audit #8 + #19 (owner: SMS and Excel should say WM$G).
- **Impact:** Do not import `ui/branding` from `importExport`. Camera/photos OS strings still say Expense Manager until a later ticket. Filename search on All attachments is not shipped.

### 2026-08-16 — Stock balances are signed +/− everywhere

- **Changed:** Opening / current / closing / Home Balance·Outstanding·Net / Home account-card balance / type-group sums use `stockBalanceAmountDisplay` (or `MoneyText` `signed`). Same `+/−` as ledger header `AccountBalanceStack`.
- **Reason:** Owner asked for `+` / `-` on those stock surfaces so they match the ledger header (not unsigned `₹12,345.00`).
- **Impact:** Running-balance captions stay parenthetical unsigned. Form heroes and Analysis `MoneyText` stay unsigned unless `signed` is passed. Do not reintroduce `formatMoneyMinor` on those stock lines.

### 2026-08-16 — Home Accounts title + type chips share one row

- **Changed:** When group-by-type is on, Home shows **Accounts:** and `AccountTypeFilterChips` on one row. Chips use `FilterChipStrip` `fill` (horizontal scroll in leftover width). Title stays `Accounts` (centered) when grouping is off or the list is empty.
- **Reason:** Owner asked the type pills to sit beside the Accounts header instead of on a second line.
- **Impact:** Do not move Settings → Accounts chips into the manage toolbar unless asked. Do not put `fill` on Cards hub chips.

### 2026-08-16 — Day-header Net is signed cash-flow

- **Changed:** Date-row Net pills (account month / Recent / Global Transactions) use `ledgerDayHeaderNetDisplay` → same `+/−` as month-hub Net (`Net +₹250.00 (1)`). Still `MoneyPolarityPill`.
- **Reason:** Owner asked date Net to follow the same sign as transaction cards / header Bal / month-hub Net. Positive days had no `+`.
- **Impact:** Do not format that pill with unsigned `formatMoneyMinor`. Analysis calendar month chips stay unsigned until a later ticket.

### 2026-08-16 — Archived accounts grey the global txn pill

- **Changed:** `loadAccountMetaMap` includes `isArchived`. `globalListAccountPresentation` is the only From/To + archived-flag mapper (Analysis, catch-up, Excel preview, global enrich). `TransactionLedgerCard` paints a slate-grey pill (transfer `moneyFlow` tokens) when the shown account is archived. AnalysisLine `accountArchived` / `counterAccountArchived` are required.
- **Reason:** Owner asked archived pots on every transaction list to read as a grey account pill. CMC review removed a hand-mapped Analysis path and a catch-up `accountMeta` wrapper.
- **Impact:** Do not invent a second account-pill style or a fifth account-label helper. SMS inbox candidates are not posted txns — leave their pill blue unless a later ticket says otherwise.

### 2026-08-16 — Archive toggle matches View all categories

- **Changed:** `CollapsedArchiveSection` is a full-width dashed field (**Show archive · N** / **Hide archive · N**), same tokens as Analysis hub **View all categories**. Cards now uses this component instead of its own header.
- **Reason:** Owner asked the Home/Settings archive line to match that Analysis field.
- **Impact:** Do not restyle a second archive header on Cards / Home / Settings.

### 2026-08-15 — Account archive / unarchive

- **Changed:** Edit account has an **Archived** switch (confirm both ways on Save). `updateAccount({ isArchived: true })` writes the existing flag and **pauses** recurring templates on that account (unarchive does not resume). `listAccounts` stays live-only; `listAccountsIncludingArchived` feeds Home / Settings Archive / search. Home live widgets exclude archived money; collapsed Archive cards still open the months hub. Ledger `+` / SMS / txn Edit+Copy hide when either account is archived. Create/update txn + Excel import refuse archived accounts. Search default includes those rows; **Hide archived accounts** filter. Shared chrome: `CollapsedArchiveSection`, `archiveCopy.ts`, `partitionAccountsByArchived`.
- **Reason:** Closed pot without deleting history. Cards Archive was already reading `is_archived`.
- **Impact:** Do not invent a second archive flag or a new account list for pickers. Do not show archived accounts in new-money or account-wise master pickers. Do not tell archived txn detail to “Tap Edit.”

### 2026-08-15 — Calendar Type KPIs are a matrix

- **Changed:** Portrait Type view uses `AnalysisCalendarTypeKpiMatrix` (Inflow / Outflow / Net × Income / Expense / Investment). `calendarTypeKpiMatrixFromItems` builds it from the existing summary items. The whole type column is one press target → that type’s full month sheet. Landscape rail stays chips (`narrow`). Cash-flow view stays chips.
- **Reason:** Three stacked KPI cards repeated Inflow/Outflow/Net and shrank amounts.
- **Impact:** **Owner locked this fold — do not revert to three KPI cards.** Do not fork a second calendar matrix or merge this with `AnalysisMatrix` (categories report). Do not put the 4-column table in the 25% landscape rail.

### 2026-08-15 — Last-txn / range helpers are the UI path

- **Changed:** Home, ledger, Settings accounts, Cards statement last-txn, search chips, and ledger Recent now call `formatLastTxnIsoForDisplay` / `formatIsoRangeForDisplay` (not raw `formatIsoForDisplay` flags).
- **Reason:** CMC review — the helpers existed and the ledger claimed they were used; UI had inlined the flags after a Metro Fast Refresh miss.
- **Impact:** Do not inline `{ withWeekday: true/false }` for last-txn or range labels. If Metro says a new `domain/dates` export is undefined, full reload — do not fork the helper.

### 2026-08-15 — One header action ring

- **Changed:** `HeaderIconButton` now owns optional `badge` / `badgeTone` / `variant="alert"` / `iconElement`. SMS, catch-up, notes, card-reminder, SMS Helper, search filters, and ledger Recent use it. Press is always 0.88. Excel Download stays the labeled chip.
- **Reason:** Consistency audit P2 — copied 40px rings with 0.75 vs 0.88 press.
- **Impact:** Do not copy another circular header ring. Format counts with `headerIconBadgeText`. Keep MCI only on notes (`iconElement`).

### 2026-08-15 — Shared load-error card

- **Changed:** `LoadErrorState` wraps `EmptyState` with a fixed “Try again” CTA. Home, Transactions, Recurring list, Cards hub/detail, ledger (hub + month/recent/statement), search, Analysis, notes doorway, All attachments, catch-up, recurring detail/edit, and the profile Settings load gate use it. Ledger hook now exports `reload`.
- **Reason:** Consistency audit P2 — same load failure was muted text, a Retry button, or a message with no retry.
- **Impact:** Do not add another error layout when a screen can reload. True empty lists stay on `EmptyState` (optional create CTA). Form/field validation stays inline.

### 2026-08-15 — All attachments load error + empty chrome

- **Changed:** `/settings/attachments-all` catch load failures (`attachmentsAllPaint` never paints error as empty). `showError` notice + `LoadErrorState` Try again. Genuine empty uses shared `EmptyState` (no search).
- **Reason:** Consistency audit P2 — a failed load looked like “No attachments yet.”
- **Impact:** Do not swallow the load catch. Do not replace `EmptyState` with muted “No attachments yet.” text.

### 2026-08-15 — Analysis portfolio-zero copy uses currency symbol

- **Changed:** `analysisZeroAmountCopy` in `ui/analysis/analysisFlowLabels.ts`. Trends, Transfers, and the trend-chart subtitle interpolate the profile symbol (`$0`, not a hardcoded `₹0`).
- **Reason:** Consistency audit P2 — Analysis still talked in rupees after the user changed currency.
- **Impact:** Do not hardcode `₹0` in Analysis explanatory copy. Do not use this helper for formatted money amounts (those stay on `formatMoneyMinor` / `MoneyText`).

### 2026-08-15 — Time wheel worklets must receive row height

- **Changed:** `snapWheelOffset` / other `timeWheel.ts` worklets no longer default `rowHeight` to imported `TIME_WHEEL_ROW`. `TimeWheelColumn` always passes the pixel height.
- **Reason:** After a fling, `snapWheelOffset(scrollY.value)` evaluated the default on the UI runtime → `Property 'TIME_WHEEL_ROW' doesn't exist`.
- **Impact:** Do not use imported style constants as worklet default arguments.

### 2026-08-15 — Search pool paging, notes errors, catch-up skip confirm, icon chrome

- **Changed:** Global/link search pages past the first 400 (`listTransactionsForSearch` returns `{ rows, hasMore }`; banner + `LedgerLoadNextButton`; EmptyState retry). Account-scoped search still loads full history. Notes index load failure shows EmptyState + Try again / Back. Notes read mounts `ViewOnlyHintStrip`. Catch-up **row** Cancel confirms (“Skip this date — it will not return.”). Ledger Recent + source markers are Ionicons; MCI stays only for sticky-note + calculator math.
- **Reason:** Consistency audit P2 — silent 400 looked like “No matches”; notes doorway went blank; catch-up skip is permanent unlike SMS; mixed icon libraries on the same chrome class.
- **Impact:** Do not clamp search windows back to 400. Do not skip the row-cancel confirm. Do not reintroduce Feather/MaterialIcons for History or Excel source.

### 2026-08-15 — Amount/date display parity (SMS tray, last-txn, ranges, recurring list)

- **Current:** SMS tray content is rendered by `SmsLiveReceiver` from its saved native settings. Inbox cards use profile `amountDisplayFormat`. Last-txn uses `formatLastTxnIsoForDisplay` (weekday) on Home (`AccountCard`), ledger, Settings accounts, Cards statement. Date ranges use `formatIsoRangeForDisplay` (no weekday) on search chips + ledger Recent. Recurring list amounts use `recurringListAmountDisplay`.
- **Reason:** Consistency audit P2 — tray ignored amount format; last-txn weekday only on Home; range chips had weekday; recurring list was unsigned.
- **Impact:** Do not pass `{ withWeekday: false }` for last-txn. Do not add weekday on range labels. SMS inbox amounts follow the profile format; the sole native tray preserves the full amount token from the SMS.

### 2026-08-15 — Catch-up batch confirm + recurring unsaved leave

- **Changed:** Catch-up **Accept all** / **Cancel all** open `CatchUpBatchConfirmDialog` (WarningDialog, Keep / action, pending + template counts, impact footnote) before writes. `RecurringTemplateForm` create/edit uses `useUnsavedLeaveGuard` + `UnsavedChangesDialog`. **Superseded 2026-08-17:** footer Cancel now asks like Back (`formFooterCancelLeave`). Parent new/edit routes persist only — form owns leave. Delete uses `leaveGuardRef.allowLeaveOnce`.
- **Reason:** Consistency audit P1 — SMS Cancel all already confirmed; every other full-screen editor already guarded dirty leave.
- **Impact:** Do not call catch-up batch writes from the row buttons. Do not navigate inside recurring `onSubmit`. Read-only template detail stays unguarded.

### 2026-08-15 — Month hub period amounts are signed cash-flow

- **Changed:** Account month hub Exp / Inv / Inc / Trf / Net use `ledgerPeriodFlowLineDisplay` → `signedCashFlowAmountDisplay` (`+` inflow / `−` outflow). Transfer stays account-signed (not Home portfolio unsigned volume).
- **Reason:** Hub cells used unsigned `formatMoneyMinor` so income/net inflows had no `+`.
- **Impact:** Day-header Net pills still unsigned `formatMoneyMinor`. Do not fork a second signed formatter.

### 2026-08-15 — Copy-save opens the created detail

- **Changed:** After Copy → Save, `TransactionForm` leaves via `replaceHref` from `hrefAfterNewTransactionSave` (`/transactions/{createdId}`). Blank / SMS / catch-up still `back()`. Cancel on copy still `back()` to the source.
- **Reason:** Copy is pushed from the source view-only page; `onCancel`/`goBack` after Save showed that source, not the new row.
- **Impact:** Do not navigate inside `handleSubmit` (form still owns leave via `leaveAfterMutation`). Do not send copy back to `copyFrom`.

### 2026-08-15 — Catch-up cursor must not rewind onto a posted date

- **Changed:** `nextDueAfterResolve` ignores remaining dates that are already posted or skipped, and when nothing is left open it advances from the latest posted/skipped date. Listing excludes `postedDates` via `collectPostedDates`. Accept is idempotent for the same template + scheduled date. Catch-up screen uses `createExclusiveActionLock`. Catch-up I/O lives in `storage/local/recurringCatchUp.ts` (template CRUD stays in `recurringTemplates.ts`).
- **Reason:** Accepting two catch-ups for one template (later date first, or overlapping taps) rewound `next_due` onto a date that already had a transaction, then a third Accept created a duplicate ledger row.
- **Impact:** Do not compute next due only from the row just tapped. Do not treat React `busyKey` as a real mutex.

### 2026-08-16 — Recurring weekday pills are one shared row

- **Changed:** Extracted `WeekdayMaskPills` from `RecurringTemplateForm`. Seven Mon–Sun chips share one nowrap equal-flex row.
- **Reason:** Wrap + wide padding parked Sun on the next line; the layout lived only as a StyleSheet comment in the god file.
- **Impact:** Do not re-inline weekday chips in the form. Do not merge this row with `FilterChipStrip`, transaction type chips, or Analysis pills.

### 2026-08-15 — Catch-up empty uses shared EmptyState

- **Changed:** Recurring catch-up “nothing pending” now renders `EmptyState` (same card + full-width CTA as Home / Recurring list). `EmptyState` root is `width: '100%'` + `alignSelf: 'stretch'` so the CTA fills the card, not a shrink-wrapped pill.
- **Reason:** The Go-back alignment fix had forked empty chrome; Consolidation Gate.
- **Impact:** Do not add another catch-up empty layout — import `EmptyState`.

### 2026-08-15 — Shared view-only detail banner

- **Changed:** Extracted `ViewOnlyHintStrip` from transaction detail and mounted it on recurring template detail (`RecurringTemplateForm` `readOnly`).
- **Reason:** Recurring non-edit was missing the same “View only page · Tap Edit…” strip as transaction detail.
- **Impact:** Do not copy the strip styles/copy into another detail screen — import this component.

### 2026-08-15 — TimeField wheels fling and wrap

- **Changed:** Replaced the nested `ScrollView` snap wheels with `TimeWheelColumn` (Reanimated + RNGH pan). Hours/minutes loop (59→00); AM/PM stays a 2-row finite wheel. Math in `ui/components/timeWheel.ts`.
- **Reason:** `disableIntervalMomentum` + overlay `ScrollView` made swipes feel steppy and stop at 00/23/59.
- **Impact:** All `TimeField` surfaces (txn add/edit, recurring, card reminder) share this. Do not put a second wheel inside the overlay `ScrollView`.

### 2026-08-09 — Initial Ledger Generation

- **Changed:** Created root `AI_LEDGER.md` from a scan of the mature codebase.
- **Reason:** Establish architectural baseline for clean-maintainable-code workflow.
- **Impact:** Read before edits; update when architecture / shared primitives change.

### 2026-08-09 — Deep hook & variable inventory

- **Changed:** Expanded §3–§5 with context APIs, full `use*` catalog, theme/motion/product constants, storage barrel families, and application/capture/importExport seams. Corrected `APP_NAME` to branding source of truth.
- **Reason:** Future AI sessions were missing reusable hooks and shared variables.
- **Impact:** Before adding a hook or constant, check §5 first.

### 2026-08-09 — CMC audit hardening

- **Changed:** Added skill-stack override, hard AI hazard table, known maintainability debt table, pointer to fix plan `docs/superpowers/plans/2026-08-09-clean-maintainable-fixes.md`.
- **Reason:** Clean-maintainable-code audit — prevent Vite/Zustand mis-application and record P0–P2 debt without rewriting the app.
- **Impact:** Agents must treat paint/money/SMS hazards as hard stops; structural P1 work is opportunistic per the plan.

### 2026-08-09 — Phase 0 NOW items closed

- **Changed:** Verified `npm run typecheck` + full `npm test` (172 suites / 1276 tests). Mirrored AI hazard table into `AGENTS.md` §3.1; AGENTS verify checklist includes Ledger updates. Marked P0 process debt closed in §6.
- **Reason:** Complete CMC plan Phase 0 (docs + safety belt) before any P1 structural work.
- **Impact:** Structural Phases 1–4 may proceed only opportunistically; baseline is green.

### 2026-08-09 — Link search chip borders + measure warn

- **Changed:** Shared `TransactionSearchActiveChipStrip` (fixed-height Android-safe pill); `KeyboardAwareScroll` descendant-only measure; dismiss keyboard before link push; `parseSearchRouteAccountIds` so transfer link pre-selects both account chips.
- **Reason:** Account emoji inflated `radii.pill` chips; form KASV measured search TextInput under stack (`Error measuring text field`); URL wrote `accountIds` but search only read singular `accountId`.
- **Impact:** Browse + link search share one chip strip; do not fork link chrome.

### 2026-08-09 — Live SMS native sources survive prebuild

- **Changed:** `withAndroidSmsPermissions` writes `SmsLiveReceiver.kt` and removes stale `SmsLiveTaskService.kt` via `plugins/smsLiveNativeSources.js`; `verify-android-sms` fails if missing; shared `ui/notifications/androidTray.ts` for SMS + card reminder accent/handler. Live toggle arms notification permission/channel first; Android is the sole tray poster and uses a stable body-hash id.
- **Reason:** Manifest declared `.sms.SmsLive*` but sources were never generated — logo-fix `expo prebuild` left a broken live-notification path. Card reminders share the same tray chrome. Permission-deny + early dedupe would permanently silence an SMS for the process.
- **Impact:** After any Android prebuild, run `npm run verify:android-sms` before claiming live SMS works. Do not fork a second tray color/handler. Enabling Live without granting notifications leaves the toggle off.

### 2026-08-15 — Two independent card tray jobs (pending vs statement generated)

- **Changed:** Payment-pending is daily at the saved clock when **any closed red cycle** still owes (P1 amount = last unpaid bill). Statement-generated is a separate per-card oneshot, morning after close, **even if ₹0**, booked **6 months** ahead, at clock **+ 5 seconds**. Statement list refreshes on first open of a new civil day + account add/edit/delete. Pending still refreshes on ledger writes / leave / open. `invalidatePaintsForAccounts` now passes `ledger` vs `accounts` so the two jobs do not share a refresh.
- **Reason:** Owner wanted a fixed calendar “statement generated” ping that daily pending cannot block, and pending that follows every closed unpaid cycle without double-counting CF.
- **Impact:** Do not fold these back into one `plan` either/or. Do not rewrite the 6-month statement list on every transaction. Tap either notification → Cards.

### 2026-08-15 — Card reminder resyncs after ledger writes + leaving the app

- **Changed:** `subscribeAccountBooksInvalidation` on the existing paint-invalidation write seam (txn / account / wipe / restore / Excel — not attachments). `CardPaymentReminderProvider` coalesces those writes (~400ms) and **flushNow** on AppState inactive/background so the next 10 AM text matches the ledger without waiting for the next open. Bell save still syncs immediately.
- **Reason:** Paying a card updated Cards on screen but left the already-armed tray body stale until the next foreground.
- **Impact:** Do not wire reminder sync into each form. Do not listen to attachment paints. Do not add a 24h timer — the daily/oneshot alarm is the once-per-day fire; this only rewrites that alarm.

### 2026-08-15 — Card payment reminder: morning after close, then daily until paid

- **Changed:** Last-closed collect stays last-closed only (not close day). If last is paid but the next close already has due ≥ ₹1, sync books a **one-shot** 10 AM on the **morning after** close (`collectUpcomingStatementCloseReminders` + `planCardPaymentReminderTriggers`). Daily once last closed still owes.
- **Reason:** Cycle day 13 stays open all of the 13th; owner wants “statement generated” on the **14th**, then daily until that statement is paid. Previous last-closed-only daily cancelled the alarm on the 13th so the 14th never fired unless the app opened that morning.
- **Impact:** Do not notify on close day. Metro reload + one app open (or reminder Save) writes the new alarms. Past 13/14 Aug mornings will not replay.

### 2026-08-14 — SMS notification tap opens Add after UI launch

- **Changed:** SMS tray tap now matches card reminders: `addSmsNotificationResponseListener` **and** `consumeColdStartSmsNotificationTap` (`getLastNotificationResponseAsync`). Fingerprint from payload or `sms-candidate:{id}`. Last response cleared after handle so the next launch does not replay. `inboxReady` on `useSms`; Add form waits via `resolveSmsAddPaint` before “SMS candidate not found.”
- **Reason:** Background `SmsLiveTask` can post a tray item without mounting screens. The live listener never saw the tap that opened the process, so Android only brought the app to Home.
- **Impact:** Do not add a second tap router. Same consume + listener pair as `ui/cards/notifications.ts`. Metro reload is enough for this JS fix (no native rebuild).

### 2026-08-10 — Notification tray still shows Expo logo (root cause)

- **Root cause (not another missing config key):** Tray icons live in the **installed APK** (`drawable/notification_icon`, `drawable/notification_large_icon` + manifest meta-data). Editing `app.json` / plugins / JS and Metro-reloading **never** changes the shade avatar. The phone keeps the old Expo default until a **native rebuild + uninstall/reinstall**. A prior change also dropped the **large** icon meta-data, so OEMs fell back to the installed launcher mark (often still Expo on stale installs). Release APKs that only had the small icon still failed visually.
- **Changed:** Restored large tray icon (`assets/images/icon.png` → `notification_large_icon` + `expo.modules.notifications.large_notification_icon`); kept small white silhouette + `#00B4FF`; plugin `1.4.0`; `verify-android-sms` requires small+large drawables and prints reinstall note; contract test `plugins/__tests__/androidTrayIcons.contract.test.ts`.
- **Impact:** After icon work: `node scripts/generate-notification-icon.js` (if android/ present) → **release/debug rebuild** → **uninstall old app** → install new APK. Never claim fixed from source-only checks or an old `app-release.apk` at the same path.

---

## AI MAINTENANCE RULE

> **If information can be easily discovered by inspecting the code, do not add it to this Ledger.**
>
> The Ledger exists only to preserve **important architectural knowledge, decisions, reusable patterns, and constraints that a future AI session could otherwise miss.**
>
> **Keep it concise.**
> For full screen inventories and edge cases, prefer `docs/IMPLEMENTATION.md`. For agent placement rules, prefer `AGENTS.md`.
