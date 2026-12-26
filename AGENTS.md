# Agent guide — Expense Manager

This app is a **working personal finance product** built almost entirely by AI from natural language (owner is a non-coder).  
Your job: **small, correct changes** that fit existing architecture. Do not rewrite, restyle the whole app, or invent parallel systems.

**Expo version:** use [Expo SDK 57 docs](https://docs.expo.dev/versions/v57.0.0/) before writing Expo/RN APIs.

---

## 1. Read before you code

| Priority | Document | Why |
|----------|----------|-----|
| 1 | `AI_LEDGER.md` | AI map: stack, hooks, hazards, known debt — **read before edits** |
| 1b | `docs/AI-LEDGER-SYNC-AUDIT.md` | Full ledger↔code inventory (last pass **2026-08-26**). Use when checking whether the ledger is stale — do not dump it into the ledger. |
| 2 | `docs/IMPLEMENTATION.md` (§3 architecture) | **As-built truth** — what ships now |
| 3 | `docs/UI.md` + `ui/theme/tokens.ts` | How UI must look |
| 4 | `PRD/PRD.md` | Product intent / future (not always built) |
| 5 | Feature README if present (e.g. `features/smsMappings/README.md`) | Discard rules + integration points |

**Conflict rule:** Running **code** wins for “what works today.” **PRD** wins for “what we still want.”  
**Stack rule:** Prefer `AI_LEDGER.md` over any skill text that assumes Vite/Zustand — this app is Expo/RN/SQLite.  
User-visible behaviour change → **update `docs/IMPLEMENTATION.md` in the same change set.**

---

## 2. Architecture (where code goes)

```
app/**              Thin routes only — compose hooks + components + navigate
ui/**               Shared chrome, forms, hooks, feature UI folders
domain/**           Pure rules (money, dates, SMS parse, masters, …) — NO SQLite, NO React
storage/local/**    SQLite CRUD, Zod at write, schema, seeds, paint caches
storage/mode/**     Offline/Online gate
application/**      Multi-step orchestration (e.g. SMS pipeline)
capture/**          OS SMS permissions / inbox / listener (no product rules)
importExport/**     Excel, full backup, attachment zip
features/**         Optional / discardable experiments only (see §4)
```

### 2.1 Placement table

| Kind of change | Put it here |
|----------------|-------------|
| Money math, date rules, SMS parse, validation pure logic | `domain/<area>/` |
| SQLite read/write, input Zod schemas | `storage/local/` |
| Buttons, forms, lists, dialogs, screens chrome | `ui/` |
| New screen route / wiring | `app/` (keep thin) |
| SMS sync/live pipeline orchestration | `application/sms/` |
| Android SMS OS APIs | `capture/android/` |
| Import/export/backup | `importExport/` |
| Removable experiment | `features/<name>/` + README with integration points |

**Default = horizontal layers** (`domain` + `storage` + `ui`).  
**Do not** create a new top-level architecture or a second state library unless the owner explicitly asks.

### 2.2 Hard layer rules

1. **`domain/**` must never import** `storage`, `ui`, `app`, `application`, or React/RN.
2. **`storage/**` must not import `ui/**`**. Icon normalize lives in `domain/masters` (`normalizeMasterEmoji`); storage `normalizeMasterIcon` calls domain only.
3. Screens must **not** import raw `dbWrite` / hand-edit DDL; use `storage/local` public APIs (barrel `@/storage/local` preferred).
4. Prefer **deep modules**: small public interface, lots of behaviour inside; test at that interface.

---

## 3. Hard product rules (do not “simplify”)

1. **Money:** integer **minor units** only; use `domain/money` + storage ledger/balance APIs. Never recompute balances in a screen.
2. **Dates:** storage is always ISO `YYYY-MM-DD`. Display formats go through `domain/dates` (date-fns inside). Do not parse with bare `new Date(userString)`.
3. **Validation:** Zod (or existing domain validators) at **write / import boundaries**.
4. **UI chrome:** colors/spacing/type from `ui/theme/tokens.ts`. No new hex “just for this screen.”
5. **Dialogs:** `WarningDialog` / `useNoticeDialog` — not system `Alert.alert` for product chrome.
6. **Forms:** reuse `FormFooter`, field components, `TransactionForm` / builders — don’t fork a second form system.
7. **Manage lists:** `useManageSortableList` + `domain/listOrder.planAlphabeticalListOrder` + dense reorder. Simple masters use `SimpleMasterManageScreen` + `simpleMasterConfigs`.
8. **Modals / overlays:** `OverlayHost` / `CenteredOverlay` / portal pattern. **Never** nest `Modal` under keyboard-aware scroll (Fabric Android crash class). Editor sheets (Add payment, rename, Budget Add/Edit) must pass `bodyStyle={selectSheetStyles.sheet}` + `selectSheetStyles.sheetTitle` + `FormFooter` `safeArea={false}`. The card has **no** default body pad — skipping `bodyStyle` ships an unpadded popup.
9. **Paint caches:** home/ledger/cards/global recent caches exist for fast paint. After writes, storage already calls `invalidatePaints*`. **Do not invent a second cache.** Do not delete paint code to “clean up.”
10. **Schema:** `storage/local/schema.ts` + `SCHEMA_VERSION` are source of truth. Hard DDL/CHECK changes often need **dev DB wipe** (CREATE is source of truth; see schema comments). Bump version + IMPLEMENTATION when schema changes. **Do not delete historical data-rewriting migrations** because the app is “not live” — the device already has a ledger. New installs use CREATE; `runMigrations` upgrades existing files.
11. **SMS:** parse/fingerprint in `domain/sms`; pipeline in `application/sms`; OS in `capture`; chrome in `ui/sms`. Never put bank regex only in a card component.
12. **Prototypes:** Do not treat HTML mockups or a restored `prototype/**` folder as production visual source of truth.

### 3.1 AI hazards (wrong move → right move)

| Hazard | Wrong move | Right move |
|--------|------------|------------|
| Stale Home / ledger / Cards | Second cache or skip invalidation | Existing paint caches + `invalidatePaints*` only. Scope switch Global ↔ Account-wise must `clearAllPaints()`. |
| Wrong balances | Re-sum in a screen | `domain/money` + storage ledger / home APIs |
| Account Trf vs portfolio | Change account volume to outbound-leg sum | Account Home Trf = `abs(net)` of that account’s legs. Portfolio stays unique-txn one-way volume. |
| Squash schema “not live” | Delete `runMigrations` / keep CREATE only | Device already has a ledger. CREATE = new installs; keep data-rewriting steps. |
| Schema stamp only at the end | Write `schema_migrations` once as `SCHEMA_VERSION` after all steps | Stamp after each successful step (`advanceSchemaVersion`). A later throw must not re-run v19 (card opening sign). v19 UPDATE + stamp share one transaction. |
| Date bugs | `new Date(userString)` product parse | `domain/dates` |
| Analysis / Budget Quarter | A second FY-chunk formula (1–12 month used as 0–11) | `fyChunkRange` / `fyChunkIndex` in `domain/dates`. Tests assert April Q2 = 1 Jul–30 Sep. Budget Half-year uses chunk size 6. Do not add another quarter helper. |
| Analysis archived vs live list | `listAccounts` (live only) on the chip/report while totals still include archived lines | One Hide archived flag (default off = include). Load `listAccountsIncludingArchived` + `filterAnalysisLinesHiddenArchived`. Session flag in `useAnalysis` (all Analysis routes). Analysis chrome is `HideArchivedAccountsHeaderButton` (header ring, tap toggles). Search keeps `HideArchivedAccountsToggle`. Do not put the labeled row back under Analysis chips. Do not add a SQLite column. Budget stays unfiltered. |
| Category share donut tap opens the wrong category | `onPress` on strokeDasharray `Circle` (the full ring is the hit box) | Slices are **not** tappable. Open the category from the list. Outside **%** + finger-spin live in `categoryDonut.ts` / `AnalysisCategoryDonut`. Do not put `onPress` on the ring Circles. |
| Enable SMS mappings unasked | Flip `SMS_MAPPINGS_ENABLED` to ship or polish | Leave **false** in `features/smsMappings/config.ts`. Code is parked. Turn on only when the owner **explicitly** asks. |
| SMS parse | Regex in a card / route | `domain/sms` → `application/sms` → `capture` |
| SMS amount | Leftmost number in the window, or closest to *any* later `INR` (grabs balance) | **First** currency chip only, then closest number in its ±24 window (`extractAmount.ts`); equal distance → after the helper |
| SMS tray shows `Rs 165` / `INR 300` | Native amount regex lets `\d{1,3}` win on `1651.75` / `3000.00` | Same bounded token as `extractAmount.ts` (`AMOUNT_TOKEN_PATTERN`). Tray line is Amount \| Payee \| Date \| Time (`formatSmsTraySummary`). Payee only when one saved name/alias hits. Rebuild + reinstall. |
| Live SMS tray after prebuild | Manifest-only `SmsLiveReceiver` without Kotlin sources | Plugin must **write** `SmsLiveReceiver`; `npm run verify:android-sms` |
| Live SMS silent after Home (Vivo) | Skip native while `IMPORTANCE_FOREGROUND` / `isVisible`, or boot Headless JS / FGS to parse then notify | **SmsLiveReceiver is the sole live-notification poster in every app state.** JS updates the inbox only. Receiver posts NotificationCompat immediately from saved native settings; no JS heartbeat or app-visibility skip. Rebuild + install the matching JS/native APK. |
| Live SMS tray hours late / only on open | `TIME_INTERVAL` 5s wait, or in-process `setTimeout` then `trigger: null` | Post immediately (`trigger: null` on the JS path; native `notify` on the receiver). Do not sleep. Do not schedule `TIME_INTERVAL`. |
| Tray still shows Expo logo | Edit `app.json` / plugin only and claim fixed | Icons are **APK resources**. Need small + large drawables + meta-data, then **rebuild + uninstall/reinstall**. Metro reload never changes tray icons. |
| Analysis crash `Cannot find native module 'ExpoScreenOrientation'` | `import` / `require('expo-screen-orientation')` (Metro reports first failed require as fatal; try/catch cannot catch it) | `requireOptionalNativeModule` in `ui/orientation/screenOrientation.ts`. Overlay still opens. |
| Calendar swipe / crash-screen `GestureDetector must be used as a descendant of GestureHandlerRootView` | Portrait cash-flow swipe **or** Expo Router `ErrorBoundary` Try again (GH Pressable) with only the app-root GH wrap. Native stack / Fabric can drop that context; `Try` renders the crash UI *instead of* RootLayout. Landscape overlay already has its own root. PIN keypad / amount calculator / receipt fullscreen are also native `Modal`s. | Local `GestureHandlerRootView` around the portrait `GestureDetector` in `AnalysisCalendar` (do not use GH default `flex:1` inside the stack ScrollView). `RootErrorBoundary` and `(tabs)/_layout` have their own roots. Analysis stack reports use `AnalysisNativeStackShell`. Time wheels stay under `CenteredOverlay`’s Modal GH root. PIN lock, `AmountCalculator`, and `AttachmentFullscreen` wrap Modal children the same way. |
| Manage UI | New Sortable from scratch | `useManageSortableList` / `SimpleMasterManageScreen` |
| Android crash | `Modal` under keyboard scroll | `OverlayHost` / `CenteredOverlay` |
| Popup missing after a system screen, next Back flashes it | Leave any Modal mounted across App settings, exact-alarm settings, a share sheet, or a camera/files picker. Or treat `Linking.openSettings` as “user is back” | `useHideOverlayForSystemScreen`: unmount, wait `afterOverlayExit`, then start the system screen. Show the popup again only when that promise settles. Header icon / bell uses `showAgain`. No `Linking.openSettings` fallback. Do not copy the trip into a second hook. |
| PIN fail-open on cold start | `ready && pinEnabled` so the lock is off until the DB read, or `catch` leaves `pinEnabled` false | Cover until status is known (`pinLockCoversApp`); keep the native splash up (`PinLockProvider` hides it, not font load); thrown hash read stays locked. PIN Modal needs its own `GestureHandlerRootView` (copy `CenteredOverlay`) — keypad keys are `AppPressable`. |
| `Error measuring text field` | Form KASV measuring search TextInput under stack | Descendant-only scroll in `KeyboardAwareScroll`; `Keyboard.dismiss` before link push |
| Remarks tap opens then closes the keyboard | Wrap the notes `TextInput` in a Pressable (`FORM_ACTION_PRESS_PROPS` / GH especially) | `View` shell like `TextField`; padding on the input so the tap hits the native field. GH Pressable is for footers, not inputs. |
| Remarks empty well is two lines / IME dies when tapping another line / caret jumps to end of word | Two height sources (mirror `Text` + contentSize), adding pad on top of Android contentSize, `lineHeight` / `letterSpacing` on the Android notes input, or `scrollEnabled={false}` | One grow path: `onContentSizeChange` → `remarksGrowHeight`. No measure `Text`. Android contentSize already includes pad. No `lineHeight` / `letterSpacing` on the Android input. Keep `scrollEnabled` on. Suggestions + tick stay. |
| Ghost / doubled keys in Remarks or Search | Controlled `value={query}` while the list re-renders, **or** mounting the × / suggestion tick so the field shrinks on the first character (Android IME) | `useBufferedTextInput` (`ui/components/bufferedTextInput.ts`) — do **not** pass `value` back while typing. Clear / suggestion pick use `applyExternalText`. Reserve the search × slot; overlay the remarks tick (out of flow). Do not re-control TextInput to “sync” a slow parent. |
| Remarks suggestions cover the field / form scrolls with the list | List in-flow above the well, **or** `scrollEnabled={false}` on KeyboardAwareScroll while the list is open (Android then cannot scroll the nested list) | Panel is absolute `bottom: '100%'` (grows **up**). Best match last (`noteSuggestionsForAboveInputPanel`). Inner list is RNGH `ScrollView` (exclusive pan). Pin to end only until the user drags. Host group uses `remarksFieldGroupStyle` — do not set `overflow: 'visible'` on every field group. |
| God-file edit | Mid-file rewrite | Read full module or split with same exports + tests |
| Recurring catch-up third txn | Advance `next_due` only from the row just tapped | `nextDueAfterResolve` + posted dates + idempotent Accept; `createExclusiveActionLock` |
| Recurring template Save hides unpaid catch-up | `nextOccurrenceAfter(lastPostedDate)` on template update | `nextDueAfterTemplateSave` (new calendar from current `next_due`). Amount/name/tags keep a still-valid earlier date. Do not jump from last-posted alone. |
| Card reminder exact alarms | Ask only on bell Off→On, or assume the grant for installs already On | Save with the bell On asks once per install (`shouldAskCardExactAlarm` + `storage/prefs/cardExactAlarmAsk`) and always on Off→On. Foreground reschedule re-writes the alarm, so a later grant becomes exact. |
| Guided add skips date/time | Skip date/time on **blank** New because today/now are already filled | Blank: after amount always open date then time (`dateNeedsPick` / `timeNeedsPick` in `transactionGuidedEntry`). Today/now seeds are not a pick. **SMS Add** (inbox + notification): skip date and time — they already come from the SMS (`initialGuidedPickFlags('sms')`); time stays empty when unparsed. Then remaining incomplete fields. **Cancel** stops the chain. Time **Clear** continues with empty time. After category (and subcategory if that category has children), or after time/amount on transfer, focus Remarks and open the keyboard (`remarksFocusRequestId` via `afterHostImeFocus`, then `focusHostTextInput` until `keyboardDidShow`). Do not auto-open payment mode / payee / tags / cashback. |
| Guided Remarks keyboard stays closed | `afterOverlayExit` then `.focus()`, one `focus()` after the delay (Android drops `showSoftInput` and then ignores later `focus()`), or `useSuppressPreKeyboardFocusScroll` before remarks focus | Remarks waits `afterHostImeFocus`, then `focusHostTextInput` retries until `keyboardDidShow` (blur clears the focus latch, then focus). A finger tap (`onPressIn`) cancels that retry so it cannot blur the keyboard the tap just opened. Do **not** lock form scroll — remarks is below the fold; `scrollEnabled={false}` stops Android IME. Overlay-to-overlay still uses `afterOverlayExit`. |
| Double-tap Save duplicates a row | React `saving` / `busy` only | FormFooter / WarningDialog confirm use `createExclusiveActionLock` and must be passed the async Save (`onSave={handleSubmit}`), not `() => void handleSubmit()`. MasterEditorModal is a FormFooter consumer — do not add a second lock on the modal. Catch-up row Accept keeps its own lock. Budget overlap check runs inside `runDbWrite`. Do not invent a second mutex. |
| Double-tap SMS inbox Add stacks two New screens | A second FormFooter lock on the card, or `router.push` twice | `navigateSmsInboxAdd` holds the same `createExclusiveActionLock` until SMS New unmounts. Reminder overlay Save is FormFooter (`onSave={onSave}`, overlay `safeArea={false}`). Do not invent a reminder-only mutex. |
| SMS Save leaves inbox still offering Add | `createTransaction` then a second `upsertSmsFingerprintAdded` | `saveSmsTransaction` passes `smsFingerprint` into `createTransaction` (same `withDbTransaction`). Use unqueued `upsertSmsFingerprintAddedInWrite` inside that write. Nested `runDbWrite` deadlocks. |
| Inbox Dismiss hides a card that never saved | Optimistic slide with no error handler | Keep the slide; failed `upsertSmsFingerprintCancelled` restores the card and sets `syncError`. No Dismiss confirm (Hard refresh is undo). |
| Refresh fail hides last list | `error ? LoadErrorState` while rows/summary exist | `listRefreshPaint` — full-screen error only when there is nothing to show; else keep last paint + inline error. Consumers: Settings → Accounts (wrapper), Transactions tab, Search, account-wise master picker, Analysis cashback cap buckets, All attachments, Excel export, Create backup, Attachments backup counts, Analysis, Budget, Cards hub/detail/cycle log, Recurring list/catch-up/template, SMS Helper/SMS mappings, Settings hub, Master scope, manage lists, Display prefs, App PIN, Settings → Bill trackers. Spinner only before the first successful paint (`useSoftRefreshLoading`). Do not invent a second paint cache. Catch: `setError` only — never `setRows([])` / `setTemplate(null)`. |
| Filter sheet 2–3s / no animation | Hold chrome until IME hide (`sheetLayoutReady` false) because `Keyboard.metrics()` is still stale after Search blur + dismiss, **or** attach Reanimated enter on the first Modal frame (Android opens the window a beat later; rise finishes off-screen → delay then snap, even with no keyboard), **or** attach `entering` in the same commit as a heavy list (category/subcategory 40-row sheets) so the clock finishes during layout | Do not hold chrome for IME (`sheetLayoutReadyOnOpen` always true). Still blur + `Keyboard.dismiss` before open. Wait for Modal `onShow`, then start shared-value rise on first card `onLayout` (`overlayShouldStartEnterMotion`). Ignore IME resize during the sheet clock. Cancel/Apply via `CenteredOverlay` `footer`. |
| Overlay replace looks like no animation | Close A and open B in the same moment (Budget breakup → list, ⋮ → Add/Linked) | `afterOverlayReplace` / `useOverlayHandoff`. Nested date/category pickers on an open editor are not a replace. Do not invent a Budget-only overlay. Do not clear `OverlayPortal` on children refresh. |
| Apply cashback % shows N matches, blank list | Wrap the `flex:1` SectionList in unstyled `MotionView` (list height 0; Cancel/Apply sit under the chips) | Search sibling: `resultsWrap` `flex:1` is a Screen child. Do not wrap a flex-fill list in `MotionView`. |
| Matrix column 1 row ends above column 2 | Stack label column vs data columns independently, `minHeight`, or nest the row `height` on a bordered child | Sticky split (Categories / Investments / Cashback rates): same `height` both sides (`ANALYSIS_MATRIX_ROW_H` / `cashbackRatesRowHeight`) — never also on the inner cell. Column wells (calendar Type KPI, Budget pace, Cap buckets): one `analysisMatrixRowAlign` row per logical row. |
| Form Cashback % suggestions | Re-sum in a screen, category-only when payee is empty, auto-fill after None, overwrite Edit/copy, or navigate to Analysis | `suggestCashbackPercents` (account + cat + sub + payee). Empty payee = no-payee bucket. Hide/show like SMS payee. Report icon left of gear → `CashbackRatesReportOverlay`. Recurring: no chips. |
| Cashback amount Back jumps to top | Cap bridge `setCapsReady(false)` unmounts the list on analysis reload after Edit | Keep last cap paint (`useSoftRefreshLoading`). Restore scroll with `useRestoreTxnListScroll` (Cashback / Search / Global / ledger). Hosted landscape drill pane restores scroll + Load next from the hook snapshot on Back; full-page drill routes stay mounted on Back. |
| Transaction drill list opens in a popup / cramped card margins | Wrap the list in `CenteredOverlay` or reuse the deleted `AnalysisTransactionSheet` | Push the full-page route (`/analysis/transactions`, `/cards/statement-transactions`, `/budget/transactions`) → `TransactionDrillPage` + `TransactionDrillList` (Screen 12px inset + bled list = standard 12px card margins, `LedgerTxnDivider` on `colors.background`). Portrait calendar day/chip pushes `/analysis/transactions`; landscape keeps `AnalysisTransactionPane` hosted in its 75% pane (never a second Modal). Rebuild the tap from route params on the page — do not snapshot rows or fork a second list. |
| SMS tray tap opens Home | `router.push` from listener/consume, or 600ms + cancel on remount | Queue in `smsNotificationTap.ts`; open only from `useSmsNotificationTapOpen` when `inboxReady` |
| SMS tray Add says candidate not found | Exact `smsFingerprint` after live `hash:…` / inbox `dev:{_id}` | `findSmsCandidate` (hash alias + unique body). Wait while inbox is refreshing. Do not declare miss on the tray id alone. |
| `(tabs)` removed natively but not from JS | `router.push` to a tab (`/budget`, `/(tabs)/cards`) from another tab | `navigateToTab` (`ui/navigation/navigateToTab.ts`). Do not push a second tabs shell. `(tabs)` on the root stack keeps `gestureEnabled: false`. |
| Attachments zip “no matching records” after full restore | Exact UUID only; `zip.file('manifest.json')` at zip root; `application/zip` picker only | Restore `.embackup` first (records must exist). `planZipRestore` last-segment id + unique filename/size fallback. `findZipManifestFile` for wrapping-folder zips. **Also rematch `files/` members omitted from the manifest** (`listZipAttachmentMembers`). Picker: zip / x-zip-compressed / octet-stream. |
| Attachment rename moves/copies the file | Rewrite `storage_key` or change the extension | UPDATE `original_filename` only via `applyAttachmentRename` (stem; keep extension). Disk stays `attachments/{uuid}`. Zip rematch is still id-first. |
| Time AM/PM empty / laggy wheel | `withDecay` + `rubberBandEffect` on 2 rows, or `runOnJS` every index | `finiteWheelSnapOffset` + settle-only emit. Hours/minutes keep decay + loop. Do not add a second time-picker library unless this wheel is proven unfixable. |
| Share/Open attachment looks like a bin / UUID | Pass `attachments/{uuid}` (no extension) to Sharing / VIEW | Copy to cache via `copyAttachmentForSystemShare` using `shareHandoffFilename`. Do not rename the stored file. |
| Search: pick A + B then B.1 hides all of A | Global AND on `subcategoryIds` | Per-parent: `categoryIdsNarrowedBySubcategories` + parent map into `matchesTransactionSearch`. Un-narrowed selected categories stay whole. |
| Metro require-cycle WARN | File A imports B and B imports A | Shared types/empty factories in a third file (`homePeriodTypes.ts`). Cycles can leave exports undefined at load. |
| Dev + release both on the phone | Set `app.json` `android.package` to `.dev`, or set `applicationId` inside `buildTypes.release` | Plugin `withAndroidDevVariant.js` only: `defaultConfig` stays `com.wmsgmanager.app`; debug `applicationIdSuffix ".dev"`. AGP 8 rejects `applicationId` on BuildType (`assembleRelease` fails). Kotlin/SMS stay `com.wmsgmanager.app.sms`. Keep `app.json` `android.package` equal to `RELEASE_APPLICATION_ID`. Rebuild + reinstall. |
| Prebuild fails “namespace must stay com.wmsgmanager.app … Got com.wmg” | Move the dev-variant namespace guard back to a dangerous mod | Keep `plugins/withAndroidDevVariant.js` on **withFinalizedMod**. Template copy renames `com.helloworld` to the sanitized app name (`WM$G` → `com.wmg`); only the later `withPackageGradle` restores the release id, and finalised mods run after that. Do not move it back to `withDangerousMod`. |
| `No development build (com.wmsgmanager.app)` after `expo run:android` | Expo CLI reads `defaultConfig.applicationId` (release) after installing the `.dev` APK | `npm run android` → `scripts/run-android-dev.js` (`--app-id` from `androidDevVariantIds.js`). Do not change `app.json` `android.package` to `.dev`. Open **WM$G - Dev**, not the release icon. |
| `Rendered more hooks than during the previous render` after a sheet open | `useState` / `useCallback` / `useMemo` **after** `if (!enterReady) return <SheetEnterShell />` | Every hook runs on every paint, **above** that return. Helpers below it must be plain functions (Budget Linked scroll). |
| Notes Delete lands on a blank editor | `router.back()` after Delete | Index/read both `replace` empty → Edit (doorway only). After Delete: `leave.allowLeaveOnce()` + `leaveAfterMutation(() => router.replace(parent))`. Parent = `/accounts/{id}` or `/cards/trackers/{trackerId}` — not notes index/read. Save still `back()`. |

Full stack map + debt backlog: `AI_LEDGER.md` §6. Ledger↔code inventory: `docs/AI-LEDGER-SYNC-AUDIT.md`.

---

## 4. `features/*` vs core

Use `features/<name>/` **only** for optional/discardable work that must not sprawl into core (example: `features/smsMappings`).

Requirements for any feature folder:

- Own `README.md` with **what it does**, **config knobs**, and **integration points to remove**
- Prefer self-contained domain/application/storage/ui under the feature
- Do **not** move core ledger/accounts/transactions into `features/`

---

## 5. Patterns to copy (gold standards)

| Need | Copy this |
|------|-----------|
| Thin tab/screen | `app/(tabs)/analysis.tsx` + `ui/analysis/*` |
| Simple master Settings list | `ui/masters/SimpleMasterManageScreen` + configs |
| A→Z / drag manage | `useManageSortableList` + `domain/listOrder` |
| Transaction save payload | `ui/components/buildTransactionInput` + storage `createTransaction` / `updateTransaction` |
| Search / link doorway | `buildTransactionSearchHref` + `TransactionSearchActiveChipStrip` (browse + link share one screen) |
| Excel import | `importExport/excel`: **validate (no write) → commit** |
| Credit card status | pure `domain/creditCardStatus.buildCreditCardStatus` |
| Notices / confirm delete | `useNoticeDialog` / `WarningDialog` |

**Gold screen shape:** route loads data via hook/storage → renders shared UI → navigates. Business rules stay in domain/storage.

---

## 6. God files (extra care)

These are large; **read the relevant section fully** or **split without behaviour change**. Do not partial-edit from a guessed middle.

| File | Why dangerous |
|------|----------------|
| `storage/local/transactions.ts` | Thin barrel; impl in `transactionTypes` / `Crud` / `Ledger` / `Search` / `HomeMoney` |
| `ui/components/TransactionForm.tsx` | Shell + state; sections in `TransactionForm*`; options hook + pure seed/patch/derived |
| `storage/local/masterScopeConversion.ts` | Global ↔ account-wise masters |
| `ui/recurring/RecurringTemplateForm.tsx` | Large form |
| `storage/local/db.ts` / `schema.ts` | Migrations & DDL |

If splitting: **same export names** (via barrel), tests green, no product redesign.

Live map: `AI_LEDGER.md` + this file + `docs/IMPLEMENTATION.md`. Do not restore deleted historical audit reports.

---

## 7. Libraries (prefer these; don’t reinvent)

| Concern | Use |
|---------|-----|
| Validation | **Zod** |
| Dates | **date-fns** via `domain/dates` |
| Excel | **ExcelJS** (`importExport/excel`) |
| Zip | **JSZip** |
| Navigation | **Expo Router** |
| Styling | **NativeWind** + **tokens** |
| Lists drag | **react-native-sortables** |
| SQLite | **expo-sqlite** via `storage/local` |

**Stay custom (domain-specific):** money minor units, SMS body parse for this product, credit-card FIFO/status, master scope conversion.

---

## 8. Verify before you claim done

```bash
npm test
npm run typecheck
```

Also:

- [ ] Change is in the **right layer**
- [ ] Reused an **existing primitive** (no parallel button/dialog/list)
- [ ] **Paint / money / SMS** paths not casually rewritten
- [ ] **AI_LEDGER.md** updated if architecture / shared hooks / schema rules changed
- [ ] **IMPLEMENTATION.md** updated if user-visible
- [ ] No drive-by restyle or unrelated refactors
- [ ] No secrets / unrelated git commits

---

## 9. Owner context (for agents)

- Owner gives **natural language** goals only; they cannot review TypeScript line-by-line.
- **Tests + typecheck + IMPLEMENTATION** are the safety belt.
- Prefer **boring consistency** over clever new abstractions.
- When unsure: match a sibling shipped screen and the tables in this file.

---

## 10. Quick “where do I edit?” cheatsheet

| User says… | Start here |
|------------|------------|
| Balance / amount format wrong | `domain/money`, then storage ledger readers |
| Date display / period wrong | `domain/dates` |
| Add field on transaction form | `TransactionForm` + `buildTransactionInput` + Zod/storage |
| Cashback % chips / auto-fill / report popup | `suggestCashbackPercents` + `useCashbackPercentSuggest` + `CashbackRatesReportOverlay` — do not re-sum in the screen |
| New Settings master list | Prefer SimpleMaster pattern |
| SMS not parsing | `domain/sms` + fixtures/tests, then application |
| SMS notification tap opens Home | `ui/sms/smsNotificationTap.ts` + `useSmsNotificationTapOpen` — do not `router.push` from the consume callback |
| SMS notification amount wrong | `plugins/smsLiveNativeSources.js` amount token + `formatSmsTraySummary` — rebuild + reinstall |
| Home / ledger flash stale | paint invalidation / caches — don’t invent new cache |
| Excel import reject | `importExport/excel/validate*` |
| Theme / color | `ui/theme/tokens.ts` + `docs/UI.md` only |
| Optional SMS labels | `features/smsMappings` (off) · payee name/alias fill: `features/smsPayeeAliases` |

---

*Generated from the maintainability audit. If this file and the audit disagree with code, update docs after verifying code.*
