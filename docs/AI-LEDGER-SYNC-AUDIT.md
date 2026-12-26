# AI Ledger ↔ codebase — full sync audit

**Purpose:** Exhaustive check that root `AI_LEDGER.md` matches what the repo actually ships.  
**Audience:** Future AI agents + the non-coder owner.  
**Authority:** If this file disagrees with running code, **code wins** — then update `AI_LEDGER.md` and this file.  
**Related:** Agent map = `AI_LEDGER.md`. Placement rules = `AGENTS.md`. As-built screens = `docs/IMPLEMENTATION.md`. UI chrome = `docs/UI.md`. Maintainability backlog = `docs/AI-MAINTAINABILITY-AUDIT.md`. Lookalike helpers = `docs/NEAR-DUPLICATE-LOGIC-AUDIT.md` (document only).

| Meta | Value |
|------|--------|
| **Audit date** | 2026-08-26 (**snapshot** — do not read schema/tab counts below as today’s app) |
| **Method** | Read entire `AI_LEDGER.md` §1–7. Inventory every non-test file under `domain/`, `storage/`, `ui/`, `app/`, `features/`, `application/`, `capture/`, `importExport/`, `plugins/`. Verify named symbols, schema, barrels, provider wrap, `package.json`, and AGENTS hazard table. |
| **Ledger role** | Navigation map for agents — **not** a second IMPLEMENTATION inventory. This audit holds the full inventory so the ledger can stay short. |
| **Verdict** | The ledger is a **usable map**. Named APIs it lists still exist. Drift is **wrong paths/names**, **under-listing**, and **hazard table incomplete vs `AGENTS.md`**. No invented architecture. Layers are clean. After the same-day ledger patch, the map matches code again. |
| **Live today (not this inventory)** | Schema **29** (`bill_trackers*`). **Six tabs:** Home · Transactions · Budget · Analysis · Cards · Settings. This file’s “schema 28” / “five tabs” sentences are the **2026-08-26 snapshot**. |

---

## 0. How to read this file

| Severity | Meaning |
|----------|---------|
| **Wrong** | Ledger claim contradicts code. Fixed in `AI_LEDGER.md` on this date unless noted. |
| **Gap** | Code exists; ledger omitted it. Added to the ledger only when an agent would fork or miss a gold sibling. The rest stays here. |
| **OK** | Ledger matches code. |
| **Sediment** | Modification log (§7) still useful as history; later entries supersede earlier ones. Do not treat an old log row as current behaviour. |
| **Other-doc lag** | README / IMPLEMENTATION / maintainability audit, not the ledger. |

Do **not** merge this inventory into the ledger. Update the ledger when architecture / shared primitives / hazards change; update this file when a full re-audit runs.

---

## 1. Executive verdict (plain language)

The ledger is **not fiction**. At this **2026-08-26 snapshot**: stack, schema 28, five tabs, paint caches, money minor units, SMS layering, Budget as a discardable feature, and the hazard symbols all matched the repo. **Today** is schema **29** and **six tabs** (Budget is a tab, not a fifth-tab world).

What was out of date before the 2026-08-26 patch:

1. **A few file paths were wrong** (`AppPressable`, `FloatingTabBar`, `toAttachmentDraftItems`, OverlayHost export name).
2. **`AGENTS.md` had four extra hazard rows** the ledger §6 table did not (tray Expo logo, screen-orientation crash, calendar rotation, attachment rename-on-disk). Two of those lived in §2 instead of the hazard table.
3. **Routes and folders were summarised**, so an agent would miss `/accounts/[id]/month/[yearMonth]`, `/accounts/[id]/recent`, `/onboarding`, `/settings/backup-restore`, `/settings/sms-autofill`, `storage/prefs`, `storage/sms`, `domain/text`, `plugins/withLockFontScale.js`.
4. **SMS amount export is `extractAmountMinor`**, not a symbol named `extractAmount`.
5. **Sister docs lag independently:** root `README.md` still said schema **24**; `docs/IMPLEMENTATION.md` §7.3 still opened with schema **16** (header already said 28).

What is **deliberately not** in the ledger (and must stay here): every UI file, every storage overload, every Settings leaf title. Those are discoverable from folders + IMPLEMENTATION.

---

## 2. Section-by-section vs code

### 2.1 §1 Project context — **OK**

| Claim | Code |
|-------|------|
| UI name `Where'd my money go (WM$G)` from `ui/branding.ts` ← `domain/branding` | `APP_NAME` / `APP_SHORT_NAME` |
| Offline-first personal finance; Expo SDK ~57 · RN 0.86 · React 19 · TypeScript · Expo Router · NativeWind · expo-sqlite · Zod · date-fns · Manrope | `package.json` (`expo ~57.0.10`, `react-native 0.86.2`, `react 19.2.3`) |
| Tokens `ui/theme/tokens.ts`; style `docs/UI.md` | Exists |
| Owner tour `docs/Expense-Manager-User-Feature-Guide.docx` + `docs/_guide_extract.txt`; rebuild `python scripts/build-user-guide.py` | Exists |

**Gap (left in this audit, not dumped into §1):** platform is **Android-first** (SMS, tray, font-scale lock). iOS/web are Expo targets, not feature-complete for SMS.

### 2.2 §2 Approved dependencies — **OK with gaps**

Ledger-listed packages are installed. SMS npm names are abbreviated (`get-sms-android` / `sms-listener`) vs `react-native-get-sms-android` / `react-native-android-sms-listener`.

Installed libraries **agents might duplicate** if they only read §2 (now called out in the ledger):

| Package | Live use |
|---------|----------|
| `@likashefqet/react-native-image-zoom` | `ui/attachments/AttachmentFullscreen.tsx` pinch/pan |
| `react-native-ui-datepicker` | `ui/components/DateField.tsx` only |
| `react-native-keyboard-aware-scroll-view` | Only via `ui/components/KeyboardAwareScroll.tsx` |
| `react-native-worklets` | Reanimated 4; Jest must mock this **before** Reanimated |
| `expo-document-picker` / `expo-file-system` / `expo-image-picker` / `expo-image-manipulator` / `expo-sharing` / `expo-intent-launcher` | Attachments + backup/excel IO |
| `expo-notifications` | SMS + card tray |
| `@expo-google-fonts/manrope` / `@expo/vector-icons` | Root layout + Ionicons |
| `expo-crypto` / `expo-dev-client` / `expo-font` / `expo-linking` / `expo-splash-screen` / `expo-status-bar` / `expo-constants` / `react-native-web` / `react-native-screens` / `react-native-safe-area-context` | Runtime; do not replace |

**OK:** no Zustand/Redux. `expo-screen-orientation` rule (never `import`/`require` the package; `requireOptionalNativeModule` in `ui/orientation/screenOrientation.ts`; `app.json` `"orientation": "default"`) matches code.

### 2.3 §3 Architecture & state — **OK; routes were a summary**

**Layer map vs folders**

| Ledger | Code |
|--------|------|
| `app/` `ui/` `domain/` `storage/local/` `storage/mode/` `application/` `capture/` `importExport/` `features/` | **OK** |
| (omitted) | **`storage/prefs/`** — AsyncStorage master-emoji MRU (`masterEmojiPicker.ts`) |
| (omitted) | **`storage/sms/`** — in-app SMS permission-ask prefs (`permissionAsk.ts`) |

Neither extra folder is SQLite. They are not a second ledger store.

**Global state:** Context wrap in `app/_layout.tsx` is:

`GestureHandlerRootView` → `SafeAreaProvider` → `OverlayHostProvider` → `DataModeProvider` → `PinLockProvider` → `SmsProvider` → `CardPaymentReminderProvider` → `View` + `StatusBar` + `Stack` + **`SmsPermissionAskDialog`** (sibling after Stack).

Named providers match. Export is `OverlayHostProvider`, not `OverlayHost`. `usePinLockOptional` / `useSmsOptional` exist (restore + Settings tab).

**Persistence:** `SCHEMA_VERSION = 28`, `DATABASE_NAME = 'expense_manager.db'`, `SHOW_DATA_MODE_ONBOARDING = false`. v28 = `budgets` via `CREATE IF NOT EXISTS` (no wipe). `PHASE_A_TABLES` (26 incl. `schema_migrations`) + `PHASE_A_PRODUCT_TABLES` (25).

**URL state claims** (Home search unscoped, no Transactions filter chips/SMS icon, posted delete = Edit → Delete, etc.) are owner choices still reflected in code.

**Extra New-transaction params not in the old ledger:** `linkedTo`, `recurringCatchUp`, `recurringTemplateId`, `recurringDate`, `smsTransfer`. Catch-up also uses `editKey`.

**Copy Save** still uses `hrefAfterNewTransactionSave` → `/transactions/{id}`.

### 2.4 §4 Shared components — **mostly OK; four path/name errors**

**Wrong (fixed in ledger):**

| Claim | Code |
|-------|------|
| `AppPressable` lives in `Button.tsx` | `ui/components/AppPressable.tsx` (`FORM_ACTION_PRESS_PROPS` here) |
| `FloatingTabBar` lives in `AppHeader.tsx` | `ui/components/FloatingTabBar.tsx` |
| OverlayHost as a component export | File `ui/overlay/OverlayHost.tsx` exports `OverlayHostProvider` + `OverlayPortal` |
| `toAttachmentDraftItems` under `domain/attachments` | `ui/attachments/toAttachmentDraftItems.ts` (storage disk check; domain only owns the draft type) |
| `inboxParseFilter` as a function | Module `domain/sms/inboxParseFilter.ts` — exports `cycleSmsInboxParseFilter`, `filterSmsInboxCandidatesByParse`, `SMS_INBOX_PARSE_FILTERS_OFF`, … |

Every other named §4 file **exists**. `FormFooter` is correctly in `formFooterStyles.tsx`. Budget chrome files under `features/budget/ui/` exist. Calendar split files exist.

**Feature UI folders** the old one-liner listed: `ui/sms`, `ui/recurring`, `ui/analysis`, `ui/cards`, `ui/accounts`, `ui/attachments`, `ui/masters`. Also live: `ui/excel`, `ui/backup`, `ui/pin`, `ui/notifications`, `ui/orientation`, `ui/calculator`, `ui/emoji`, `ui/motion`, `ui/navigation`, `ui/overlay`, `ui/presentation`, `ui/screens`, `ui/theme`. Empty leftover dirs `ui/text/` and `ui/prototype/notesSuggestions/` are gone (confirmed 2026-08-28).

### 2.5 §5.1 Shared variables — **OK**

Verified constants:

| Symbol | Value / file |
|--------|----------------|
| `SCHEMA_VERSION` | 28 — `storage/local/schema.ts` |
| `FULL_RESCAN_DAYS` / `FULL_RESCAN_MAX_MESSAGES` | 90 / 100 — `domain/sms/syncWindow.ts` |
| `RECENT_TXN_PAGE_SIZE` | 100 — `ui/components/recentTxnPaging.ts` |
| `ANALYSIS_SHEET_PAGE_SIZE` | 40 — `ui/analysis/analysisSheetPaging.ts` |
| `colors.primary` (sole action blue) | `#1c6cff` — `primaryBright` merged into `primary` 2026-08-26 |
| `APP_NAME` / `APP_SHORT_NAME` | branding files |
| `BUTTON_HEIGHT` | 48 |
| `HEADER_ICON_PRESSED_OPACITY` | 0.88 |
| `HOME_WIDGET_CARD_HEIGHT` | `ui/screens/homeScreenStyles.ts` |
| `FORM_FOOTER_DOCK_HEIGHT` | `= BUTTON_HEIGHT` in `formFooterStyles.tsx` (was only in the changelog) |
| `TIME_WHEEL_ROW` | `ui/components/pickerSheetStyles.ts` (not `timeWheel.ts`) |
| `BACKUP_FILE_EXT` / `FULL_BACKUP_FORMAT_VERSION` | `importExport/fullBackup` |

Deleted-on-purpose symbols still gone: `searchPoolCap`, `OverflowPillRow`, `useTransactionLinkSearch`, `TRANSACTION_SEARCH_POOL_LIMIT`, `ui/analysis/index.ts`, `ui/cards/index.ts`.

### 2.6 §5.2 Hooks catalog — **OK**

Every listed hook/file exists. `useCardsHub` / `useCardsDetail` are both in `ui/cards/useCreditCardStatus.ts`. Several rows are helpers, not hooks (`formFooterCancelLeave`, `buildTransactionSearchHref`, `publishTransactionLinkPick`, `createExclusiveActionLock`, `SheetEnterShell`) — that is fine as a reuse catalog.

### 2.7 §5.3 Domain — **OK; two missing folders; one wrong symbol name**

**Purity:** `domain/**` does not import `storage`, `ui`, `app`, `application`, React, or RN. Only `date-fns` and `@/domain/*`.

**Wrong symbol name:** amount helper export is **`extractAmountMinor`** in file `extractAmount.ts`. Algorithm (first currency chip, closest number in ±24, equal distance → after the helper) is correct. Extra fallback not in the old cell: if the ±24 window is empty but a currency marker exists, use the **largest** number in the body.

**Missing folders from the 5.3 table:** `domain/branding.ts`, `domain/text/firstGrapheme.ts` (no barrel).

**“Type matrix helpers” under `domain/transactions`:** there is no type-matrix module. Transactions domain is type allowlist + validation + search/link/copy/global list. Category **matrix** is `domain/analysis/aggregation.ts`.

Claimed catch-up symbols (`collectPostedDates`, `nextDueAfterResolve`, cap 24) exist. `ANALYSIS_FLOWS` includes `all`. `formatIsoRangeForDisplay` open sides are `From` / `Until`.

### 2.8 §5.4 Storage public API — **OK as families; paint glob is shorthand**

Prefer-barrel rule is real; some screens still deep-import `profile` / `db` / `dbWrite`.

**Paint glob `read/write/invalidate*PaintCache`:** matches home / cards / global recent. Ledger session cache names are **`read/write/invalidateAccountLedgerMemoryCache`** plus **`read/writeAccountLedgerPresentationCache`** (type `AccountLedgerPaintCache`). Also exist: `invalidatePaintsForAttachmentChange`, `clearAllPaints`, `subscribeAccountBooksInvalidation` (not fired on attachment-only invalidation).

Archive / recurring-tags / Accept-idempotent claims match.

`storage/` does **not** import `ui/**`. React under `storage/` is only `DataModeContext.tsx` (known P2).

`storage/local` **does** import `features/budget` and `features/smsMappings` table helpers (schema splice + category delete). That is the documented discard hook, not a layer break.

Internal split (not barreled): `transactions.ts` re-exports `transactionTypes` / `transactionCrud` / `transactionLedger` / `transactionSearch` / `transactionHomeMoney`. `simpleMasters.ts`, `masterLookups.ts`, `dbWrite.ts` are implementation files.

### 2.9 §5.5 Application / capture / importExport — **OK; cards has no barrel**

| Module | Barrel? | Named seams |
|--------|---------|-------------|
| `application/sms` | `index.ts` | Claimed names exist; also `parseCapturedMessages`, `buildSmsAddHandoff`, `detachSmsFromTransaction`, … |
| `application/cards` | **No `index.ts`** | Deep imports of `syncCardPaymentReminderSchedule.ts`, `statementHorizonSyncGate.ts`, `coalescedAsyncRunner.ts` |
| `capture` | `index.ts` | Claimed names exist; also `recheckSmsReadPermission`, `openSmsSystemSettings`, separate notification/battery helpers |
| `importExport/excel` | `index.ts` | `validateImport` → `commitImport`; masters validate/commit; workbook/template |
| `importExport/fullBackup` | `index.ts` | serialize / parse / `commitRestore` / `orderRowsForInsert` / `refreshLiveChromeAfterRestore` / `findBackupIntegrityProblem` |
| `importExport/attachments` | `index.ts` | zip export/import, share-present, pick+import, offer helpers; reject copy in `attachmentsZipRestoreCopy.ts` |

**Plugins:** `withAndroidSmsPermissions.js` writes Kotlin via `smsLiveNativeSources.js` (**OK**). Also installed: **`plugins/withLockFontScale.js`** (Android `fontScale = 1.0`, in `app.json`).

### 2.10 §6 Decisions, hazards, debt — **OK decisions; hazard table was short vs AGENTS**

Architecture decisions (horizontal layers, no Zustand, money minor units, prototypes ≠ visual SSOT) match the repo.

**Hazard table vs `AGENTS.md` §3.1 (before patch):**

| Hazard | AGENTS | Old ledger §6 |
|--------|--------|----------------|
| Stale paints / balances / dates / SMS parse / SMS amount / live SMS Kotlin / manage UI / Modal crash / KASV measure / god-file / catch-up third txn / filter sheet / SMS tray tap / zip rematch / share UUID / search subcategory / time wheel | Both | Both |
| Tray still shows Expo logo | Yes | Only in §2 plugin row + 2026-08-10 log |
| Analysis crash `ExpoScreenOrientation` | Yes | Only in §2 `expo-screen-orientation` row |
| Calendar button does not rotate | Yes | Only in §2 |
| Attachment rename moves/copies the file | Yes | Only in 2026-08-26 log |
| Metro require-cycle WARN | **No** | Yes (`homePeriodTypes.ts`) |

Debt table still matches intent. Test-count “1276” in that P0 row is **historical (2026-08-09)** — do not treat it as today’s suite size.

### 2.11 §7 Modification log — **sediment, not wrong**

Later rows supersede earlier ones. Agents must not apply an old impact line as current law. Known supersessions:

| Older row | Current law |
|-----------|-------------|
| 2026-08-15 “Day-header Net pills still unsigned” | 2026-08-16 signed `ledgerDayHeaderNetDisplay` |
| 2026-08-15 Search pool 400 + Load next | 2026-08-18 full history; no Search Load next |
| 2026-08-18/19/20 dialog `filled` / FormFooter dock | 2026-08-25 FormFooter is three `Button` chips; no solid `filled` |
| 2026-08-14 SMS tap consume-then-push | 2026-08-18 queue until `inboxReady` |

Do not prune the log in a sync pass — it is the reason trail. Do not copy it into IMPLEMENTATION.

---

## 3. Complete inventories (as-built)

### 3.1 Expo Router tree

```
/                                      → Redirect /(tabs)
/onboarding
/+not-found

/(tabs)                                Home
/(tabs)/transactions
/(tabs)/analysis
/(tabs)/cards
/(tabs)/settings                       Settings tab chrome

/accounts/new
/accounts/[id]/edit
/accounts/[id]/ledger
/accounts/[id]/month/[yearMonth]
/accounts/[id]/recent
/accounts/[id]/notes
/accounts/[id]/notes/read
/accounts/[id]/notes/edit

/transactions/new
/transactions/search
/transactions/[id]
/transactions/[id]/edit

/analysis/report/[reportId]
/analysis/all-categories
/analysis/account/[accountId]

/cards/[accountId]
/cards/[accountId]/statement/[closeIso]

/budget
/sms-inbox
/recurring-catch-up

/settings                              → Redirect /(tabs)/settings
/settings/backup-restore
/settings/excel  excel-import  excel-import-masters  excel-export
/settings/full-backup  full-backup-create  full-backup-restore
/settings/attachments                  hub
/settings/attachments-backup
/settings/attachments-restore
/settings/attachments-all
/settings/currency  date-format  amount-format  financial-year
/settings/master-scope
/settings/accounts  account-types  categories  subcategories
/settings/payment-modes  tags  payees  cashback-rates
/settings/recurring  recurring-new  recurring-detail  recurring-edit
/settings/sms-helper  sms-autofill
/settings/app-pin
```

Layouts: `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/settings/_layout.tsx`.  
`app/prototype/` is empty (not a route). Production prototypes live under repo-root `prototype/`.

### 3.2 Domain folders (non-test)

No `domain/index.ts`. Import `@/domain/<area>`.

| Folder | Role |
|--------|------|
| `domain/branding.ts` | `APP_NAME` / `APP_SHORT_NAME` |
| `domain/text/firstGrapheme.ts` | One grapheme; **no barrel** |
| `domain/money` | Minor units, formats, running balance, calculator, reporting/home, cashback, cashflow scope, ledger period stats |
| `domain/dates` | ISO, home periods, statement windows, payment grace, transaction time |
| `domain/masters` | Scope, Others guards, emoji, letter icon, investment flag |
| `domain/listOrder` | Dense sort + A→Z plan |
| `domain/transactions` | Types, validation, search, link, copy, global list presentation, note suggestions |
| `domain/sms` | Parse, fingerprint, keywords, amount (`extractAmountMinor`), inbox filter/search/scope, far-date, sync window |
| `domain/creditCardStatus` | `buildCreditCardStatus` + payment-reminder planning (no SQLite) |
| `domain/analysis` | Periods, aggregation, calendar view, investment report, `ANALYSIS_FLOWS` |
| `domain/recurring` | Patterns, catch-up (cap 24), `nextDueAfterResolve`, template validate |
| `domain/attachments` | Limits, draft types, filename rename, bytes, zip restore, missing-file, fullscreen chrome |
| `domain/accountNotes` | Pad rules / fingerprint |
| `domain/accounts` | Group-by-type + archive |
| `domain/tags` | `#` UI vs bare DB |
| `domain/pin` | Format / grace / app-state lock |
| `domain/freemium` | Create-allowance stubs |

### 3.3 Storage files (non-test)

**`storage/local/` (56):** schema/db/write, accounts/types, profile/pin, all masters, master scope + conversion, transactions split (`transactions.ts` barrel + crud/ledger/search/home/types), analysis lines, attachments + notes + temp files + commit drafts, recurring templates + catch-up, SMS helper, paint caches (home / ledger memory+presentation / cards / global recent) + epoch + invalidation + load timing, freemium, wipe, seeds, sqlite errors, ids, dense sort, normalize helpers.

**`storage/mode/`:** `DataModeContext.tsx`, `dataMode.ts`, `dataModeFlags.ts`.

**`storage/prefs/`:** `masterEmojiPicker.ts`.

**`storage/sms/`:** `permissionAsk.ts`.

Public product CRUD stays on `@/storage/local`.

### 3.4 UI tree (non-test, ~336 files)

| Folder | Count (approx) | Gold path |
|--------|----------------|-----------|
| `ui/components/` | 111 | Screen, Button, forms, ledger cards, manage lists |
| `ui/sms/` | 41 | Provider, inbox, Helper, tray tap queue |
| `ui/analysis/` | 41 | Hub/reports/calendar/sheet — import by path, **no barrel** |
| `ui/attachments/` | 22 | Strip, fullscreen, rename, zip confirm, share handoff |
| `ui/navigation/` | 16 | Sheet enter, leave guard, search/link hrefs |
| `ui/accounts/` | 14 | Ledger chrome, notes ring, month/recent host |
| `ui/cards/` | 14 | Hub/detail, reminder provider — **no barrel** |
| `ui/recurring/` | 14 | Template form (god file), catch-up |
| `ui/hooks/` | 13 | Home/txn/manage/notice |
| `ui/presentation/` | 12 | Signed money, search copy, outcome wash |
| `ui/masters/` | 11 | SimpleMaster gold path |
| `ui/motion/` | 7 | Tokens + stack/tab presets |
| `ui/excel/` | 5 | Export paint + import wizard chrome |
| others | | `ui/theme/tokens.ts`, overlay, pin, orientation, notifications, backup, calculator, branding, screens |

### 3.5 Features (discardable only)

| Feature | Route | README | Parked |
|---------|-------|--------|--------|
| `features/smsMappings` | `/settings/sms-mappings` (+ suggestions) | yes | silent Autofill retired |
| `features/budget` | `/budget` (tab) | yes | `wouldExceedBudgets` exported, **unwired** on save paths (guarded by tests) |

Do not move core ledger into `features/`.

### 3.6 Application / capture / importExport / plugins

- `application/sms/*` + barrel; `application/cards/*` **no barrel**.
- `capture/index.ts` + `capture/android/*`.
- `importExport/excel`, `fullBackup`, `attachments` — each has `index.ts`. No root `importExport/index.ts`.
- `plugins/withAndroidSmsPermissions.js`, `smsLiveNativeSources.js`, `withLockFontScale.js`, tray-icon contract test.

---

## 4. Gold-standard siblings that were easy to miss

Copy these instead of forking. The ledger now names the ones that cause repeated agent mistakes; the rest stay here.

| Need | Copy |
|------|------|
| Single-account txn row | `ui/components/TransactionLedgerCard.tsx` (global lists use `GlobalTransactionLedgerCard`) |
| Day-sectioned ledger | `LedgerDaySectionList` + `LedgerDaySectionHeader` + `ledgerDaySections.ts` |
| Month + Recent list host | `ui/accounts/AccountLedgerTxnListScreen.tsx` |
| Account form | `ui/components/AccountForm.tsx` + `buildAccountInput.ts` |
| Search filter sheet motion | `TransactionFilterSheet.tsx` + `overlaySheetReady.ts` (`sheetLayoutReadyOnOpen`) |
| Settings simple masters | `SimpleMasterManageScreen` + `simpleMasterConfigs.ts` + `SimpleMasterSettingsRoute.tsx` in `ui/masters/` |
| Recurring save payload | `ui/recurring/buildRecurringTemplateInput.ts` |
| Recurring editor | `ui/recurring/RecurringTemplateForm.tsx` (god file — read fully) |
| Attach on Edit vs view | `AttachmentFormSection.tsx` / `AttachmentReadSection.tsx` |
| Share/Open file | `copyAttachmentForSystemShare` — never the UUID path |
| Copy-save navigation | `hrefAfterNewTransactionSave` |
| Zip rematch reject copy | `importExport/attachments/attachmentsZipRestoreCopy.ts` |
| Date picker | `DateField` + `react-native-ui-datepicker` — do not add another calendar lib |
| Image pinch | `AttachmentFullscreen` + `@likashefqet/react-native-image-zoom` |
| Keyboard scroll | `KeyboardAwareScroll` wrapper only |
| Optional native orientation | `ui/orientation/screenOrientation.ts` |

---

## 5. Related docs that still lag (not the ledger)

| File | Drift | Action this pass |
|------|-------|------------------|
| `README.md` | Schema **24** vs code **28** | Corrected to 28 |
| `docs/IMPLEMENTATION.md` §7.3 | Opens with `SCHEMA_VERSION = 16`; header already 28 | Pointed at current 28 + v17–v28 |
| `docs/IMPLEMENTATION.md` last inventory | 2026-08-25 | Attachments hub already documented in §5.4c; left as-is |
| `docs/AI-MAINTAINABILITY-AUDIT.md` | Last updated 2026-08-09; test count 1276 is a Phase 0 snapshot | Not rewritten (different living doc) |
| Empty `ui/text/` | Leftover dir after deleted re-export | Confirmed gone 2026-08-28 |

---

## 6. Layer / hazard spot-checks

| Check | Result |
|-------|--------|
| `domain/**` imports storage/ui/app/React | **None** |
| `storage/**` imports `ui/**` | **None** |
| Paint caches still present (home / ledger / cards / global recent) | **Yes** — do not invent a second cache |
| `wouldExceedBudgets` on Add/Edit/SMS/recurring/Excel | **Unwired** (tests enforce) |
| `app.json` orientation | `"default"` |
| Root `lockPortrait()` | Yes |
| SMS plugin writes Kotlin sources | Yes |
| God files still exist | `transactions.ts` thin barrel; `TransactionForm.tsx` ~818; `masterScopeConversion.ts` ~1391; `RecurringTemplateForm.tsx` ~1227; `db.ts` ~860; `schema.ts` ~560 |

---

## 7. What the 2026-08-26 ledger patch changed

Surgical map updates only — not a dump of these inventories:

- Pointer to this audit in the ledger header.
- §2: reuse rows for image-zoom, datepicker, KASV, worklets, picker/FS/share/notifications; real SMS package names; font-scale plugin.
- §3: `storage/prefs` + `storage/sms`; OverlayHostProvider name; SmsPermissionAskDialog; missing routes (month, recent, onboarding, backup-restore, attachments hub/leaves, sms-autofill, `/budget`); extra New-txn params.
- §4: correct `AppPressable` / `FloatingTabBar` / `toAttachmentDraftItems` / OverlayHost / inbox parse-filter module; feature-UI folder list; gold siblings that prevent forks.
- §5.1: `FORM_FOOTER_DOCK_HEIGHT`, `TIME_WHEEL_ROW` home, `sheetLayoutReadyOnOpen`, `parsedAttachmentFilename`, `hrefAfterNewTransactionSave`.
- §5.3: `domain/branding`, `domain/text`, `extractAmountMinor`, transactions purpose wording.
- §5.4: real ledger paint cache names; `invalidatePaintsForAttachmentChange`; wipe helper.
- §5.5: `application/cards` has no barrel; extra capture names; zip restore copy module; font-scale plugin.
- §6 hazards: same rows as `AGENTS.md` §3.1, plus Metro require-cycle (kept).

---

## 8. What we did **not** put in the ledger

Per the ledger’s own rule (“if it is easy to discover in code, do not add it”):

- Every `ui/components/*` style helper and every Analysis `*Report.tsx`.
- Every storage CRUD overload and Zod schema name.
- Full Settings leaf title list (IMPLEMENTATION §5 already has it).
- Historical schema v1–v16 essay (IMPLEMENTATION + `schema.ts` comments).
- Test file inventory.

---

## 9. Re-audit checklist (next time)

When someone asks to sync the ledger again:

1. Diff `AI_LEDGER.md` named paths/symbols against the repo (this file’s §2 tables).
2. Walk `app/` for new routes; `domain/` / `storage/` / `ui/` / `features/` for new folders.
3. Compare `package.json` to §2.
4. Compare `SCHEMA_VERSION` to §3 / §5.1.
5. Diff hazard tables: `AI_LEDGER.md` §6 vs `AGENTS.md` §3.1.
6. Update **this** file’s date and inventories; keep the ledger a map.

Last full pass: **2026-08-26**.
