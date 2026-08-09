# AI LEDGER & ARCHITECTURE SOURCE OF TRUTH

> **AI DIRECTIVE:** You MUST read this file before modifying the codebase.
>
> This file stores important architectural knowledge that may not be obvious from the code. It is NOT a complete project documentation file.
>
> **Do NOT duplicate functionality documented here.**
>
> **Conflict Rule:** If this Ledger conflicts with the actual codebase, inspect the codebase and update this Ledger to reflect the actual implementation. Deeper as-built detail lives in `docs/IMPLEMENTATION.md`, `AGENTS.md`, and `docs/UI.md`.
>
> **Skill override:** The generic `clean-maintainable-code` skill §5 (Vite / Zustand / React Router) does **not** apply here. This app’s stack is Expo / RN / TypeScript / Context / SQLite — see §1–2 below. Prefer this Ledger + `AGENTS.md` over that skill stub.
>
> **Keep this file short.** Only document information that future AI sessions genuinely need to know.

---

## 1. PROJECT CONTEXT

- **App Name (UI):** `Where'd my money go (WM$G)` — `ui/branding.ts` → `APP_NAME` (not the npm package name `expense-manager`)
- **Description:** Offline-first personal finance app (accounts, ledger, analysis, credit-card status, SMS Helper, recurring, Excel/backup). Built almost entirely by AI for a non-coder owner.
- **Tech Stack:** Expo SDK ~57 · React Native 0.86 · React 19 · TypeScript · Expo Router · NativeWind (Tailwind) · expo-sqlite · Zod · date-fns · Manrope
- **UI/UX:** Dark finance chrome (deep navy canvas, blue primary CTAs, soft wells). Tokens in `ui/theme/tokens.ts`; style guide in `docs/UI.md`. No parallel design system.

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
| Android SMS packages (`get-sms-android`, `sms-listener`) | OS inbox / live SMS | Only in `capture/android` |
| Config plugin `plugins/withAndroidSmsPermissions.js` | SMS perms, tray icon, **writes** `SmsLiveReceiver` + `SmsLiveTaskService` Kotlin on prebuild | `/android` is gitignored — never hand-edit only; templates in `plugins/smsLiveNativeSources.js`; `npm run verify:android-sms` |
| `ui/notifications/androidTray.ts` | Shared tray accent + `setNotificationHandler` for SMS + card reminders | Both `ui/sms/notifications` and `ui/cards/notifications` must call `ensureAndroidTrayNotificationPresentation` |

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
application/**    Multi-step orchestration (SMS pipeline, card reminders)
capture/**        Android SMS OS I/O only
importExport/**   Excel, full backup, attachment zip
features/**       Optional / discardable experiments only
```

### Global state (React Context — not Zustand)

Root wrap (`app/_layout.tsx`): GestureHandler → SafeArea → OverlayHost → DataMode → PinLock → Sms → CardPaymentReminder → Stack.

| Hook / provider | File | API surface |
|---|---|---|
| `useDataMode` | `storage/mode/DataModeContext.tsx` | `{ mode, userId, isLoading, saveMode }` |
| `OverlayHostProvider` | `ui/overlay/OverlayHost.tsx` | Portal map via `setPortal(id, node)`; use `OverlayPortal` |
| `usePinLock` / `usePinLockOptional` | `ui/pin/PinLockProvider.tsx` | `{ pinEnabled, refreshPinStatus, markSessionUnlocked }` |
| `useSms` / `useSmsOptional` | `ui/sms/SmsProvider.tsx` | Candidates, sync, permissions, `navigateToAdd`, `pendingCount`, format prefs (see provider) |
| `CardPaymentReminderProvider` | `ui/cards/CardPaymentReminderProvider.tsx` | Android daily tray schedule chrome |

### Important state rules

- **Authoritative money data** lives in SQLite; screens read via `storage/local`. Never recompute balances in a screen.
- **Paint caches** (home / ledger / cards / global recent) + `paintEpoch` — storage calls `invalidatePaints*`. Do not invent a second cache.
- **Ephemeral UI** stays in local component state — not URL, not a new global store.

### URL state (Expo Router params)

- Entity ids: `accountId`, transaction `id`, report `reportId`, statement `closeIso`
- Prefill: `?accountId=`, `?smsFingerprint=` on `/transactions/new`
- Search/link: `/transactions/search` (`accountId`, `accountIds`, `mode=link`, `excludeId`, `yearMonth`)
- SMS inbox: `/sms-inbox?accountId=`

Do **not** put dialog visibility or draft field text in the URL.

### Persistence

- **Method:** SQLite (`SCHEMA_VERSION = 26` in `storage/local/schema.ts`); data mode in AsyncStorage.
- **Important Rule:** Prefer barrel `@/storage/local`. Hard DDL/CHECK often needs **dev DB wipe**. Online sync **not built**. `SHOW_DATA_MODE_ONBOARDING = false` → first launch auto-Offline.

### Routes & features (primary map)

**Tabs:** Home · Transactions · Analysis · Cards · Settings

| Area | Key routes |
|---|---|
| Accounts / ledger | `/accounts/new`, `/accounts/[id]/edit|ledger`, notes under `/accounts/[id]/notes/*` |
| Transactions | `/transactions/new`, `/search`, `/[id]`, `/[id]/edit` |
| Analysis | `/analysis/report/[reportId]`, `/all-categories`, `/account/[accountId]` |
| Cards | `/cards/[accountId]`, `…/statement/[closeIso]` |
| Settings | Display prefs, masters, master-scope, Excel, full backup, attachments, recurring, SMS Helper, App PIN |
| Overlays | `/recurring-catch-up`, `/sms-inbox` |
| Feature | `features/smsAutofill` (SMS Helper); discardable — see feature README |

---

## 4. SHARED COMPONENTS

> **AI RULE:** Before creating a new component, check this section and inspect the referenced file.

| Component | File | Use when |
|---|---|---|
| `Screen` | `ui/components/Screen.tsx` | Any screen shell (`scroll`, `edges`, `contentStyle`) |
| `Button` / `AppPressable` | `ui/components/Button.tsx` | Any CTA — no second button system (`BUTTON_HEIGHT = 48`) |
| `FormFooter` | `ui/components/formFooterStyles.tsx` | Form Cancel / Delete / Save shelf |
| `WarningDialog` | `ui/components/WarningDialog.tsx` | Confirm / notice — **not** `Alert.alert` |
| `CenteredOverlay` + OverlayHost | `ui/components/CenteredOverlay.tsx`, `ui/overlay/OverlayHost.tsx` | Modals/sheets; never nest `Modal` under keyboard scroll |
| `AppHeader` / `FloatingTabBar` | `ui/components/*` | Tab chrome |
| Field primitives | `AmountField`, `DateField`, `TextField`, `SelectField`, `EmojiIconField`, `MoneyText`, … | Forms / money display |
| `SelectSheetTitle` | `ui/components/selectSheetStyles.tsx` | Open picker title + optional Manage gear (right) |
| `manageSubcategoriesHref` | `ui/components/masterManagePaths.ts` | Subcategories list + optional `categoryId` scroll deep link from Subcategory sheet gear |
| `useReopenSheetAfterManageGear` | `ui/hooks/useReopenSheetAfterManageGear.ts` | Sheet-gear → Manage → Back reopens that picker; gate in `manageGearReopenGate.ts` |
| `TransactionForm` + builders | `TransactionForm.tsx`, `buildTransactionInput.ts`, `buildAccountInput.ts` | Txn/account save payloads |
| `TransactionFormCategoryPair` | `ui/components/TransactionFormCategoryPair.tsx` | Category · Subcategory UI + gears — **Transaction + Recurring** (do not fork a second pair) |
| `TransactionSearchActiveChipStrip` | `ui/components/TransactionSearchActiveChipStrip.tsx` | Removable filter pills on `/transactions/search` (browse + link — do not fork) |
| Manage lists | `ManageListToolbar`, `ManageSortableList`, `MasterEditorModal`, `SimpleMasterManageScreen` | Settings master manage |
| `GradientSurface` | `ui/components/GradientSurface.tsx` | Card / Settings / manage row gradients |
| `HomeBalancesSummary` / `HomePeriodFlowWidget` | `ui/components/HomeBalancesSummary.tsx`, `HomePeriodFlowWidget.tsx` | Home swipe widgets 1 & 2 — shared `HOME_WIDGET_CARD_HEIGHT` shell in `homeScreenStyles.ts` |
| `signedCashFlowAmountDisplay` | `ui/presentation/cashFlowAmountDisplay.ts` | Signed +/− amount text + polarity colour — **Home widget + account cards** (do not fork) |
| `KeyboardAwareScroll` | `ui/components/KeyboardAwareScroll.tsx` | Form soft-keyboard scroll — only measure descendant TextInputs (sibling search route must not trigger scroll) |

Feature UI folders (do not re-home): `ui/sms`, `ui/recurring`, `ui/analysis`, `ui/cards`, `ui/accounts`, `ui/attachments`, `ui/masters`.

---

## 5. SHARED UTILITIES, HOOKS & VARIABLES

> **AI RULE:** Before creating a utility, hook, helper, constant, or service, check this section and the codebase.

### 5.1 Shared variables / tokens (reuse — do not invent duplicates)

| Symbol | File | Notes |
|---|---|---|
| `APP_NAME` | `ui/branding.ts` | Chrome eyebrow / product display name |
| `colors`, `moneyFlow`, `settingsSectionAccents` | `ui/theme/tokens.ts` | Canvas, polarity, Settings group accents |
| `radii`, `space`, `fonts`, `fontSize`, `iconSize`, `textStyles`, `layout` | `ui/theme/tokens.ts` | Spacing / type / screen padding |
| `cardGradients`, `screenCanvasGradient` | `ui/theme/tokens.ts` | Via `GradientSurface` / `Screen` |
| `motionDuration`, `motionStagger`, `motionDistance`, `motionEasing`, `overlayExitDuration` | `ui/motion/tokens.ts` | Single motion clock |
| `stackMotion`, `tabMotion` | `ui/motion/navigation.ts` | Expo Router transition presets |
| `SCHEMA_VERSION` (=26), `DATABASE_NAME`, `PHASE_A_*` | `storage/local/schema.ts` | Schema truth |
| `SHOW_DATA_MODE_ONBOARDING` | `storage/mode/dataModeFlags.ts` | Currently `false` |
| `MASTER_TYPES`, `MASTER_SCOPE_SWITCH_TYPES`, `MasterType` | `domain/masters` (re-exported storage) | Six master kinds; five Settings switches |
| `STARTER_*`, `DEFAULT_SMS_KEYWORDS` | `storage/local/masterSeeds`, `smsKeywordDefaults` | Seeds |
| `FULL_RESCAN_DAYS` (90), `FULL_RESCAN_MAX_MESSAGES` (100) | `domain/sms/syncWindow.ts` | SMS rescan window |
| `ANALYSIS_REPORT_IDS`, `ANALYSIS_REPORTS`, `ANALYSIS_HUB_GALLERY` | `ui/analysis/analysisReports.ts` | Report gallery |
| `ANALYSIS_GRAINS`, `ANALYSIS_PERIOD_COUNT_*`, `ANALYSIS_PERIOD_OFFSET_MAX` | `domain/analysis/periods.ts` | Analysis period knobs |
| `RECENT_TXN_PAGE_SIZE` (50) | `ui/components/recentTxnPaging.ts` | Recent list paging |
| `TRANSACTION_SEARCH_POOL_LIMIT` | `storage/local` (transactions barrel) | Search pool |
| `BUTTON_HEIGHT` / `COMPACT_BUTTON_HEIGHT` | `ui/components/Button.tsx` | CTA heights |
| `BACKUP_FILE_EXT` / `FULL_BACKUP_FORMAT_VERSION` | `importExport/fullBackup` | `.embackup` |

Default display formats live in `domain/dates` / `domain/money` (`DEFAULT_DATE_DISPLAY_FORMAT`, `DEFAULT_AMOUNT_DISPLAY_FORMAT`, `DEFAULT_FY_START_MONTH`, …).

### 5.2 Hooks catalog (reuse these)

#### Context / chrome hooks

| Hook | File | Returns / purpose |
|---|---|---|
| `useDataMode` | `storage/mode/DataModeContext.tsx` | `mode`, `userId`, `isLoading`, `saveMode` |
| `usePinLock` | `ui/pin/PinLockProvider.tsx` | PIN session |
| `useSms` | `ui/sms/SmsProvider.tsx` | Full SMS Helper session API |
| `useNoticeDialog` | `ui/hooks/useNoticeDialog.tsx` | `{ showNotice, showError, dismissNotice, noticeDialog }` |
| `useOverlayMount` | `ui/motion/useOverlayMount.ts` | Keep overlay mounted through exit animation |
| `useEnterTransitionReady` | `ui/navigation/useEnterTransitionReady.ts` | `boolean` — gate after enter transition |
| `useStackPathTitle` | `ui/navigation/useStackPathTitle.tsx` | Set stack title from path |
| `useAccountPathSegment` / `useAccountScopedPathTitle` | `ui/navigation/useAccountPathTitle.ts` | Account-scoped titles |
| `useUnsavedLeaveGuard` | `ui/navigation/useUnsavedLeaveGuard.ts` | `{ dialogVisible, keepEditing, discardAndLeave, allowLeaveOnce, requestLeave }` |
| `useSoftRefreshLoading` | `ui/hooks/useSoftRefreshLoading.ts` | `{ loading, beginSoftLoad, markSoftPainted, clearSoftPainted }` — no flash on re-focus |

#### Data / screen hooks

| Hook | File | Returns / purpose |
|---|---|---|
| `useHomeOverview` | `ui/hooks/useHomeOverview.ts` | Home accounts, balances, period controls (`setPeriod`, `stepPeriod`, `periodFlowTotals`, `reload`, …) |
| `useAccountLedgerData` | `ui/accounts/useAccountLedgerData.ts` | Ledger lines, month summaries, header balance, format prefs |
| `useAccountNotesEntry` | `ui/accounts/useAccountNotesEntry.ts` | `{ hasNotes, openNotes }` |
| `useTransactionDetail` | `ui/hooks/useTransactionDetail.ts` | Txn + resolved master labels, running balances, `setIsReconciled` |
| `useTransactionFormMasters` | `ui/hooks/useTransactionFormMasters.ts` | Masters + scopes + format prefs for form |
| `useTransactionFormOptions` | `ui/components/useTransactionFormOptions.ts` | Select options, cashback accent, `moneyFlow` tint |
| `useGuidedTransactionEntry` | `ui/hooks/useGuidedTransactionEntry.ts` | Guided blank/SMS open-request ids + calc |
| `useReopenSheetAfterManageGear` | `ui/hooks/useReopenSheetAfterManageGear.ts` | Open-sheet Manage gear → Back reopens that picker |
| `useRemarkSuggestions` | `ui/hooks/useRemarkSuggestions.ts` | `string[]` past notes |
| `useTransactionLinkSearch` | `ui/hooks/useTransactionLinkSearch.ts` | Async link-search callback |
| `buildTransactionSearchHref` | `ui/navigation/transactionSearchRoute.ts` | Link/ledger doorway into `/transactions/search` (same screen — do not fork). Also `parseSearchRouteAccountIds` / `collectDraftTransactionAccountIds` |
| `publishTransactionLinkPick` | `ui/navigation/transactionLinkPick.ts` | Link pick bridge back to form |
| `useAnalysis` | `ui/analysis/useAnalysis.ts` | Analysis hub/report state + aggregations + setters |
| `useAnalysisHubTransactionSheet` | `ui/analysis/useAnalysisHubTransactionSheet.ts` | Drill sheet open/close |
| `useCardsHub` / `useCardsDetail` | `ui/cards/useCreditCardStatus.ts` | Cards hub list / one-card status |
| `useCardStatementData` | `ui/cards/useCardStatementData.ts` | Statement cycle detail data |
| `useCardPaymentReminderChrome` | `ui/cards/useCardPaymentReminderChrome.tsx` | `{ headerButton, dialog }` |
| `useRecurringTemplate` | `ui/recurring/useRecurringTemplate.ts` | `{ userId, template, loading, error, reload }` |
| `usePendingCatchUpCount` | `ui/recurring/usePendingCatchUpCount.ts` | `number` badge |
| `useSmsRescan` | `ui/sms/useSmsRescan.ts` | Soft/hard rescan chooser + confirm |
| `useSmsHelperPermissionsChrome` | `ui/sms/useSmsHelperPermissionsChrome.tsx` | `{ headerButton, dialog }` OS permissions |
| `useSmsHelperFeatureChrome` | `ui/sms/useSmsHelperFeatureChrome.tsx` | `{ headerButton, dialog }` feature toggles |
| `useMasterScopeGate` | `ui/masters/useMasterScopeGate.ts` | `{ loading, scope, needsAccountPicker, error }` |
| `useOptionalAccountIdParam` | `ui/masters/useOptionalAccountIdParam.ts` | `string \| undefined` from route |
| `useMasterEmojiPicker` | `ui/emoji/useMasterEmojiPicker.ts` | `string[]` recent/preset emojis |
| `useProfileSettingScreen` | `ui/hooks/useProfileSettingScreen.tsx` | Profile pref load/save (`saveOptimistic`, `runWrite`) + `ProfileSettingLoadGate` |
| `useManageSortableList` | `ui/hooks/useManageSortableList.ts` | `{ rows, load, onDragEnd, runAz, busy, … }` |
| `useReorderWriteChain` | `ui/hooks/useReorderWriteChain.ts` | `{ persistOrder, awaitPendingWrites }` |
| `useSmsAutofillSeed` | `features/smsAutofill/ui/useSmsAutofillSeed.ts` | `{ suggestion, ready }` — feature-only |

### 5.3 Domain modules (pure)

| Folder | Purpose |
|---|---|
| `domain/money` | Minor units, formats, running balance, calculator, reporting/home flow |
| `domain/dates` | ISO dates, home/analysis periods, statement windows, payment grace |
| `domain/masters` | Scope, Others guards, emoji normalize, investment category flag |
| `domain/listOrder` | Dense sort + alphabetical plan |
| `domain/transactions` | Type matrix helpers, search/link presentation |
| `domain/sms` | Parse, fingerprint, keyword gate, sync window constants |
| `domain/creditCardStatus` | `buildCreditCardStatus` FIFO/CF (no SQLite) |
| `domain/analysis` | Period grains + aggregation |
| `domain/recurring` | Patterns, catch-up candidates (cap 24) |
| `domain/attachments` | Limits, draft, zip restore helpers |
| `domain/accountNotes` | Notes pad rules |
| `domain/accounts` | Group-by-type helpers |
| `domain/tags` | Tag label (`#` UI vs bare DB) |
| `domain/pin` | PIN format / grace / lock helpers |
| `domain/freemium` | Create-allowance stubs |

### 5.4 Storage public API (`@/storage/local`)

Prefer the barrel. Families (not every overload):

| Area | Main exports |
|---|---|
| DB | `openAppDatabase`, `initializeLocalDatabase`, `runDbWrite`, `withDbTransaction`, `applySchema` |
| Accounts / types | `list/create/update/delete/reorder*`, `getAccountDeleteImpact`, `isCreditCardType` |
| Profile / PIN | `getUserProfile`, `updateCurrency|Date*|Amount*|Fy*|HomePeriod|…`, `setAppPin` / `verifyAppPin` / `clearAppPin` |
| Masters | categories, subs, modes, tags, payees, cashbackRates CRUD + A→Z; `getMasterScopeMap`, `convertMasterScope` |
| Transactions | `create/update/deleteTransaction`, ledger/home/search/global recent, reconcile, link search |
| Paint | `read/write/invalidate*PaintCache`, `invalidatePaintsForAccounts`, `getPaintEpoch` / `bumpPaintEpoch` |
| SMS helper | fingerprints, keywords, sync watermark, feature toggles |
| Cards | `loadCreditCardStatusList`, `loadCreditCardStatusForAccount`, statement context |
| Attachments / notes | CRUD + temp promote; account note body/attachments |
| Recurring | templates CRUD, `listCatchUpCandidates`, accept/cancel |
| Analysis lines | `listAnalysisLines` |
| Freemium stubs | `getTransactionCreateAllowance`, `getAttachmentMutatePlanTier` |

### 5.5 Application / capture / importExport entry points

| Module | Public seams |
|---|---|
| `application/sms` | `processLiveSms`, `runCatchUpSync`, `runFullRescan`, `saveSmsTransaction`, `buildSmsTransactionSeed`, parse context |
| `application/cards` | `syncCardPaymentReminderSchedule` |
| `capture` | `check/requestSmsReadPermission`, notifications, battery, `subscribeToIncomingSms`, `readDeviceSmsInbox`, `isSmsFeatureAvailable` |
| `importExport/excel` | `validateImport` → `commitImport`; masters validate/commit; `buildExportWorkbook` / template |
| `importExport/fullBackup` | serialize / parse / `commitRestore` (`.embackup`) |
| `importExport/attachments` | zip export/import |

### Path alias

- `@/` → repo root (`tsconfig` / Jest `moduleNameMapper`).

---

## 6. ARCHITECTURAL DECISIONS & PROJECT RULES

### Horizontal layers over feature folders

- **Decision:** Default = `domain` + `storage` + `ui` + thin `app`. `features/*` only for discardable experiments (`smsAutofill` + README).
- **Important:** Do not move core ledger into `features/`. Do not add Zustand.

### Docs authority

- **Code** wins for “what ships.” **PRD** wins for “what we still want.” User-visible behaviour → update `docs/IMPLEMENTATION.md` same change set. UI → `docs/UI.md` + tokens.
- This Ledger is a short AI map — not a second IMPLEMENTATION inventory.

### Money & schema invariants

- Money = integer **minor units** only. `SCHEMA_VERSION` is schema truth.
- Never invent float balances or hand-edit DDL from screens.

### Hard AI hazards (do not “simplify”)

| Hazard | Wrong move | Right move |
|--------|------------|------------|
| Stale Home / ledger / Cards | Second cache or skip invalidation | Existing paint caches + `invalidatePaints*` only |
| Wrong balances | Re-sum in a screen | `domain/money` + storage ledger / home APIs |
| Date bugs | `new Date(userString)` product parse | `domain/dates` |
| SMS parse | Regex in a card / route | `domain/sms` → `application/sms` → `capture` |
| Live SMS tray after prebuild | Manifest-only `SmsLive*` without Kotlin sources | Plugin must **write** `SmsLiveReceiver` + `SmsLiveTaskService`; `npm run verify:android-sms` |
| Manage UI | New Sortable from scratch | `useManageSortableList` / `SimpleMasterManageScreen` |
| Android crash | `Modal` under keyboard scroll | `OverlayHost` / `CenteredOverlay` |
| `Error measuring text field` | Form KASV measuring search TextInput under stack | Descendant-only scroll in `KeyboardAwareScroll`; `Keyboard.dismiss` before link push |
| God-file edit | Mid-file rewrite | Read full module or split with same exports + tests |

### Known maintainability debt (do not big-bang rewrite)

Tracked plan: `docs/superpowers/plans/2026-08-09-clean-maintainable-fixes.md`. Living audit: `docs/AI-MAINTAINABILITY-AUDIT.md`.

| Debt | Sev | Status |
|------|-----|--------|
| Paint / money / SMS agent hazards | P0 process | ✅ Phase 0 closed 2026-08-09 — Ledger + AGENTS hazards; typecheck + 1276 tests green |
| Manage-list forks (accounts / categories / subs / account-types) | P1 | Fix when next editing those screens |
| Thick routes (search, catch-up, excel-import, new txn) | P1 | Extract to `ui/*` hosts when next editing |
| God files (`masterScopeConversion`, `RecurringTemplateForm`, AnalysisMatrix, …) | P1 | Split only when touching; preserve exports |
| Stray hex outside `tokens.ts` | P2 | Fold in when touching those files |
| `DataModeContext` React under `storage/mode` | P2 | Acceptable; don’t relocate casually |
| Giant form unit-test gaps | P2 | Add tests when splitting forms |

**Do not:** rewrite the app, remove paint caches, invent Zustand, or copy `features/*` layout for core ledger.

### Project Rules

1. **Testing:** Non-trivial logic → tests (`npm test`) + `npm run typecheck`.
2. **Refactoring:** Smallest safe change; no drive-by restyles. Prefer opportunistic splits over rewrites.
3. **Dependencies:** Reuse installed libs first. Stack = this Ledger §2, not skill Vite stub.
4. **UI/UX:** Sibling screens + tokens only — no new hex.
5. **Errors:** Expo Router `ErrorBoundary`; notices via `WarningDialog` / `useNoticeDialog`.
6. **Organization:** Rules in `domain`/`storage`; screens thin.
7. **God files:** Extra care — see debt table + `AGENTS.md` §6.
8. **No duplication:** Search Ledger + codebase before new hooks/utils/components. Extend SimpleMaster / manage hooks instead of a fifth manage fork.
9. **Prototypes:** `prototype/**` ≠ production visual source of truth.
10. **Motion:** Three languages only — fade / push / sheet via `ui/motion`.

---

## 7. AI MODIFICATION LOG

> Record **ONLY significant changes** that future AI sessions need to know.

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

- **Changed:** `withAndroidSmsPermissions` writes `SmsLiveReceiver.kt` + `SmsLiveTaskService.kt` via `plugins/smsLiveNativeSources.js`; `verify-android-sms` fails if missing; shared `ui/notifications/androidTray.ts` for SMS + card reminder accent/handler. Live toggle arms notification permission/channel first; tray dedupe no longer consumes on permission deny.
- **Reason:** Manifest declared `.sms.SmsLive*` but sources were never generated — logo-fix `expo prebuild` left a broken live-notification path. Card reminders share the same tray chrome. Permission-deny + early dedupe would permanently silence an SMS for the process.
- **Impact:** After any Android prebuild, run `npm run verify:android-sms` before claiming live SMS works. Do not fork a second tray color/handler. Enabling Live without granting notifications leaves the toggle off.

---

## AI MAINTENANCE RULE

> **If information can be easily discovered by inspecting the code, do not add it to this Ledger.**
>
> The Ledger exists only to preserve **important architectural knowledge, decisions, reusable patterns, and constraints that a future AI session could otherwise miss.**
>
> **Keep it concise.**
> For full screen inventories and edge cases, prefer `docs/IMPLEMENTATION.md`. For agent placement rules, prefer `AGENTS.md`.
