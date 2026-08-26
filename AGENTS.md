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
| 4 | `docs/AI-MAINTAINABILITY-AUDIT.md` | Maintainability findings + backlog |
| 4b | `docs/NEAR-DUPLICATE-LOGIC-AUDIT.md` | Lookalike helpers: true duplicates vs must-stay-separate. **Document only — do not run a merge pass.** |
| 5 | `PRD/PRD.md` | Product intent / future (not always built) |
| 6 | Feature README if present (e.g. `features/smsAutofill/README.md`) | Discard rules + integration points |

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
10. **Schema:** `storage/local/schema.ts` + `SCHEMA_VERSION` are source of truth. Hard DDL/CHECK changes often need **dev DB wipe** (CREATE is source of truth; see schema comments). Bump version + IMPLEMENTATION when schema changes.
11. **SMS:** parse/fingerprint in `domain/sms`; pipeline in `application/sms`; OS in `capture`; chrome in `ui/sms`. Never put bank regex only in a card component.
12. **Prototypes:** `prototype/**` is flow exploration only — **not** production visual source of truth.

### 3.1 AI hazards (wrong move → right move)

| Hazard | Wrong move | Right move |
|--------|------------|------------|
| Stale Home / ledger / Cards | Second cache or skip invalidation | Existing paint caches + `invalidatePaints*` only |
| Wrong balances | Re-sum in a screen | `domain/money` + storage ledger / home APIs |
| Date bugs | `new Date(userString)` product parse | `domain/dates` |
| SMS parse | Regex in a card / route | `domain/sms` → `application/sms` → `capture` |
| SMS amount | Leftmost number in the window, or closest to *any* later `INR` (grabs balance) | **First** currency chip only, then closest number in its ±24 window (`extractAmount.ts`); equal distance → after the helper |
| Live SMS tray after prebuild | Manifest-only `SmsLive*` without Kotlin sources | Plugin must **write** `SmsLiveReceiver` + `SmsLiveTaskService`; `npm run verify:android-sms` |
| Tray still shows Expo logo | Edit `app.json` / plugin only and claim fixed | Icons are **APK resources**. Need small + large drawables + meta-data, then **rebuild + uninstall/reinstall**. Metro reload never changes tray icons. |
| Analysis crash `Cannot find native module 'ExpoScreenOrientation'` | `import` / `require('expo-screen-orientation')` (Metro reports first failed require as fatal; try/catch cannot catch it) | `requireOptionalNativeModule` in `ui/orientation/screenOrientation.ts`. Overlay still opens. |
| Calendar button does not rotate the phone | `app.json` `"orientation": "portrait"` (iOS Info.plist has no landscape) or Metro reload after adding the package | `"orientation": "default"` + lock portrait at launch + lock landscape before the wide view. Then **native rebuild + reinstall**. |
| Manage UI | New Sortable from scratch | `useManageSortableList` / `SimpleMasterManageScreen` |
| Android crash | `Modal` under keyboard scroll | `OverlayHost` / `CenteredOverlay` |
| `Error measuring text field` | Form KASV measuring search TextInput under stack | Descendant-only scroll in `KeyboardAwareScroll`; `Keyboard.dismiss` before link push |
| God-file edit | Mid-file rewrite | Read full module or split with same exports + tests |
| Recurring catch-up third txn | Advance `next_due` only from the row just tapped | `nextDueAfterResolve` + posted dates + idempotent Accept; `createExclusiveActionLock` |
| Filter sheet 2–3s / no animation | Let `useEffect` flip `sheetLayoutReady` after first paint, or fire a short (~120ms) IME fallback that paints the card while the keyboard is still sliding | Decide ready in the same render as `visible` (`sheetLayoutReadyOnOpen`); blur search before open; hold **backdrop + card** until IME hide (fallback = `motionDuration.sheet`); Cancel/Apply via `CenteredOverlay` `footer` |
| SMS tray tap opens Home | `router.push` from listener/consume, or 600ms + cancel on remount | Queue in `smsNotificationTap.ts`; open only from `useSmsNotificationTapOpen` when `inboxReady` |
| `(tabs)` removed natively but not from JS | `router.push` to a tab (`/budget`, `/(tabs)/cards`) from another tab | `navigateToTab` (`ui/navigation/navigateToTab.ts`). Do not push a second tabs shell. `(tabs)` on the root stack keeps `gestureEnabled: false`. |
| Attachments zip “no matching records” after full restore | Exact UUID only; `zip.file('manifest.json')` at zip root; `application/zip` picker only | Restore `.embackup` first (records must exist). `planZipRestore` last-segment id + unique filename/size fallback. `findZipManifestFile` for wrapping-folder zips. Picker: zip / x-zip-compressed / octet-stream. |
| Attachment rename moves/copies the file | Rewrite `storage_key` or change the extension | UPDATE `original_filename` only via `applyAttachmentRename` (stem; keep extension). Disk stays `attachments/{uuid}`. Zip rematch is still id-first. |
| Time AM/PM empty / laggy wheel | `withDecay` + `rubberBandEffect` on 2 rows, or `runOnJS` every index | `finiteWheelSnapOffset` + settle-only emit. Hours/minutes keep decay + loop. Do not add a second time-picker library unless this wheel is proven unfixable. |
| Share/Open attachment looks like a bin / UUID | Pass `attachments/{uuid}` (no extension) to Sharing / VIEW | Copy to cache via `copyAttachmentForSystemShare` using `shareHandoffFilename`. Do not rename the stored file. |
| Search: pick A + B then B.1 hides all of A | Global AND on `subcategoryIds` | Per-parent: `categoryIdsNarrowedBySubcategories` + parent map into `matchesTransactionSearch`. Un-narrowed selected categories stay whole. |
| Metro require-cycle WARN | File A imports B and B imports A | Shared types/empty factories in a third file (`homePeriodTypes.ts`). Cycles can leave exports undefined at load. |
| Dev + release both on the phone | Set `app.json` `android.package` to `.dev`, or set `applicationId` inside `buildTypes.release` | Plugin `withAndroidDevVariant.js` only: `defaultConfig` stays `com.expensemanager.app`; debug `applicationIdSuffix ".dev"`. AGP 8 rejects `applicationId` on BuildType (`assembleRelease` fails). Kotlin/SMS stay `com.expensemanager.app.sms`. Rebuild + reinstall. |
| `No development build (com.expensemanager.app)` after `expo run:android` | Expo CLI reads `defaultConfig.applicationId` (release) after installing the `.dev` APK | `npm run android` → `scripts/run-android-dev.js` (`--app-id` from `androidDevVariantIds.js`). Do not change `app.json` `android.package`. Open **WM$G - Dev**, not the release icon. |
| `Rendered more hooks than during the previous render` after a sheet open | `useState` / `useCallback` / `useMemo` **after** `if (!enterReady) return <SheetEnterShell />` | Every hook runs on every paint, **above** that return. Helpers below it must be plain functions (Budget Linked scroll). |

Full stack map + debt backlog: `AI_LEDGER.md` §6. Ledger↔code inventory: `docs/AI-LEDGER-SYNC-AUDIT.md`. Fix plan: `docs/superpowers/plans/2026-08-09-clean-maintainable-fixes.md`.

---

## 4. `features/*` vs core

Use `features/<name>/` **only** for optional/discardable work that must not sprawl into core (example: `features/smsAutofill`).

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

Maintainability backlog and evidence: `docs/AI-MAINTAINABILITY-AUDIT.md`.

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
| New Settings master list | Prefer SimpleMaster pattern |
| SMS not parsing | `domain/sms` + fixtures/tests, then application |
| SMS notification tap opens Home | `ui/sms/smsNotificationTap.ts` + `useSmsNotificationTapOpen` — do not `router.push` from the consume callback |
| Home / ledger flash stale | paint invalidation / caches — don’t invent new cache |
| Excel import reject | `importExport/excel/validate*` |
| Theme / color | `ui/theme/tokens.ts` + `docs/UI.md` only |
| Optional AI-ish SMS labels | `features/smsAutofill` |

---

*Generated from the maintainability audit. If this file and the audit disagree with code, update docs after verifying code.*
