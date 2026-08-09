# Expense Manager — As-Built Implementation Inventory

**Purpose:** Describe what the app **actually does today** — screens, controls, options, edge cases, architecture seams, and gaps.  
**Not this file:** Product intent and future rules live in `PRD/PRD.md`. When they disagree, **code wins for “what ships now”**; **PRD wins for “what we still need to build.”**

| Meta | Value |
|------|--------|
| **Document type** | Implementation inventory (as-built) |
| **App name (UI)** | `Expense Manager` (`ui/branding.ts` → `APP_NAME`) |
| **Stack** | Expo ~57 (RN) · TypeScript · Expo Router · NativeWind · expo-sqlite · Manrope · Zod · date-fns |
| **Data path today** | **Offline SQLite only** (Offline/Online picker **hidden**; first launch auto-selects Offline; onboarding code retained for later Online) |
| **Schema** | `SCHEMA_VERSION = 26` (`storage/local/schema.ts`) — through v26: … v25 `categories.is_investment`; **v26** `user_profile.card_payment_reminder_*` (Android daily tray). Dev: wipe local DB for hard CHECK/DDL changes when CREATE is source of truth (see schema comments for which versions ALTER). |
| **Last inventory** | 2026-08-08 (schema **26**; Android daily card payment reminder on Account types) |
| **Related** | Requirements: `PRD/PRD.md` · **UI/UX theme:** [`docs/UI.md`](UI.md) · tokens: `ui/theme/tokens.ts` · Agent rules: [`AGENTS.md`](../AGENTS.md) · Maintainability: [`docs/AI-MAINTAINABILITY-AUDIT.md`](AI-MAINTAINABILITY-AUDIT.md) · Depth: §6.4 · Legacy pointer: `prototype/ui-screens/UI_DECISIONS.md` |
| **PRD policy** | **`PRD/PRD.md` §0.1** — this file is the **only** as-built inventory; **must be updated** whenever user-visible behaviour ships. Feature is not done without that update. |

---

## 0. One file policy (locked)

**Keep a single `docs/IMPLEMENTATION.md`.** Do not split into multiple implementation docs without explicit owner approval (`PRD` §0 / §19.3).

Do **not** duplicate PRD product rules here. Link to PRD section numbers for “why / target.”

---

## 1. Status matrix (PRD area → as-built)

Legend: **Shipped** = usable in app · **Partial** = UI or domain only · **Stub** = placeholder / alert · **Not built**

| PRD area | Status | Notes |
|----------|--------|--------|
| App shell, dark theme, Manrope | **Shipped** | Tokens in `ui/theme/tokens.ts` (`moneyFlow`, soft footers, section accents); `Screen` subtle vertical canvas gradient |
| Card gradient chrome | **Shipped** | `expo-linear-gradient` + `GradientSurface` / `cardGradients` — user navy diagonal; system slate; Settings groups + manage rows + AccountCard |
| Offline / Online **choice** | **Hidden** | First launch auto-saves Offline (`SHOW_DATA_MODE_ONBOARDING=false`). `/onboarding` UI kept for later; deep link redirects to tabs. Online not cloud-wired. |
| Accounts CRUD + opening + as-of | **Shipped** | Delete = two-step WarningDialog |
| Account types CRUD + card flag | **Shipped** | System types cannot delete |
| List order A→Z / Z→A / drag | **Shipped** | Accounts, types, all master lists (subs within parent). **A→Z = same path as drag:** domain plan → paint immediately → dense `reorder` (not a separate “wait on DB then re-list” path) |
| Display date / amount formats | **Shipped** | Detail screens; auto-save on tap; load failure + Retry; save rolls back |
| Settings IA (groups → tiles) | **Shipped** | Data (blue) / Display (orange) / Masters (green) / **Intelligence** (purple) / **Security** (pink). Intelligence: **Recurring** + **SMS Helper** (Android). Security: **App PIN**. Backup & Restore under Data. |
| Masters: categories + subs | **Shipped** | Global **or Account-wise** (scope switch); Others protected; **emoji** icons; subs **grouped by parent**; expense categories can mark **Investment** (`is_investment`, reporting only) |
| Masters: modes / tags / payees | **Shipped** | Global **or Account-wise**; modes/payees emoji; tags name-only (**UI `#` prefix**, DB bare name); empty tags/payees until user adds |
| Masters: cashback rates | **Shipped** | Global **or Account-wise**; `percent_bp` identity; starters 1–5%; txs store number not FK; chips + free type on form; live cashback ₹ |
| Unified emoji icons | **Shipped** | Pure normalize in `domain/masters` (`normalizeMasterEmoji`); picker presets in `ui/emoji/masterEmoji`; **storage write** via `normalizeMasterIcon` → domain |
| Shared manage-list chrome | **Shipped** | `ManageListToolbar`, `ManageSortableList` (gradient rows: custom vs system), `useManageSortableList` (inject `getSortKey` / optional partition + `reorder`), `useReorderWriteChain`, `MasterEditorModal`, `SimpleMasterManageScreen` (tags/payees/modes/cashback rates) |
| Starter seeds | **Shipped** | Categories + payment modes (emoji) + cashback rates 1–5% + system Others/types |
| Home overview + account cards | **Shipped** | Period dropdown + `<>` steppers; period-flow **2×2** single-line EXP · INV / INC · TRF (shared reporting SSOT); period remembered on profile |
| Transaction list kind tag | **Shipped** | Shared ledger card kind line shows **Investment** (orange) for expense + investment-category flag; stored type remains expense; Global / account ledger / search / analysis drill use the same card |
| Transactions tab (global recent) | **Shipped** | Tab **Home · Transactions · Analysis · Cards · Settings**; ledger-style rows with account context |
| Analysis tab (reports hub) | **Shipped** | Hub overview + report gallery; stack routes `/analysis/report/[reportId]`, `/analysis/all-categories`, `/analysis/account/[accountId]`; pure aggregation in `domain/analysis` + `ui/analysis/*`; flow chip **Expense · Investment · Income · Transfer** on hub + flow reports; dedicated **Investments** gallery tile — category matrix (investment-flagged cats only) + **Inflow / Outflow** KPI + view pills (outflows · inflows · net) |
| Cards tab (credit-card status) | **Shipped** | Viz-only hub + statement detail; pure domain `buildCreditCardStatus`; open + 12 closed; FIFO/CF; incomplete badge; archive collapsed |
| Currency + FY settings | **Shipped** | Editable currency symbol/code; FY start month (drives Current financial year) |
| Home / global search entry | **Shipped** | Full-screen `/transactions/search` — fuzzy notes+T-id + full filter sheet |
| Amount calculator screen | **Shipped** | Tap any `AmountField` → full-screen calc (+ − × ÷, ±, tick/cross); domain-safe eval |
| Transactions / transfers / ledger | **Shipped** | Offline CRUD; T-ids; per-account ledger (By month + Recent); dual-account transfers; `status=sms` + `sms_body` on SMS save |
| SMS Helper (Android) | **Shipped** | `PRD/PRD.md` §29 — §5.20; three sync paths; live `expo-notifications`; inbox ↻ dialog; Settings header **OS permissions** popup (SMS read · Notifications · Battery unrestricted) |
| SMS autofill (learn labels) | **Shipped** | Discardable `features/smsAutofill` — learns category/subcategory/payee from SMS-linked saves; Settings → SMS Helper toggles + relearn/clear; **included in full backup** (settings + observations). See feature README. |
| Recurring | **Shipped** | `domain/recurring` schedule + candidates; Settings → Intelligence → Recurring CRUD/pause/stop; catch-up full-screen **`/recurring-catch-up`** (Accept/Edit/Cancel, Accept all/Cancel all, Close=defer); posts `status=recurring` + template id; freemium stub (ticket 12). No “from existing tx” in Phase A. |
| Excel import/export | **Shipped** | Hub: Import transactions · **Import masters** · Export; import-only template (no Accounts / no export-only cols); Transactions import; masters create-missing; export §14.4.1 + Include masters (**Accounts** export-only + six masters). Categories masters include **Investment** Yes/No (income + Yes fails validation). **PRD:** §14. Name: **Expense Manager** only. |
| Master Global/Account-wise scope | **Shipped** | Settings → **Master scope** (**five** toggles: categories & subcategories share one). Conversions clone/merge + re-point FKs (cashback no tx rewrite). **Option A:** Account-wise manage = tile → choose account → list; form resolves by §12.8 owner account; gears deep-link with `accountId` when known |
| Full app backup / restore | **Shipped** | `.embackup` create/share + restore replace; metadata only for attachment files (bytes via Attachments zip) |
| Transaction file attachments | **Shipped** | Form strip + fullscreen + detail + missing state; zip backup/restore; All attachments index — `PRD/PRD.md` §30 |
| Account notes pad | **Shipped** | One pad/account; Settings + months-hub entry; read→edit; attachments DRY with txn caps; ticket **19** |
| Online auth + sync | **Not built** | Mode flag only |
| Freemium / PIN | **Partial** | **App PIN shipped (12A)**. Freemium create limits = stubs; real paywall in ticket **12** |
| Transaction search + filters | **Shipped** | Shared host: Home, Transactions tab, account ledger (account pre-selected), form link picker |
| Unsaved leave guard | **Shipped** | Dirty forms prompt stay / discard before back navigate |

---

## 2. Navigation map

```
/  (index)
├── mode == null  → /onboarding
└── mode set      → /(tabs)

/(tabs)
├── index          Home (Overview)
├── transactions   Global recent transactions
├── analysis       Analysis hub (overview + report gallery)
├── cards          Credit-card status hub (viz-only)
├── settings       Settings root
└── accounts       (legacy redirect) → /settings/accounts

/analysis
├── report/[reportId]     Named analysis report body
├── all-categories        Full category list
└── account/[accountId]   Per-account analysis drill-down

/cards
└── [accountId]    Statement cycles for one credit card (stack detail)
    └── statement/[closeIso]   One closed (or open) cycle detail

/accounts
├── new            New account
├── [id]/edit      Edit account
└── [id]/ledger    Account ledger (By month list / month detail / Recent 100+Load more)

/transactions
├── new            New transaction (?accountId= / ?smsFingerprint=)
├── search         Full-screen search + filter sheet (?accountId= / mode=link)
├── [id]/index     Transaction detail (read)
└── [id]/edit      Edit / delete transaction

/settings/*
├── currency · date-format · amount-format · financial-year
├── backup-restore              Excel + Full backup + Attachments cards
├── excel                       Template · Import tx · Import masters · Export
├── excel-import                Transactions import wizard
├── excel-import-masters        Masters import wizard
├── excel-export                Export summary → share
├── full-backup · full-backup-create · full-backup-restore
├── attachments-backup · attachments-restore · attachments-all
├── accounts · account-types · categories · subcategories
├── payment-modes · tags · payees · cashback-rates
├── master-scope                (five Global/Account-wise switches; cat+sub paired)
├── recurring · recurring-detail · recurring-new · recurring-edit
├── sms-helper                  (Android) SMS Helper + OS permissions header
└── app-pin                     App PIN (set / change / turn off)

/recurring-catch-up        Full-screen modal — catch-up review (app open)

/sms-inbox                 SMS candidate inbox (?accountId= for account scope)
```

**App PIN:** `PinLockProvider` wraps the app (root layout). Full-screen lock Modal when `pin_hash` set and session locked.  
**SMS entry points:** Home header `SmsHeaderIconButton` → `/sms-inbox`; account ledger header → `/sms-inbox?accountId=`; Settings → Intelligence → SMS Helper (`/settings/sms-helper`). `SmsProvider` wraps root layout (`app/_layout.tsx`).  
**SMS autofill settings:** inside SMS Helper screen (`features/smsAutofill` UI section).

**Tab bar (visible):** **Home · Transactions · Analysis · Cards · Settings**.  
**Deep link legacy:** Tab `accounts` redirects to Settings → Accounts.

### 2.1 Recurring (ticket 10) — as-built

| Surface | Behavior |
|---------|----------|
| **Settings → Intelligence → Recurring** | Only Phase A path to create/edit/pause/stop templates (purple accent) |
| **Template form** | Income / expense / transfer; patterns daily, weekly once/multi, monthly once (day 31 → last day), annually; start required; end optional; Active toggle (pause); amount calculator + category-scoped subs |
| **Posted occurrences** | Normal ledger rows: `status=recurring`, `recurring_template_id`, T-ids, balances |
| **Catch-up** | Full-screen route **`/recurring-catch-up`** (also linked from Home / Recurring list). Cap **24 per template**. Scheduled dates. Never silent post. |
| **Modal actions** | Accept / Edit / Cancel per row; Accept all / Cancel all; Close = defer (no write). Cancel persists via `next_due` + `skip_dates`. Edit → transaction form prefill → Save creates. |
| **Instance vs template** | Ledger edit = instance only. Template edit = future only (does not rewrite past posts). |
| **Freemium** | `getTransactionCreateAllowance` stub (`remaining: null`); Accept/Save path ready for ticket 12 |

---

## 3. Architecture as-built (deep modules)

Vocabulary matches **PRD §6.4** (module / interface / seam / depth).

### 3.1 Layer diagram

```
┌─────────────────────────────────────────────────────────┐
│  app/**  (thin screens — composition only)              │
├─────────────────────────────────────────────────────────┤
│  ui/**  (chrome, forms, hooks; feature UI folders)      │
│  features/*  (optional discardable; e.g. smsAutofill)   │
├─────────────────────────────────────────────────────────┤
│  application/*  (SMS pipeline orchestration)            │
│  importExport/*  (excel, full backup, attachments zip)  │
│  domain/*  (pure: money, dates, SMS, analysis, …)       │
├─────────────────────────────────────────────────────────┤
│  storage/local  (SQLite CRUD, seeds, cascades, reorder) │
│  storage/mode   (AsyncStorage onboarding gate + context)│
│  capture/*      (Android SMS OS I/O only)               │
└─────────────────────────────────────────────────────────┘
```

### 3.2 Deep modules (test at the interface)

| Module | Public interface (callers learn) | Implementation depth |
|--------|----------------------------------|----------------------|
| `domain/money` | minor units, amount formats, **running balance**, **calculator eval**, `currentBalanceMinor`, `accountBalanceDisplayMinor`, `formatMoneyMinor` | Signed deltas §9.3; card display flip for Home/list; left-to-right calc; grouping |
| `domain/dates` | ISO ↔ display, statement period, payment grace, **statement windows** (`buildStatementWindows`) | Civil calendar, clamp, open-through-close-day |
| `domain/creditCardStatus` | `buildCreditCardStatus(account, txs, today)` → hub + cycles | FIFO/CF/open-no-pay; no SQLite/React |
| `domain/analysis` | Period windows + aggregation for Analysis hub/reports | Pure; no SQLite/React |
| `ui/analysis/*` + `useAnalysis` | Hub chrome, report gallery, report bodies | Thin UI over domain aggregation |
| `features/smsAutofill` | Learn category/sub/payee from SMS saves; high-confidence prefill | Discardable vertical slice; knobs in `config.ts` — see feature README |
| `domain/listOrder` | dense assign, `planAlphabeticalListOrder` (flat + partitioned), next order | Pure list math — single A→Z plan for UI + storage |
| `domain/masters` | Others guards, subcategory↔category match, **scope** (owner account, filter, merge identity, warnings) | Invariants only — no SQL |
| `storage/local/*` entities | `list/create/update/delete/reorder` + impact counts; optional `accountId` / `allAccounts`; thin `sort*Alphabetically` = plan + reorder (tests / API) | Zod at write, uniques, cascades, dense sort SQL |
| `storage/local/masterScope` + `masterScopeConversion` | six scope rows in DB; **five** product switches (category+subcategory always convert together); Global↔Account-wise clone/merge + FK re-point (cashback rows only); scope value `account_wise` | Transactional convert; no silent partial |
| `storage/local/simpleMasters` | shared list/get/create/update/reorder (+ thin A→Z via domain plan) for tags · payees · payment modes | Entity modules keep delete cascades + messages |
| `storage/local/normalizeMasterIcon` | one grapheme or null at write | Calls `domain/masters.normalizeMasterEmoji` (no UI import) |
| `storage/local/dbWrite` | `runDbWrite`, `withDbTransaction` | Serial write queue; safe txn rollback |
| `storage/local/denseSortUpdate` | `buildDenseSortOrderUpdate` | Whitelisted tables |
| `storage/local/sqliteErrors` | `isUniqueConstraintError` (tight UNIQUE/PK only) | FK/CHECK/bare “constraint” are not “name exists” |
| `ui/hooks/useManageSortableList` | inject `fetchRows` + `reorder` + `getSortKey` (+ optional `getSortPartition`) | Focus load; A→Z = plan → paint → dense `reorder` (same writes as drag); `useReorderWriteChain` for drag |
| `ui/hooks/useReorderWriteChain` | serial reorder writes ± latest-wins coalesce | Flat lists coalesce; multi-group lists do not |
| `domain/masters` emoji | `normalizeMasterEmoji` / `resolveMasterEmoji` / legacy map | Pure; grapheme via `domain/text/firstGrapheme` |
| `ui/emoji/masterEmoji` | `MASTER_EMOJI_PICKER` + re-exports domain normalize | UI picker only; no storage→UI edge |
| `ui/masters/SimpleMasterManageScreen` | config-driven tags/payees/modes manage | List + toolbar + editor + delete WarningDialog |
| `ui/components/MasterEditorModal` | name + optional emoji + footer + children | CenteredOverlay shell |
| `ui/components/ManageSortableList` | body render + drag | sortables grid; embedded mode for subs |
| `ui/components/AccountForm` + `buildAccountInput` | form values → validated `AccountInput` | Card field visibility, Zod-ready payload |
| `storage/local/transactions` | create/update/delete, T-id seq, tags join, `getAccountLedger`, `listAllTransactions`, `listAccountCurrentBalances`, `listHomeAccountMoneyData`; status includes `excel_import` | Type matrix Zod; domain balances on read; Home one-pass money load |
| `importExport/excel` | `validateImport` (no writes), `commitImport` (txn + `excel_import` status), `buildExportWorkbook` / `buildExportFileName`, template | ExcelJS + Zod; masters by name; freemium stub |
| `domain/recurring` | Pattern next-due (date-fns), catch-up candidate list (cap 24), template validation | Pure; fixed “today” in tests |
| `storage/local/recurringTemplates` | Template CRUD, pause/stop, accept/cancel catch-up, `skip_dates` | Reuses `createTransaction` with `status=recurring` |
| `domain/sms` | Keyword gate, parse, fingerprint, duplicate flag, full-rescan window selection | Pure; no I/O |
| `domain/pin` | 4-digit PIN format check | Pure |
| `storage/local/pin` + `wipeLocalData` | Hash/verify PIN (`expo-crypto`); forgot wipe + reseed | UI |
| `ui/pin` | `PinKeypad`, `PinLockProvider` (AppState lock Modal) | Rules |
| `domain/attachments` | Caps, preview kind, freemium mutate, missing, sort/aggregates, zip plan, draft helpers, fullscreen chrome | Pure |
| `storage/local/attachments` + `attachmentFiles` + `commitAttachmentDraft` | CRUD, temp/permanent files, idempotent commit, cascade purge | Local-only |
| `importExport/attachments` | Zip export/import (JSZip + Zod); calls `planZipRestore` | Thin I/O |
| `ui/attachments/*` | Form section, strip, fullscreen (`@likashefqet/react-native-image-zoom`), pick/compress, share/open | Thin UI |
| `application/sms` | `rebuildPendingInbox`, catch-up, full rescan, live `processLiveSms` | Orchestrates capture + storage + domain |
| `storage/local/smsHelper.ts` | SMS settings, fingerprints, `sms_sync_state` | SQLite |
| `capture/android/*` | Inbox read, live listener, enrich, permissions | No business rules |
| `ui/sms/SmsProvider` | Candidates state, foreground catch-up, live listener, permission ask | Wraps app in `_layout` |
| `ui/sms/notifications.ts` | System tray posts + tap → Add form | `expo-notifications` |
| `ui/components/TransactionForm` + `buildTransactionInput` | form draft → `TransactionInput` | Type tint, sub filter, dynamic payee label |
| `ui/components/AmountCalculator` | keypad shell only | Calls domain reducers; tick commits / cross discards |
| `ui/components/MultiSelectPillRow` | tags multi-select | Compact +Choose pill on pill strip + chips (no typing); sort_order; sheet |

### 3.3 Thin modules (keep thin)

| Module | Role |
|--------|------|
| `app/**` routes | Load data, wire storage, render shared components |
| `storage/mode` | Mode flag + `userId` context until Online adapter exists |

### 3.4 Internal seams (do not import from screens)

- `dbWrite.ts`, `denseSortUpdate.ts`, `sqliteErrors.ts`, raw `schema.ts` DDL  
- Prefer `storage/local` barrel (`index.ts`) from UI

### 3.5 Design debts (as-built)

| Debt | What you see |
|------|----------------|
| Dual mode storage | AsyncStorage `em:data_mode` + profile `data_mode`; restore now syncs the gate (forces Offline while picker hidden) |
| Online mode label | Picker **hidden**; onboarding code retained. Online still not cloud-wired |
| Period stats | **Done (08)** — real I/E/T per account for selected window |
| Link to another transaction / reconcile | **Done (07 + 08a)** — form uses full-screen search; reconcile toggle; detail reverse list |
| Home period | **Done (08)** — persisted `home_period_*` + anchor; all modes incl. all time |
| Search filters (08a) | **Done** — fuzzy notes+T-id; filter sheet; link both sides; reco chips; ledger pre-select |

### 3.6 Next deepenings (ticket-aligned)

| Ticket | Deepen |
|--------|--------|
| 04a–04d | **Done** — icon write boundary, simple-master storage DRY, shared manage UI, subs reorder chain, unique-error honesty, format load/save |
| 05 | **Done** — running balance, calculator, transactions CRUD, ledger UI |
| 06 | Scope conversion in domain + storage (not screens) |
| 08 | **Done** — period memory, real I/E/T, Transactions tab, currency/FY |
| 08a | Full search filter sheet + shared host polish |
| 09 | **Done** — `importExport/excel` validate / commit / export seams |
| 10 | **Done** — `domain/recurring` + Settings Intelligence + catch-up modal |
| 11 | `storage/cloud` + real mode adapter (two adapters → real seam) |
| 12 | `domain/freemium` (Excel stub already calls `getImportCreateAllowance`) |

---

## 4. Shared chrome (every surface)

**Full color / type / component style guide (synced from shipped code):** [`docs/UI.md`](UI.md).  
Section 4 below is the short inventory of shared primitives; prefer `docs/UI.md` when implementing new screens.

### 4.0 Subtext + title above it (app-wide)

| Role | Token | Spec |
|------|--------|------|
| **Subtext** (secondary line) | `textStyles.subtext` | regular · **12** (`sm`) · `textSoft` |
| **Title above subtext** | `textStyles.titleAboveSubtext` | semibold · **15** (`body` = subtext **+ 3**) · `textPrimary` |

Examples: category name + “3 subcategories”; date format option **DD-MM-YYYY** + **Example: …**.  
**Shipped on:** manage lists (`ManageRowTitle`), Settings rows, Display format picker, account list titles, account-type rows, ledger cards, Home period sheet rows. Prefer tokens or `<TitleAboveSubtext>` / `<Subtext>` — do not invent a third pair.

### 4.1 App chrome

| Element | Implementation |
|---------|----------------|
| Font | Manrope 400–800 |
| Canvas | `#000814` base + subtle vertical gradient (`screenCanvasGradient` on `Screen`) |
| List / account cards | `GradientSurface` — `custom` (navy diagonal + blue edge) vs `system` (slate); tokens `cardGradients` |
| Header on tabs | `AppHeader`: eyebrow `APP_NAME` + screen title |
| Stack screens | Native stack header; title = screen name; back |
| Bottom tabs | Floating pill `FloatingTabBar`; **Home · Transactions · Analysis · Cards · Settings**; scroll content pads via `useTabBarScrollPadding` |
| Extra bottom pad | `layout.extraBottomPadding` + safe-area math in tab bar / `FormFooter` |
| Form CRUD footer | Segmented `FormFooter` dock (Cancel · Delete · Save) — soft wells; see `formFooterStyles` |
| Style guide | **`docs/UI.md`** — colors, type scale, Settings accents, field chrome, do/don’t |

### 4.2 Buttons (`Button`)

| Variant | Meaning | Visual |
|---------|---------|--------|
| `primary` | Main CTA | Solid blue + white label |
| `success` | Save / confirm | Soft green well + green label |
| `warning` | Cancel / dismiss | Soft amber well + amber label |
| `danger` | Delete | Soft rose well + rose label |
| `secondary` / `ghost` | Lower emphasis | Outline / transparent |

Height locked to **48** (`BUTTON_HEIGHT`). Form fields remain **52** (`space[52]`).

### 4.3 WarningDialog + notices

One dialog system for confirms and notices (same card chrome / tone bar) on **`CenteredOverlay`**:

| Mode | Use | Actions |
|------|-----|---------|
| **confirm** (default) | Quantified deletes (account, type, category, mode, tag, payee, subcategory) | Cancel + Confirm |
| **notice** | Validation / save failures (“Name required”, “already exists”, …) | Single OK |

Hook: `useNoticeDialog` — `showNotice` / `showError` + ready-to-render `noticeDialog`. Prefer this over system `Alert.alert` for in-app chrome.

### 4.4 Manage-list pattern (shared)

Used by: Accounts (settings), Account types, Categories, Payment modes, Tags, Payees, Cashback rates.  
**Tags / payees / payment modes / cashback rates** use one config-driven screen (`SimpleMasterManageScreen` + per-entity config).  
Subcategories reuse the **same row chrome + reorder write chain** inside **category group boxes** (`ManageSortableList` `embedded` + `compact` + `useReorderWriteChain`).

| Control | Behavior |
|---------|----------|
| **Sort: A→Z** | **One-shot** dense rewrite (not a sticky alphabet mode). **App-wide path:** `planAlphabeticalListOrder` (pure) → **paint list immediately** → persist via same dense `reorder` UPDATE as drag. UI does **not** wait on cold SQLite to show the new order. Fail → error + reload storage truth. |
| **Sort: Z→A** | Same, reverse |
| **+ Add** | Opens create modal / navigates to new form |
| **Drag ☰** | `react-native-sortables`; on drop → optimistic paint → `useReorderWriteChain` → dense `sort_order` UPDATE only |
| **Tap row body** | Edit (modal or stack form) |
| **›** | Visual “open” affordance (with drag handle top-right) |

#### A→Z path (canonical — all manage lists)

| Step | Owner | Notes |
|------|--------|--------|
| 1. Plan | `domain/listOrder.planAlphabeticalListOrder` | Sort key + optional **partition** (category kind, subcategory parent). Returns display rows + `orderedIdGroups`. |
| 2. Paint | UI state | Instant; never blocked on disk |
| 3. Persist | `reorder*` / `buildDenseSortOrderUpdate` | One dense UPDATE per id group (same SQL as drag) |

| List | Sort key | Partition (when) |
|------|----------|------------------|
| Accounts, account types, tags, payees, modes | Name | None (flat) |
| Cashback rates | Zero-padded `percent_bp` (numeric low→high) | None |
| Categories | Name | **`kind`** when filter is **All** (expense/income keep independent `sort_order`); none when filtered to one kind |
| Subcategories | Name | **`category_id`** (each parent box independently) |

Shared pieces: `ManageListToolbar`, `ManageSortableList`, `useManageSortableList`, `useReorderWriteChain`, `manageListStyles`, `SimpleMasterManageScreen`, `domain/listOrder`.

### 4.5 Master editor modal

`MasterEditorModal` on `CenteredOverlay`: name field + optional **`EmojiIconField`** + optional extra children + footer Cancel · Delete (optional) · Save. **Static column** inside the card.

### 4.5a Soft keyboard + clamped popups

| Surface | Mechanism |
|---------|-----------|
| **Centered popups** | `CenteredOverlay` → `OverlayPortal` → app-root host; card **centered** in free space; Android keyboard → bottom inset so card re-centers **once** above keyboard. Card **maxHeight = free band**; **inner ScrollView** when content is taller. |
| **Full-screen calculator** | `AmountCalculator` → same `OverlayPortal` (never under KASV fiber) |
| Account create/edit | `AccountForm` → `KeyboardAwareScroll` (library; sticky footer outside); amounts open calculator |
| Transaction create/edit | `TransactionForm` → same keyboard-aware + calculator path |
| `Screen` with `scroll` | `KeyboardAwareScroll` |
| Custom field-lift hooks | **None** |

#### Fabric Android invariant (do not regress)

`addViewAt` / “child already has a parent” happens when Fabric reparents under clipping scroll or during stack detach.

| Rule | Implementation |
|------|----------------|
| **All `Modal`s portal to app root** | `OverlayHostProvider` in `app/_layout.tsx`; `OverlayPortal` in `CenteredOverlay` + `AmountCalculator` |
| **Never nest Modal under KASV/list scroll** | Enforced by portal; call-site nesting is a no-op for native parent |
| **No setState on a leaving screen after write** | `leaveAfterMutation(() => router.back())` — success path only |
| **Close overlay before navigate/list rewrite races** | Masters: `await load()` then `setEditor(null)`; `afterOverlayClosed` for modal→push |
| **No `removeClippedSubviews` on app scroll** | Forced `false` on `KeyboardAwareScroll`, manage lists, sheets |

- Do **not** wrap the centered card in library auto-scroll on the overlay — that scrolls **per field** and fights centering.
- Android: `softwareKeyboardLayoutMode: "resize"` in `app.json`.

### 4.6 Form fields (shared)

| Component | Behavior |
|-----------|----------|
| `TextField` | Dark inset, label + optional helper |
| `AmountField` | Tap opens **`AmountCalculator`** (not system keyboard); shows currency + value; profile format on commit |
| `AmountCalculator` | Full-screen keypad: digits, `.`, + − × ÷, ±, C, ⌫, =; **green ✓** commits; **red ✕** discards; ÷0 blocks confirm |
| `MultiSelectPillRow` | Tags: compact +Choose pill + chips on strip + sheet (order = `sort_order`; no typing) |
| `DateField` | Type date in display format **or** open calendar sheet; storage always ISO; optional weekday in display |
| `SelectField` | Bottom sheet single-select; optional **None**; search when many; badges (e.g. CC ✓); optional **section headers** (`sectionHeader` on options — e.g. account type). Headers hidden while searching (flat matches) |
| `Toggle` | Animated on/off (soft blue track when on) |
| `EmojiIconField` | One grapheme; well preview; red ×; 30 quick picks; normalize via `normalizeMasterEmoji` |

### 4.7 DateField calendar sheet (detail)

| Action | Result |
|--------|--------|
| Cancel | Close; field unchanged |
| Today | Jump grid to current month only (does **not** commit) |
| Tap a day | Commit ISO to field + close |
| Type + blur/parse | Validates against profile date format |

Library: `react-native-ui-datepicker`.

### 4.8 Emoji icons (unified)

| Surface | Storage | Empty display |
|---------|---------|---------------|
| Account | `accounts.icon` | Type default via `resolveAccountEmoji` |
| Category / subcategory / payment mode / payee | `*.icon` | No glyph / empty well |
| Tag | — | Name only (no icon column) |

**Write boundary:** create/update paths call `normalizeMasterIcon` (→ `normalizeMasterEmoji`) so SQLite stores at most **one grapheme** or null. Multi-emoji paste and legacy Ionicons keys (e.g. `card-outline`) are reduced before insert/update — not only in Settings UI. New seeds use emoji only.

---

## 5. Screen inventory

### 5.1 Boot / Index — `/`

| Case | Behavior |
|------|----------|
| Loading mode | Spinner |
| No mode chosen + picker **enabled** | Redirect → `/onboarding` |
| No mode chosen + picker **hidden** | Bootstrap auto-saves Offline (spinner until mode set) → `/(tabs)` |
| Mode set | Redirect → `/(tabs)` |

---

### 5.2 Onboarding — `/onboarding`

**Current product:** `SHOW_DATA_MODE_ONBOARDING = false` in `storage/mode/dataModeFlags.ts`. First launch auto-persists Offline in `DataModeProvider`; `/onboarding` redirects to tabs (UI code kept for later Online).  
**When shown (flag true):** First launch only (`data_mode` null in AsyncStorage key `em:data_mode`).  
**If mode already set:** Redirect to tabs (no re-onboarding).

#### Options

| Option | Title | What user is told | What actually happens |
|--------|-------|-------------------|------------------------|
| `offline` | Offline | Data on phone; full features without account | Mode saved; app continues offline SQLite path |
| `online` | Online | Cloud + sign-in; view-only offline after sync | Mode saved as `online`; **no auth, no cloud, no view-only banner yet** — behaves like local SQLite for now. Note on card: account setup later |

#### Controls

| Control | Rules |
|---------|--------|
| Mode cards | Radio-style; one selection required |
| **Continue** | Disabled until selection; loading while save; on success → `/(tabs)` |
| Save failure | Notice dialog with error |

#### Edge cases

- Invalid stored mode value is cleared → treated as not onboarded (or auto-Offline when picker hidden).
- Save verifies write (read-back) or throws.
- Full backup restore syncs AsyncStorage `em:data_mode` to Offline while picker is hidden (and coerces profile `data_mode`).

---

### 5.3 Home (Overview) — `/(tabs)/index`

**Header:** Overview + search icon.

#### Search icon

| Case | Behavior |
|------|----------|
| Tap | → `/transactions/search` full-screen host (notes + T-id; filter sheet → **08a**) |

#### Period control (`HomePeriodControl`)

Mode **dropdown** (SelectField-style sheet) + **`<` · window label · `>`** steppers. Closed control is one **full-width** field band (`fieldStyles.shell`) with plain calendar icon + active window label + chevron on a **single row**; centre band (icon→chevron) is one press target that opens the mode list; steppers sit at the ends and only step. Steppers **hidden** on All time (not empty spacers). Persisted on `user_profile` (`home_period_type`, custom bounds, `home_period_anchor`).

| Mode key | Sheet title | Window | Step |
|----------|-------------|--------|------|
| `day` | Day | Single calendar day (default **today**) | ±1 day |
| `week` | Week | Mon–Sun | ±1 week |
| `month` | Month (first-launch default) | Calendar month | ±1 month |
| `year` | Current financial year | FY from Settings start month (default April) | ±1 FY |
| `custom` | Custom range | Inclusive start–end, **≤360 days** | Shift by span length |
| `all_time` | All time | No date filter | Steppers **hidden** |

Centre label uses profile date display format for concrete dates (e.g. day `01-08-2026`); month = `August 2026`; FY = `Apr 2026 – Mar 2027`.

**Account balances (domain)** = **current** running balance (not period-end). Credit-card domain sign = **positive outstanding** (§9.3).  
**Account balances (Home/list display)** = `accountBalanceDisplayMinor(balance, isCreditCard)` — **flips card outstanding** so debt shows as **− amount / red**, not green wealth.  
**Period Expense · Investment · Income · Transfer** on each account card = **signed cash-flow** totals for the selected window (Rule B — same math as that account’s ledger period stats via `cashflowPeriodTotalsFromHomeLines` / `aggregateAccountPeriodStats`; investment split via `classifyReportingFlow`). Portfolio period-flow page (swipe page 2) uses Rule A: signed I/E/Inv; **TRF** shows one-way volume (`transferVolumeMinor` = sum of outbound legs, unsigned). Display: **+ green inflow / − red outflow** (`formatSignedMoneyMinor`). Home money load = one SQLite pass via `listHomeAccountMoneyData` (joins category investment flags).

#### Summary widgets (only if ≥1 account)

Horizontal pages, swipe + dots.

One **full-width card per swipe page** (balances: 3 stats in a row; period flow: compact **2×2**):

| Page | Stats | Notes |
|------|--------|--------|
| 1 · Balances | **Balance** · **Outstanding** · **Net** | **As of selected period end** (opening + all signed deltas with date ≤ window end; all_time = full history). Display-signed (`accountBalanceDisplayMinor`). **Balance** = accounts with display > 0 + account count. **Outstanding** = display < 0 + account count. **Net** = all accounts + **total account count** (incl. zeros). Zero balance → neither Balance nor Outstanding count. |
| 2 · Period flow | **EXP** · **INV** / **INC** · **TRF** (fixed-height 2×2 `EXP: amt (n)`) | Same fixed shell as page 1 (`HOME_WIDGET_CARD_HEIGHT`); **signed** I/E/Inv; **TRF** = one-way volume. UI: `HomePeriodFlowWidget` |

Both pages recompute from pure helpers (`summarizeBalancePolarityAsOfPeriodEnd`, `summarizePeriodFlowInWindow`) whenever `periodKey` / `periodWindow` changes. **Period control picks are never overwritten** by a slow first load or focus refresh (`periodTouchedRef`). Page 2 Income/Expense/Transfer uses the **full window** (start + end). Page 1 Balance/Outstanding/Net is **as of period end** (step to a past day/month to see stock change; Day vs All time can match if all txs are on/before today). Pages use **measured ScrollView width**.

#### Accounts section

| Case | Behavior |
|------|----------|
| No accounts | `EmptyState` → **Add account** → `/accounts/new` |
| Has accounts | List of `AccountCard` (variant `home`) in `accounts.sort_order` |
| Tap card | → `/accounts/{id}/ledger` |

Card shows: type, name, emoji icon (or type default), **display-signed** balance (Outstanding vs Balance label), last txn date (or none), period I/E/T amounts + counts for the selected window. **Last txn** uses profile `date_display_format` via `formatIsoForDisplay` (**with weekday**, e.g. `05-01-2026 · Mon`); smaller than Balance (`fontSize.sm`). Both wells **horizontally centered**.

#### Load errors

Message + **Try again**.

---

### 5.3b Transactions tab — `/(tabs)/transactions`

Global **recent** list across all accounts (not a second Home).

| Case | Behavior |
|------|----------|
| Rows | Ledger-style `TransactionLedgerCard` + **account label** (or `From → To` for transfers); no running balance |
| Tap row | → `/transactions/{id}` detail |
| Search header | → `/transactions/search` |
| Empty | EmptyState → Home |
| Load more | +40 rows when more exist |

Ordering: reverse chronological (`transaction_date` / `sort_key` / `created_at` DESC).

---

### 5.3b2 Cards tab — `/(tabs)/cards` + `/cards/[accountId]`

**Purpose:** Visualization-only credit-card **statement status** (hub + cycle detail).  
**Spec:** `docs/superpowers/specs/2026-08-03-credit-card-status-design.md` · throwaway UI lock `prototype/credit-card-status/ui.html`.  
**No new DB tables/columns** — all derived from account settings + ledger + calendar.

#### Scope

| In | Out |
|----|-----|
| Accounts with `is_credit_card` behaviour | Bank/cash/wallet |
| Hub compact card list + optional limit strip | Add / edit / pay from Cards |
| Detail: open + **all** closed cycles from opening/first txn (no 12-cap) | Minimum due, statement overrides, PDF/bank sync |
| Incomplete badge when cycle day **or** grace missing | Settings-history (v1 re-lenses on current cycle/grace) |

#### Hub (`/(tabs)/cards`)

| Element | Behavior |
|---------|----------|
| Name \| outstanding | One row; display-signed debt (red −); **no** “Outstanding” label |
| Current statement | Period (2 lines, same weight) · Statement date + grey **in next N days** · Due date + grey **in next N days** |
| Lst stmt | Abbreviation · period range · status pill (`Due in N` / `Overdue N` / `Paid`); Due · Paid · Pending amounts |
| Limit strip | Limit · Used · Avail when `credit_limit` set |
| Incomplete | **Set billing details** badge; not tappable |
| Archive | Collapsed control at end; expand shows archived cards |
| Empty | No Add button — point user to Settings |
| Tap complete card | → `/cards/{accountId}` |
| Tap statement cycle | → `/cards/{accountId}/statement/{closeIso}` — same ledger list chrome as account month (charges in period + payments after close); viz-only empty state (no Add) |
| Daily payment reminder (Android) | Optional tray alert when last closed statement unsettled — see §5.10 header bell + `application/cards/syncCardPaymentReminderSchedule` |

#### Daily payment reminder (Android tray)

| Rule | Behavior |
|------|----------|
| Platform | **Android only** (`expo-notifications`); iOS hidden |
| Settings | Account types → header **bell** → overlay: on/off + local time (default **off**, **09:00**) |
| Who | Non-archived, complete cards; **last closed** statement `pending ≥ ₹1` |
| Schedule | Daily at saved local time; resync on app foreground + after save |
| Silent day | If nothing owes at sync time → no scheduled notification that cycle |
| Copy | One tray item: count title; multi-card intro + bullets (`name — amount pending · due date · Due in N / Overdue N`); single card omits intro |
| Tap | → Cards tab `/(tabs)/cards` |
| Permission | On without grant → save blocked; bell **!** when on but permission missing |
| Icon / accent | Same small tray icon + `#00B4FF` as SMS live (`ui/notifications/androidTray.ts` + `expo-notifications` / SMS plugin meta-data) |

#### Detail (`/cards/[accountId]`)

| Element | Behavior |
|---------|----------|
| Title | Card emoji + name; back to hub |
| Cycles | Newest first: open (blue) then closed red/green |
| Open | CF · Current cycle · Due · Balance position; no payment pot; statement/due + **in next N days** |
| Pending (red) | CF · charges · Due · Paid · Pending; Last payment date **yellow**; under Due: Due in N / Overdue N |
| Paid (green) | Fully paid on green (on time) or red + **Late by N days** under Fully paid on when late; Late chip when late |
| Cashback | Net signed cashback box per cycle (open capped ≤ today) |

#### Domain seam

| Piece | Location |
|-------|----------|
| Statement windows | `domain/dates/statementWindows.ts` — open + N closed, close inclusive, open through close civil day, due = close + grace |
| Status engine | `domain/creditCardStatus/buildCreditCardStatus.ts` — FIFO closed pots only, CF, opening pot, hub + cycles |
| Storage load | `storage/local/creditCardStatus.ts` — list CC accounts (incl. archived), map txs, call domain |
| Hooks | `ui/cards/useCreditCardStatus.ts` — `useCardsHub` / `useCardsDetail` |

**Money rules (simple signed balance — `domain/creditCardStatus/engineLogic.md`):**

```
CF (opening) + cycle charges = Due
Due − payments = Pending   ← closing, SIGNED (may be negative if overpaid)
Pending → next cycle CF
```

1. **History** = open + all closed cycles from opening as-of / earliest txn (no 12-cap).
2. **Opening outstanding** = first CF.
3. **Paid** = actual payment total in window (not capped at Due).
4. **Pending** can be any amount: **&gt;0** owed, **0** exact, **&lt;0** excess credit.
5. Open cycle: CF + charges so far; no Paid/Pending pot.
6. Outstanding header = full ledger balance (same as Home).

#### Load errors

Message + **Retry** (hub and detail).

---

### 5.3c Transaction search host — `/transactions/search` (ticket **08a**)

Shared full-screen search for **Home**, **Transactions tab**, **account ledger**, and form **Link to another transaction**.

| Control | Behavior |
|---------|----------|
| Search field | **Notes + T-id only** — case-insensitive **fuzzy subsequence** (`matchesTransactionNotesOrDisplayId`) |
| Filter button | Opens sheet; badge = count of active filter **groups** |
| Active chips | Under search bar after Apply; ✕ removes one constraint immediately |
| Filter sheet | Type (**Expense · Investment · Income · Transfer**) · Time frame · Account · Category · Subcategory · Payee · Payment mode · Amount min~max · Link (Has/No) · Reconciled Marked (Reco Tag ✓/✕) · Attachment · Source. Per-section ✕ · Clear all · Cancel · Apply. **Investment** chip = expense + live category `is_investment` (same split as Home/Analysis); Expense chip excludes investment |
| Account filter | **Always shown**. Ledger opens with that account **pre-selected** (changeable). Home/Transactions: none pre-selected |
| Time frame | Account **month** ledger search also pre-selects that civil month (start/end of month). Months hub / recent: account only. Changeable like account. |
| Link filter | **Has link** matches **either end** of a link (A→B shows both A and B) |
| Results | Ledger-style rows (pool ~400 recent) |
| Tap (browse) | → transaction detail |
| Tap (`mode=link`) | Sets link on form via pick bridge + back (form draft preserved) |
| Params | `accountId` (one account) · `accountIds` (comma-separated, multi) · `yearMonth` (`YYYY-MM` → Time frame) · `mode=link` · `excludeId` (hide self when editing). Link picker pre-selects the draft transaction's account(s) — both legs for transfers — using the same active filter chips as browse search |
| Close | Back |

---

### 5.4 Settings root — `/(tabs)/settings`

Groups with Copilot accents (blue Data / orange Display / green Masters / purple Intelligence / pink Security). Backup & Restore hub reuses the Data (blue) SettingsList chrome.

#### Group: Data (blue)

| Tile | Value | Navigable? | Detail |
|------|-------|------------|--------|
| Storage mode | Offline / Online | **No** | Explains mode; Online says cloud later; Offline copy mentions Excel backup |
| Backup & Restore | — | **Yes** | → `/settings/backup-restore` — Excel + Full backup |

#### Group: Display (orange)

| Tile | Value | Navigable? |
|------|-------|------------|
| Currency | e.g. `₹ · INR` | → `/settings/currency` (symbol + code; display only) |
| Date & time format | e.g. `DD-MM-YYYY` + sample | → `/settings/date-format` |
| Amount format | Indian / Western / No decimals title | → `/settings/amount-format` |
| Financial year | e.g. `April start` | → `/settings/financial-year` |

#### Group: Masters (green)

| Tile | Summary | Route |
|------|---------|-------|
| Master scope | Global / Account-wise summary | `/settings/master-scope` |
| Accounts | `N account(s)` | `/settings/accounts` |
| Account types | `N type(s)` | `/settings/account-types` |
| Categories | `N categor(y/ies)` | `/settings/categories` |
| Payment modes | `N mode(s)` | `/settings/payment-modes` |
| Tags | `N tag(s)` | `/settings/tags` |
| Payees | `N payee(s)` | `/settings/payees` |
| Cashback rates | `N rate(s)` | `/settings/cashback-rates` |

**Not a root tile:** Subcategories (open from Categories → `/settings/subcategories?categoryId=` or bare `/settings/subcategories`).

#### Group: Intelligence (purple)

| Tile | Platforms | Route |
|------|-----------|-------|
| Recurring | All | `/settings/recurring` |
| SMS Helper | Android only | `/settings/sms-helper` |

#### Group: Security (pink)

| Tile | Shown value | Route |
|------|-------------|-------|
| App PIN | Off / On | `/settings/app-pin` |

**App PIN (ticket 12A):** Optional 4-digit PIN hashed in `user_profile.pin_hash` (`expo-crypto` salted SHA-256, wire `v1$salt$digest`). Lock screen on every cold start and every return to foreground (`PinLockProvider` in root layout). Set (enter twice) / change / turn off require confirm or current PIN. **Forgot PIN** → two WarningDialogs → `wipeAllLocalUserData` (delete product tables including **account notes**, clear attachment files, reseed starters, `pin_hash` null). No biometrics. Full backup excludes / clears `pin_hash` on restore so a restored device does not inherit the old PIN.

#### App PIN detail — `/settings/app-pin`

| Mode | Behavior |
|------|----------|
| **Home (Off)** | Turn on → Create PIN → Confirm PIN → On + session unlocked |
| **Home (On)** | Change PIN (current → new → confirm) · Turn off (verify current) |
| **Lock (app-wide)** | Full-screen Modal: 4 dots + keypad; wrong PIN clears + “Wrong PIN”; Forgot → wipe flow |
| **Back during setup** | Returns to App PIN home (does not leave Settings mid-flow) |

---

### 5.4 Backup & Restore hub — `/settings/backup-restore`

| Card | Behavior |
|------|----------|
| **Excel** | → `/settings/excel` |
| **Full backup** | → `/settings/full-backup` — Create / Restore `.embackup` (ticket **15**) |
| **Attachments** | Backup / Restore zip + All attachments (epic **16** / A06) |

### 5.4b Full backup — `/settings/full-backup` (ticket **15**)

| Flow | Behavior |
|------|----------|
| **Create backup** | Summary (masters + I/E/T + attachments count/size) → Create & share → `.embackup` |
| **Restore** | Pick file → validate (forward-only schema) → preview → confirm full replace → clear `attachments/` after SQLite commit → success → Home |
| Scope | Transactions, masters, prefs, recurring, SMS keywords + **fingerprints/sync**, **SMS autofill** (settings + observations), attachment **metadata**; excludes PIN, freemium used (recalc), file **bytes**, device_session |
| Older backups | Missing columns filled from `RESTORE_COLUMN_DEFAULTS` (e.g. SMS `parsing_enabled` / `live_notifications_enabled` → Off; `group_accounts_by_type` → 0) so pre-v21 `.embackup` restores without NOT NULL errors |
| Format | JSON `.embackup`, `ExpenseManager-backup-YYYY-MM-DD_HH-MM.embackup` |

### 5.4a Excel hub — `/settings/excel` (ticket **09** + **17** / PRD §14)

Path: Settings → Data → Backup & Restore → Excel.

| Control | Behavior |
|---------|----------|
| Header **Download template** | Import-only workbook: Instructions + six master sheets (Icon where schema allows) + **Transactions** (§14.8 headers including optional **Time**); **no** Accounts; **no** export-only columns; creator **Expense Manager**; file `ExpenseManager_import_template.xlsx` |
| **Import transactions** | → `/settings/excel-import` — sheet **Transactions** only; ignore masters/unknown sheets |
| **Import masters** | → `/settings/excel-import-masters` — six master sheets; create-missing; Icon on create; Account-wise data rows fail whole import; ≤150/sheet; preview = create counts |
| **Export** | → `/settings/excel-export` — all txs; **Include masters** default **OFF**; when ON: **Accounts** (export-only) + six master sheets + Transactions |
| Intro copy | Transactions + global masters (not “transactions only”) |

**Prototype (flow only):** `prototype/excel-masters/`. **Samples:** `docs/samples/ExpenseManager-excel-template-v4.21.xlsx` (+ import-ready twin).

#### Import transactions — `/settings/excel-import`

**Chrome:** shared `ui/excel/excelImportWizardShared.tsx` (pick / errors / step dots); this screen owns validate/commit/preview/success.

| Step | Behavior |
|------|----------|
| Pick | System document picker (`.xlsx`); rules list; **Validate file** (no DB write) |
| Validating | Spinner; ExcelJS load + `validateImport` |
| Errors | All-or-nothing; count + up to 5 examples (Excel row + **column name** + message); re-pick |
| Preview | Grand I/E/T; metadata; full virtualized list (Global Transactions chrome); day E/I/T counts |
| Confirm | `commitImport` in one SQLite transaction; new `T-######`; status `excel_import`; optional **Time** → `transaction_time` (`HH:mm` or null); **Linked Transaction Id** — single `T-######` sets child→parent link; comma/semicolon lists with **multiple** ids (parent export rows) import with no link |
| Cap | ≤1000 data rows; freemium stub unlimited until ticket 12 |

#### Import masters — `/settings/excel-import-masters`

**Chrome:** same shared wizard module; this screen owns masters validate/commit/preview/success.

| Step | Behavior |
|------|----------|
| Pick | Same picker; master-sheet rules; Transactions ignored |
| Validate | `rawMasterSheetsFromWorkbook` + `validateMastersImport` (no writes) |
| Errors | Block entire masters import; examples with row + column |
| Preview | Create counts per type + skipped / collapsed metadata |
| Confirm | `commitMastersImport` create-missing only; Icon on create; freemium does not count master creates |

#### Export summary — `/settings/excel-export`

| Control | Behavior |
|---------|----------|
| Display only | Grand I/E/T + per-account I/E/T |
| File name | `all_transactions_export_YYYY-MM-DD_HH-MM.xlsx` — 24h stamp |
| Export & share | ExcelJS → system share |
| Data columns | PRD §14.4.1 (Transaction Id, Time, running balances, Tags `a, b`, Linked Transaction Id child→parent + parent→children `a, b`, Cashback Amount, SMS Text, Attachments, Attachment Size MB 2dp, Created/Updated, …) |
| Include masters | Default **off**; when on: **Accounts** sheet (name, type, icon, opening, as-of, current balance, card fields, archived) + global master sheets + Icon; Account-wise empty + tip; template unchanged (no Accounts) |

**Module:** `importExport/excel` — `validateImport` / `commitImport` · `validateMastersImport` / `commitMastersImport` · `buildExportWorkbook` · template. Stack: ExcelJS + Zod + expo-document-picker / sharing.

### 5.4b Currency — `/settings/currency`

| Field | Behavior |
|-------|----------|
| Symbol | Required; max 8 chars; applied to money labels app-wide |
| Code | Optional ISO-style (default INR); Settings tile summary |
| Save | Success only after SQLite write; does **not** rewrite stored minor units |

### 5.4c Financial year — `/settings/financial-year`

| Control | Behavior |
|---------|----------|
| Start month | January–December picker (default **April**) |
| Effect | Home **Current financial year** windows + period math only |
| Storage | `user_profile.fy_start_month` (1–12); never rewrites ISO ledger dates |

---

### 5.5 Date format — `/settings/date-format`

**UI:** `DisplayFormatPicker` — **live preview** + original grouped radio list; Display-section **orange** accent on preview / selected row / radio.  
**Shell:** `useProfileSettingScreen` + `ProfileSettingLoadGate` (shared with amount / FY / currency).

**Options (single select, auto-save on tap):**

| Value | Sample (for 2026-01-05) |
|-------|-------------------------|
| `DD-MM-YYYY` | 05-01-2026 |
| `DD-MMM-YYYY` | 05-Jan-2026 |
| `YYYY-MM-DD` | 2026-01-05 |
| `MM-DD-YYYY` | 01-05-2026 |

**Default:** `DD-MM-YYYY`.  
**Storage:** profile only; **never** rewrites ledger ISO dates.  
**Load failure:** error + **Retry**. **Save failure:** reverts selection + error text.

---

### 5.6 Amount format — `/settings/amount-format`

**UI:** same picker (live ₹ preview + radio list; orange accent).

| Value (stored) | Title in UI | Sample |
|----------------|-------------|--------|
| `indian` | Indian (lakhs) | 12,34,567.89 |
| `western` | USA / International | 1,234,567.89 |
| `integer` | **No comma separator** | **1234567.89** (2 decimals, no grouping) |

**Default:** `indian`.  
**Effect:** AmountField, MoneyText, calculator commit, account forms, Home.  
**Storage:** still integer **paise** minor units. Profile key remains `integer` for schema compatibility.  
**Load failure:** error + **Retry**. **Save failure:** roll back selection + error text.

---

### 5.7 Settings → Accounts — `/settings/accounts`

Manage list (flat, global order = Home order).

| Action | Behavior |
|--------|----------|
| A→Z / Z→A | By account **name** — same plan → paint → dense `reorderAccounts` path as other manage lists |
| Drag | Optimistic paint + persist `accounts.sort_order` |
| + | → `/accounts/new` |
| Empty | EmptyState → Add account |
| Tap name/type | → `/accounts/{id}/edit` |
| Tap metrics (Start / Opening / Last / Current) | → `/accounts/{id}/ledger` |

**Row content:** Type (uppercase) · Name · Start date + Opening · Last txn / Current balance.  
Current balance = domain running balance via `listAccountCurrentBalances`.  
Emoji: account icon or type default via `EmojiIcon` / `resolveAccountEmoji`.

---

### 5.8 New account — `/accounts/new`

Stack title: **New account**.  
Form: `AccountForm` (see §6). Footer: Cancel · Save (no Delete).

| Case | Behavior |
|------|----------|
| Save OK | Create in SQLite; navigate back |
| Validation fail | Inline error (Zod / domain messages) |
| Duplicate name | Error (unique per user, case-insensitive) |
| Cancel | Back without save |

Default type: first type in list order (usually Bank after seed).

---

### 5.9 Edit account — `/accounts/{id}/edit`

Stack title: **Edit account**.  
Footer: Cancel · **Delete** · Save.

#### Delete (PRD §9.4 two warnings)

| Step | Dialog |
|------|--------|
| 1 `impact` | Account name, total transactions to delete, transfers count, non-transfer count; urge Excel backup (Excel not built yet — copy still shown) |
| 2 `final` | Final confirm destructive |
| Confirm final | `deleteAccount` cascade; back on success |

Impact uses `getAccountDeleteImpact` (txn + transfer counts). Counts become non-zero once transactions exist.

#### Other cases

| Case | Behavior |
|------|----------|
| Account missing | Load error message |
| Save OK | Update; back |

---

### 5.10 Account types — `/settings/account-types`

| Action | Behavior |
|--------|----------|
| List | System + custom; meta System/Custom · Card |
| A→Z / Z→A | By type **name** — via `useManageSortableList` (plan → paint → `reorderAccountTypes`) |
| Drag | Optimistic paint + background write chain |
| + | Create modal |
| Tap | Edit modal |
| Header (Android) | **Bell** → card payment reminder overlay (on/off, time, notification permission) |

#### Card payment reminder (Android)

| Control | Behavior |
|---------|----------|
| Entry | Top-right header bell (`CardPaymentReminderHeaderButton`) |
| Overlay | `CenteredOverlay` in screen body (Fabric-safe): toggle, `TimeField`, Save/Cancel |
| Default | Off; time **09:00** local |
| Permission | Enable requires notification grant; **!** badge when on but missing |
| Storage | `user_profile.card_payment_reminder_enabled` · `card_payment_reminder_time` (HH:mm) |


| Field | Rules |
|-------|--------|
| Name | Required; unique case-insensitive; **system name locked** on edit |
| Credit card behaviour | `Toggle` → `is_credit_card` |

#### Delete

| Case | Behavior |
|------|----------|
| System type (Bank, Cash, Wallet, Credit card) | No delete control |
| Custom type | WarningDialog: N accounts using type → type cleared to blank on those accounts; card fields cleared if no longer card-kind |

#### Seeded system types

| Name | is_credit_card | Deletable |
|------|----------------|-----------|
| Bank | false | No |
| Cash | false | No |
| Wallet | false | No |
| Credit card | true | No |

User may add custom types (optionally card-flagged).

---

### 5.11 Categories — `/settings/categories`

#### Kind filter chips

| Filter | Effect |
|--------|--------|
| All | All kinds (default) |
| Expense | Expense only |
| Income | Income only |

A→Z / drag / create respect current filter for list + sort scope.

| Filter | A→Z partition |
|--------|----------------|
| All | Per **kind** independently (expense dense 0…n−1, income dense 0…n−1), then list merges by `sort_order` + name |
| Expense / Income | Single flat name sort for that kind only |

#### Row

Emoji · Name · kind chip · **Investment** badge when flagged (orange) · system badge if Others · subcategory count · open subcategories affordance.

#### Create / edit (`MasterEditorModal`)

| Field | Rules |
|-------|--------|
| Name | Required; unique per kind (global) |
| Kind | SelectField Expense / Income (create defaults from filter) |
| Icon | **`EmojiIconField`** (single emoji), optional |
| Investment | Toggle on **expense** only (hidden for income). Marks category for Home/Analysis **reporting** split; transactions stay **expense** type. System **Others** cannot be investment. Turn off before changing kind to Income (K2). |

#### System Others

| Action | Allowed? |
|--------|----------|
| Reorder | Yes |
| Edit | No — notice explaining catch-all |
| Delete | No |
| Add subcategories | No (blocked on sub screen too) |
| Mark Investment | No |

Two system rows: **Others** expense + **Others** income.

#### Delete user category

WarningDialog shows:

- Category name, kind  
- Transactions → reassigned to Others (count or None)  
- Subcategories count → deleted with category  

#### Navigate to subs

Opens `/settings/subcategories?categoryId={id}` (scrolls/highlights that parent box).

---

### 5.12 Subcategories — `/settings/subcategories`

**Layout:** **Grouped by parent category** — each category is a surface box; subs are compact drag tiles inside that box. Category order follows Categories list. Reorder is **within parent only**.

**Shared primitives:** `ManageListToolbar`, `ManageSortableList`, `MasterEditorModal`, `WarningDialog`, `useReorderWriteChain` (non-coalescing multi-group), `planAlphabeticalListOrder` (partition = parent). Grouping + `categoryId` scroll/highlight are the only local special cases (screen cannot use flat `useManageSortableList` shell, but A→Z still uses the **same domain plan + dense reorder**).

| Case | Behavior |
|------|----------|
| Open with `?categoryId=` | Loads all groups; scrolls/highlights that parent |
| Open without param | Shows all non-blocked parents (kind filter applies) |
| Parent is system Others | Cannot add subs under Others |
| Kind filter | All / Expense / Income chips (same family as Categories) |
| Toolbar A→Z / Z→A | Plans visible groups only (`getPartitionKey` = `categoryId`); paints via `subs` state; persists one dense reorder per parent |

CRUD: name + optional emoji (icon normalize at storage write). Parent can be changed in edit modal (SelectField of valid parents; same-kind only on edit).  
Delete → nulls `transactions.subcategory_id` when txs exist (count shown).  
Add: **+** on each category box header (toolbar Add hidden).

---

### 5.13 Payment modes — `/settings/payment-modes`

**Implementation:** thin route → `SimpleMasterManageScreen` + `paymentModesManageConfig` (shared with tags/payees). Storage via `simpleMasters` path.

| Field | Rules |
|-------|--------|
| Name | Required; unique (global) |
| Icon | Optional emoji (`EmojiIconField`) |

**Delete:** WarningDialog with txn count → clears `payment_mode_id` on those txs (when txs exist).  
**Unique clash:** product “already exists” only on real UNIQUE failures (`isUniqueConstraintError`).

#### Seeded modes

UPI 📱 · Card 💳 · Net banking 🏦 · Cash 💵 · Wallet 👛.

---

### 5.14 Tags — `/settings/tags`

**Implementation:** `SimpleMasterManageScreen` + `tagsManageConfig` (name-only; no icon field).  
**Display:** list / editor / delete copy show `#Name`. **Storage:** `tags.name` is bare (`Personal`, never `#Personal`) via `domain/tags` + `tagInputSchema` transform.

| Field | Rules |
|-------|--------|
| Name | Required; unique global |

**Delete:** clears `transaction_tags` links (count shown).  
**Seed:** empty list (user creates).  
**No icon.**

---

### 5.15 Payees — `/settings/payees`

**Implementation:** `SimpleMasterManageScreen` + `payeesManageConfig`. Name + optional emoji.  
**Delete:** clears `payee_id` on txs.  
**Seed:** empty.

---

### 5.16 Account ledger — `/accounts/{id}/ledger`

Per-account transaction list with **domain-computed** running balance per line (B1: full-history balance after each line).  
**L/R padding:** `layout.screenHorizontalPadding` (**12**), same as transaction form.

#### Browse modes

| Mode | Entry | Load |
|------|--------|------|
| **By month** (default) | Month list first (not auto-open current month) | Full month when opened |
| **Recent** | Switch control on screen | First **100** newest; **Load more** adds +100; **no page numbers** |

Switch: **By month | Recent** chips under the account header.

#### Headers

| Place | Content |
|-------|---------|
| Top | Account name + **current balance**; **+ Add** → new txn with `accountId` |
| Nav title | Account name (month list) · month label (`MMMM yyyy`) · “Recent” |
| Search | Header **search** icon → `/transactions/search?accountId=` (account pre-selected) |
| **Recent only** | **Date range** of all **currently loaded** rows (min–max `transaction_date`, profile date format). **No** period Exp/Inc/Xfer/NET on Recent header |
| Month detail | Day headers show Net; month hub stack is Exp / Inv / Inc / Trf / Net (+ counts) |
| Month list row | Month label + **Exp / Inv / Inc / Trf / Net** with **count next to each amount**; **NET count = all txs in month** |

#### Totals math (T1)

- Domain: `domain/money/ledgerPeriodStats.ts` — sums **signed account `deltaMinor`** by type; **Inv** = expense + live category `is_investment` (same `classifyReportingFlow` as Home/Analysis); lifestyle **Exp** excludes those.
- **Expense / Investment / Income / Transfer(net) / NET**; NET = sum of all deltas in the window; NET count = all txs.
- **Day headers** (month + Recent): date **same row** as Exp/Inc/Xfer/NET + counts.
- **Recent day totals (D3):** always from **full calendar day** in account history (not only loaded rows). List may show a subset of that day until Load more.

#### Sort / display

- Engine order: date → time → sort_key → `created_at` (existing §10.6).
- **Display:** newest first (reverse of chrono). Within day, newest first.

#### Row card (`TransactionLedgerCard`)

| Field | Rule |
|-------|------|
| Leading emoji | Sub icon → category icon → ⇄ transfer; blank if none |
| Category / sub | Income/expense: names; blank if missing. **Transfer (X1):** “Transfer” + **counterparty account name**. Category colored with `moneyFlow.*.solid` |
| Amount | Signed delta (+ green / − soft red); right column |
| Running balance | After this line (true full history); **muted** (not polarity-colored) under amount |
| Notes | Remarks, **max 2 lines**; omit if empty; aligned under title (emoji column reserved) |
| Payment mode | Small pill chip; omit if empty |
| **Not on card** | Date (day group only), T-id, payee, tags |
| Surface | Type tint (`moneyFlow`); border on inner View; **no** left multi-color bar |
| Density | Tight padding (`space[6]`/`space[8]`); list aims for dense scan (≥10 rows) |

#### Chrome density

| Element | Pattern |
|---------|---------|
| L/R pad | `layout.screenHorizontalPadding` (12) |
| Mode switch | Full-width **segmented** control (By month / Recent) |
| Account name | Omitted in body when stack title already is the account (month list); shown when title is month/Recent |
| Day header | Date **pill** + **inline** E/I/X/N totals (same row, shrinks with `adjustsFontSizeToFit`) |
| Month list | Compact surface cards; 4 equal-width Exp/Inc/Xfer/NET cells; chevron |
| Totals component | `LedgerPeriodTotalsRow` — `default` / `compact` grid, or `inline` for days |

Tap row → `/transactions/{id}/edit`.  
Empty → EmptyState → Add transaction.  
Transfer rows appear on **both** account ledgers with opposite signed deltas + each side’s counterparty name.

---

### 5.17 New transaction — `/transactions/new`

Stack title: **New transaction**. Optional `?accountId=` preselects account.

Form: `TransactionForm` — see §6a. Footer: Cancel · Save.

| Case | Behavior |
|------|----------|
| Save OK | SQLite create + T-id allocate; navigate back |
| Validation fail | WarningDialog notice (matrix / amounts / accounts) |
| Save fail | Notice; stay on form |

---

### 5.18 Edit transaction — `/transactions/{id}/edit`

Stack title: **Edit transaction**. Footer: Cancel · **Delete** · Save.

| Case | Behavior |
|------|----------|
| Save OK | Update (display_id unchanged); back |
| Delete confirm | WarningDialog → hard delete; children `linked_transaction_id` cleared; T-id never reused |
| Missing id | Error state |

---

### 5.19 Hidden / utility routes

| Route | Behavior |
|-------|----------|
| `/(tabs)/accounts` | **Removed** — use `/settings/accounts` (Masters) |
| `+not-found` | Expo not-found screen |

---

### 5.20 SMS Helper (Android) — ticket **14**

**Canonical product:** `PRD/PRD.md` §29. **Hidden on iOS** (`isSmsFeatureAvailable`).

#### 5.20.1 Three paths (do not conflate)

| Path | Trigger | Code | Inbox list | Notifications |
|------|---------|------|------------|---------------|
| **Foreground catch-up** | App → `active`; SMS permission granted | `SmsProvider.refreshCatchUp` → `runCatchUpSync` | Full rebuild: 90 days ∩ 100 SMS | None |
| **Full Rescan** | Inbox ↻ (after dialog) or Settings **Full Rescan** | `runFullRescan` — clears `cancelled` fingerprints first, then same rebuild | Same window; cancelled return | None |
| **Live** | SMS arrives while app process alive | Foreground: `subscribeToIncomingSms` → `processLiveSms` + tray. Background: `SmsLiveReceiver` → `SmsLiveTaskService` → headless `smsLiveHeadless` → same `processLiveSms` + tray (deduped) | Prepends **one** candidate when UI path runs; catch-up rebuilds list on return | System tray if amount + live toggles On (works while UI backgrounded) |

**Shared rebuild** (`application/sms/sync.ts` → `rebuildPendingInbox`):

1. Native inbox read with **`maxCount: 100`** and **`minDateMs`** = now − 90 days (same window as domain select)
2. `parseCapturedMessages` with keywords + fingerprint states
3. `stampWatermark` — `last_sms_sync_at = max(current, newest receivedAt in scan)`

`last_sms_sync_at` is **Last sync** in the refresh dialog only — it does **not** filter which SMS appear in the list.

#### 5.20.2 Live notification (as-built)

**Files:** `capture/android/smsListener.ts`, `enrichLiveSms.ts`, `application/sms/sync.ts` (`processLiveSms`), `ui/sms/notifications.ts`, `ui/sms/SmsProvider.tsx`.

| Step | Behaviour |
|------|-----------|
| Listen | `react-native-android-sms-listener` — one broadcast per SMS (body + sender) |
| Enrich | Read last **5 min**, max **30** inbox rows; match body + sender → `deviceSmsId` for `dev:{id}` fingerprint |
| Parse | Same rules as inbox (`parseSmsMessage`) — honour cancelled/added |
| Skip | No tray alert; watermark may still advance |
| Candidate + amount | Prepend to `candidates` state; `scheduleNotificationAsync` |
| Title | Signed amount only |
| Body | Amount · account · **date/time from profile display prefs (12h → AM/PM)** + cautions + full SMS |
| Icon | Small tray icon: white `$` ring silhouette on transparent, tinted `#00B4FF` (no large icon on the right) |
| Channel | `sms-candidates` / Bank SMS / HIGH |
| Tap | `addSmsNotificationResponseListener` → `/transactions/new?smsFingerprint=` |
| Background | Headless `SmsLiveTask`: plugin writes `SmsLiveReceiver.kt` + `SmsLiveTaskService.kt` under `android/.../sms/` on prebuild (`android/` is gitignored). Missing those classes → SMS_RECEIVED cannot start the tray path. Verify with `npm run verify:android-sms`. |
| Live toggle | Turning **Live notifications** On runs `ensureSmsNotificationSetup` first (POST_NOTIFICATIONS + Bank SMS channel). If permission denied, Live stays Off. |
| Dedupe | Session fingerprint/body sets — only after permission/channel succeed (denied permission must not permanently silence that SMS). |

**Dismiss vs Cancel (locked behaviour):**

| Action | Effect |
|--------|--------|
| Swipe / **Clear all** in Android shade | Removes notification UI only; candidate **stays** pending |
| Later SMS | Posts **new** notification only — does **not** re-show cleared alerts |
| **Cancel** on inbox card | `sms_fingerprint_state.cancelled` — hidden until Full Rescan |

**When live does not run:** app killed (catch-up on open); skip/OTP; no amount (no notify, may still list); cancelled/added fingerprint.

#### 5.20.3 SMS inbox — `/sms-inbox`

| Element | Behaviour |
|---------|-----------|
| Scope | No `accountId` → all candidates; `?accountId=` → §6.6 account filter (`matchesAccountInboxScope`) |
| Header | Title + count; subtitle scope; actions: **Cancel all** (warning), **Settings** (fade), **Refresh ↻** |
| Callout | Removed from list header — refresh guidance is in ↻ dialog (§7.2.1) only |
| List | `LedgerDaySectionList` + `SmsInboxCandidateRow` / `SmsCandidateCard` |
| Card | Tap expand → full SMS + `[SMS Rcvd: …]` (`formatSmsTimestamp`, display prefs) |
| Footer | **Cancel** (warning) · **Add transaction** (success); long-press Add → transfer |
| Refresh ↻ | `SmsFullRescanDialog` — bullets, orange callout, last sync, visibility colours (green=shown, red=hidden) |
| Pull-to-refresh | **Not shipped** |
| Empty | Permission callout or `EmptyState` |

#### 5.20.4 Settings — `/settings/sms-helper`

| Section | Content |
|---------|---------|
| **Header permissions** | Top-right icon (`SmsHelperPermissionsHeaderButton`) — purple `!` when incomplete. Opens in-screen dialog (not `headerRight` Modal — Fabric crash risk). Three rows: **SMS read**, **Notifications**, **Battery unrestricted**. Grant / Open settings. Battery “granted” is soft AsyncStorage reviewed flag (no PowerManager native check). Hook: `useSmsHelperPermissionsChrome`. |
| Permission callout | `SmsPermissionCallout` — granted / denied badge (inbox/settings body; unchanged by header chrome) |
| Global keywords | Expense, income, skip, currency, merchant, balance, exclude account numbers (`SmsKeywordSection`) |
| Account keywords | Per-account chips (`SmsAccountKeywordEditor`) |
| Date formats | Supported patterns info (`SmsDateFormatsSection`) |
| Full Rescan | One tap — no extra confirm (clears cancelled + rebuild) |

#### 5.20.5 Transaction form (SMS path)

| Rule | As-built |
|------|----------|
| Entry | Inbox Add; notification tap; `?smsFingerprint=` on `/transactions/new` |
| Pre-fill | Amount, date, type guess, account rules per PRD §9 |
| SMS block | **Below Remarks**; expandable; **Remove SMS** on new + edit |
| Save | `status=sms`, `sms_body` set; fingerprint **added** |
| Detach on edit | `sms_body` null, `status=manual`; clear **added** fingerprint |
| Freemium | Same as manual — block on Save at limit |

#### 5.20.6 Data model (SQLite)

| Table | Role |
|-------|------|
| `sms_sync_state` | `last_sms_sync_at` per user |
| `sms_helper_settings` | Global keyword JSON arrays |
| `sms_account_keywords` | Per-account chips |
| `sms_fingerprint_state` | `cancelled` \| `added` + optional `transaction_id` |
| `transactions.sms_body` | Attached SMS text while linked |

Schema v14+ (`storage/local/schema.ts`). Fingerprints: `dev:{android_id}` or `hash:{djb2(sender|body)}` (`domain/sms/fingerprint.ts`).

#### 5.20.7 Module index

| Concern | Path |
|---------|------|
| Sync | `application/sms/sync.ts` |
| Parse context | `application/sms/parseContext.ts` |
| Domain parse | `domain/sms/parseSms.ts`, `syncWindow.ts` |
| Provider | `ui/sms/SmsProvider.tsx` |
| Notifications | `ui/sms/notifications.ts` |
| OS permissions chrome | `ui/sms/useSmsHelperPermissionsChrome.tsx`, `smsOsPermissions.ts`, `SmsHelperPermissionsHeaderButton.tsx` |
| Inbox screen | `app/sms-inbox.tsx` |
| Rescan copy | `ui/sms/smsRescanCopy.ts` |
| Android capture | `capture/android/smsInbox.ts`, `smsListener.ts`, `enrichLiveSms.ts` |
| Permissions plugin | `plugins/withAndroidSmsPermissions.js` (also writes `SmsLiveReceiver` / `SmsLiveTaskService` Kotlin on prebuild) |

#### 5.20.8 Tests

`domain/sms/__tests__/*`, `storage/local/__tests__/smsHelper.test.ts` — 124+ SMS-related Jest tests.

---

## 6. Account form field matrix (`AccountForm`)

Used by New + Edit account.

| Field | Always? | Options / input | Notes |
|-------|---------|-----------------|-------|
| **Name** | Yes | Free text | Required on save |
| **Type** | Yes | SelectField of account types in `sort_order` + **None** | CC badge if type is card-kind |
| **Opening balance** / **Outstanding amount** | Yes | AmountField → calculator | Label switches when type is card-kind |
| **As-of date** | Yes | DateField | Defaults to **today** on new |
| **Credit limit** | Card only | AmountField → calculator (optional) | Cleared if type not card |
| **Billing cycle day** | Card only | 1–31 number | Live helper: statement period text |
| **Payment grace period** | Card only | 1–45 days after statement | Live helper: example due date |
| **Icon** | Yes | `EmojiIconField` | Red × clears; type-default used on lists when empty |

#### Card-kind detection

Resolved from selected type’s `is_credit_card` (not from name string alone).  
Blank type (`None`) → treated as non-card asset.

#### Footer

| Button | New | Edit |
|--------|-----|------|
| Cancel | Yes | Yes |
| Delete | No | Yes → parent two-step dialog |
| Save | Yes | Yes |

Keyboard-aware scroll keeps fields above sticky footer.

---

## 6a. Transaction form field matrix (`TransactionForm`)

Used by **New + Edit** transaction (one form — no layout fork). **Detail** mirrors the same order (read-only). Layout locked to prototype **Option A** (spec `docs/superpowers/specs/2026-08-03-transaction-form-hero-layout-design.md`).

**Density:** form scroll horizontal inset `layout.screenHorizontalPadding` (12px); Screen body padding flushed so the form owns inset once.  
**Type wash:** `moneyFlow.*.screenTint` full-bleed under content **and** stack header (`TransactionTypeHeaderWash`); footer solid navy (no tint).  
**Hero:** spreadsheet only special surface — Amount · Date|Time · Account (+ To account on transfer); values date/time/account at **17px** (+1 vs body 16).  
**Body groups:** identical outer wells (`TransactionFieldGroup`); gap 12 between groups.  
**Icons:** account options use `resolveAccountEmoji`; category/sub/mode/payee use `resolveMasterEmoji` in labels.

| Field | Expense | Income | Transfer | Notes |
|-------|---------|--------|----------|-------|
| **Type chips** | Expense / Income / Transfer | | | **Above hero**; fixed position; clears category when type family changes |
| **Hero · Amount** | Calculator (signed OK) | Calculator (signed OK) | Calculator **> 0** on save | Single compact row title+value+calc; full-row opens calculator |
| **Hero · Date \| Time** | DateField + TimeField sheets | same | same | Side by side (date ~1.45 flex); icon + value same row; ISO storage; closed display via `formatIsoForDisplay` (profile format + ` · Day`) |
| **Hero · Account** | Required (outflow) | Required (inflow) | Required (outflow) | Emoji + name wrap; chevron Add/Edit; gear → Settings Accounts; full-row opens picker. When **Group accounts by type** is on, sheet shows simple type section headers (Settings type order; accounts in Settings list order within type). Search flattens matches. Same helper: `buildAccountSelectOptions` (forms, recurring, analysis account chip). |
| **Hero · To account** | — | — | Required (inflow) | Same chrome as Account; transfer only; To list excludes From; same type grouping when preference on |
| **Body · Category · Sub** | **Category · Subcategory** | **Category · Subcategory** | **From · To** | One group well; pair chrome; two stacked SelectFields; gear on pair title |
| ↳ pair row 1 | Category (required on save) | Category | **From** = disabled mirror of Account | Placeholders: Category / From. Expense + investment category → compact **Inv** pill on closed SelectField + sheet rows (Add/Edit + read-only detail) |
| ↳ pair row 2 | Subcategory optional | Subcategory optional | **To** editable; options **exclude** From | Sub disabled when no category; To ≠ From on save |
| **Body · Remarks** | Auto-grow notes | Auto-grow notes | Auto-grow notes | Own group; one-line floor then grow with content (max 8 lines then scroll) |
| **Body · Payment mode** | Optional | Optional | Optional | Group with Payee + Tags; SelectField + gear |
| **Body · Payee** | Optional | Optional | Optional | Dynamic label (Payee / Payer / …); gear → payees |
| **Body · Tags** | MultiSelectPillRow chips | same | same | Dashed **Add** chip → multi-select sheet only; gear → tags |
| **Body · Cashback %** | Optional SelectField | Optional SelectField | **Hidden** | Dropdown from cashback master rates; signed amount may appear in value label; gear → rates |
| **Body · Link** | Add: **Link transaction** CTA when unlinked; else value field | Same | Same | Detail/Edit always value field; search `mode=link` |
| **Body · Attachments** | Strip + Attach | Strip + Attach | Strip + Attach | Same group as cashback/link; up to 5 files |
| **Body · SMS** | Only if attached | same | same | Own group; Remove SMS on Add/Edit; hidden when no body |
| **Body · Reconciled** | Checkbox | Checkbox | Checkbox | Title line + checkbox only (no value shell); label **Reconciled** |

#### Master gears (title line + open sheet title)

| Title | Opens (manage list root; user uses **+** to add) |
|--------|--------------------------------------------------|
| Account (hero) | `/settings/accounts` |
| Category · Subcategory (closed pair gear + **Category** open sheet) | `/settings/categories` |
| **Subcategory** open sheet gear | `/settings/subcategories?categoryId={selected}` (+ `accountId` when account-wise); no category → `/settings/subcategories` (+ account if needed). Screen scrolls/highlights that parent group (`manageSubcategoriesHref`) |
| From · To | `/settings/accounts` |
| Payment mode | `/settings/payment-modes` |
| Payee (dynamic label) | `/settings/payees` |
| Tags | `/settings/tags` |
| Cashback % | `/settings/cashback-rates` |

**No gear** on: Amount, Date, Time, Remarks, Link, Attachments, SMS, Reconciled, type chips.  
**Open sheet:** When a master picker sheet is open, the same gear appears on the **sheet title** (right). Tap → Manage route above (Subcategory sheet is the only gear that deep-links to Subcategories).  
**Round-trip:** `push` manage list → Back returns to same New/Edit (or Recurring template) screen; form draft preserved in form state; parent reloads masters via `useFocusEffect` (does not remount form / wipe draft). If Manage was opened from an **open** sheet gear, that picker sheet **reopens** after Back (`useReopenSheetAfterManageGear`). Closed-title gears leave the sheet closed.

#### Footer (matches AccountForm)

Shared `FormFooter` (AccountForm + TransactionForm): hairline top; equal vertical pad around pills; bottom safe-area owned by the footer (Screen omits `bottom` edge) so Cancel/Save sit in the middle of the bottom chrome; `BUTTON_HEIGHT` soft pills laid out like **FloatingTabBar** (`space-evenly`). Transaction form uses solid navy shelf so type wash does not bleed under the buttons.

| Button | New | Edit |
|--------|-----|------|
| Cancel (`warning`) | Yes | Yes |
| Delete (`danger`) | No | Yes → one confirm |
| Save (`success`) | Yes | Yes |

Save honesty: success only after SQLite confirms. Pure `buildTransactionInput` before storage.

#### Amount / balance rules (domain)

- Asset: income +, expense − (negative expense refund +), transfer out − / in +.  
- Credit card: spend + outstanding, payment transfer to card −, overpay may go negative.  
- Running balance: never stored as authority; `computeRunningBalances` on read.  
- **Home/list display:** `accountBalanceDisplayMinor` flips card outstanding for UI (debt = − / red). Ledger headers and export keep domain sign.  
- Display ids: `T-000001`… from `user_profile.next_display_txn_seq`; never reuse after delete.

---

## 6b. Form field title → control spacing (as-built checklist)

**Rule (single source of truth):** The gap between a field **title** and its **control** is owned only by `FieldLabel` (`ui/components/FieldLabel.tsx`).

| Token / style | Value | Notes |
|---------------|-------|--------|
| Label type | `fontSize.fieldLabel` (14) | Uppercase name; optional `(hint)` same line |
| **Title → control gap** | **`space[3]` (3px)** | `FieldLabel` row `marginBottom` only (was `space[6]`; halved for denser forms) |
| Field-to-field stack gap | `marginBottom` on each field wrap (usually `space[16]`) | Separate from title→control |

**Do not** put parent `gap` / extra margin **between** a `FieldLabel` and its control. If a parent uses `gap` (e.g. modal body), **wrap** label + control so the flex gap does not stack on top of `FieldLabel`.

### Shared field components (all use `FieldLabel`)

| Component | Path | Label source | Status |
|-----------|------|--------------|--------|
| **FieldLabel** | `ui/components/FieldLabel.tsx` | — | SSOT for title type + title→control gap; optional **gear** (`onGearPress`) on title line only |
| **SelectField** | `ui/components/SelectField.tsx` | props `label` / `hint` / optional gear | ✅; `hideLabel` + `embedded` + `dense` for pair box rows; optional `sectionHeader` on options; open-sheet title gear + reopen-after-Manage |
| **MultiSelectPillRow** | `ui/components/MultiSelectPillRow.tsx` | props `label` + optional gear | ✅ +Choose pill strip + chips (ticket 05a); open-sheet title gear + reopen-after-Manage |
| **TextField** | `ui/components/TextField.tsx` | props `label` / `hint` | ✅ gap = `FieldLabel` only |
| **AmountField** | `ui/components/AmountField.tsx` | props `label` / `hint` | ✅ |
| **DateField** | `ui/components/DateField.tsx` | props `label` / `hint` | ✅ |
| **EmojiIconField** | `ui/components/EmojiIconField.tsx` | fixed `Icon (any emoji)` | ✅ label outside `controlBlock` so wrap/picker `gap` does not stack |
| **MasterEditorModal Name** | `ui/components/MasterEditorModal.tsx` | fixed `Name` | ✅ label + input wrapped; body `gap` is field-to-field only |

### Screen / surface checklist (every title-above-control field)

Use this when adding fields or auditing density. Every row must go through a shared component above (or call `FieldLabel` the same way).

#### Accounts

| Screen / surface | Fields with title above control | Via |
|------------------|---------------------------------|-----|
| New account `/accounts/new` | Name, Type, Opening/Outstanding, As-of date, card fields, Icon | `AccountForm` → shared fields |
| Edit account `/accounts/[id]/edit` | same | `AccountForm` |

| AccountForm field | Component |
|-------------------|-----------|
| Name | `TextField` |
| Type | `SelectField` |
| Opening balance / Outstanding amount | `AmountField` |
| As-of date | `DateField` |
| Credit limit (card) | `AmountField` |
| Billing cycle day (card) | `TextField` |
| Payment grace period (card) | `TextField` |
| Icon | `EmojiIconField` |

#### Transactions

| Screen / surface | Fields with title above control | Via |
|------------------|---------------------------------|-----|
| New / Edit transaction | Hero (Amount, Date, Time, Account, To), Category·Sub / From·To, Remarks, Payment mode, Payee, Tags, Cashback %, Link, Attachments, SMS, Reconciled | `TransactionForm` |
| Detail transaction | Same field order, read-only | `TransactionDetailView` |

| TransactionForm field | Component | Notes |
|-----------------------|-----------|--------|
| Amount (hero) | `TransactionFormHero` + `AmountCalculator` | Compact single-line; full-row → calculator |
| Date / Time (hero) | `TransactionFormHero` + hidden `DateField` / `TimeField` | Sheets opened via `openRequestId` |
| Account / To (hero) | `TransactionFormHero` + hidden `SelectField` | Gear on Account; chevrons Add/Edit |
| Category · Subcategory / From · To | `TransactionFormCategoryPair` (txn + recurring) / transfer From·To elsewhere | Body group; wrap values; Subcategory sheet gear → Subcategories deep link |
| Remarks | `RemarksField` | Own body group; one-line floor, expands with text |
| Payment mode / Payee | `SelectField` + gear | Stacked in one body group |
| Tags | `MultiSelectPillRow` presentation=`chips` + gear | Dashed Add → sheet only |
| Cashback % | `SelectField` + gear | Master rates; hidden on transfer |
| Link | `TransactionLinkCta` (Add unlinked) or `TransactionLinkField` | |
| Attachments | `AttachmentFormSection` | Same group as cashback/link |
| SMS | `TransactionSmsBlock` | Only when attached |
| Reconciled | `TransactionReconciledRow` | Title + checkbox only |

**Not title→control fields** (different pattern; not in this gap rule): Expense/Income/Transfer **type chips**; hero Amount compact title row.

#### Masters (create/edit modals)

| Screen | Title→control fields | Via |
|--------|----------------------|-----|
| Payees `/settings/payees` | Name, Icon | `SimpleMasterManageScreen` → `MasterEditorModal` + `EmojiIconField` |
| Payment modes `/settings/payment-modes` | Name, Icon | same |
| Tags `/settings/tags` | Name (`#` prefix in shell) | same (`showIcon: false`) |
| Categories `/settings/categories` | Name, Kind, Icon | `MasterEditorModal` + `SelectField` + `EmojiIconField` |
| Subcategories `/settings/subcategories` | Name, Category, Icon | `MasterEditorModal` + `SelectField` + `EmojiIconField` |
| Account types `/settings/account-types` | Name | `MasterEditorModal` |

| Account types extra | Pattern | Notes |
|---------------------|---------|--------|
| Credit card behaviour | **Inline** row: text left + `Toggle` right | **Not** title-above-control; does not use `FieldLabel` gap |

#### Display settings (out of scope for this gap)

| Screen | UI | Why excluded |
|--------|-----|--------------|
| Date format `/settings/date-format` | `DisplayFormatPicker` | Live preview + radio list; no `FieldLabel` stack |
| Amount format `/settings/amount-format` | same | same |

### Layout anti-patterns (fixed / avoid)

| Anti-pattern | Where it showed up | Fix |
|--------------|--------------------|-----|
| Parent `gap` between `FieldLabel` and control | `MasterEditorModal` body | Wrap Name label + input in one child |
| Wrap `gap` including `FieldLabel` | `EmojiIconField` | `FieldLabel` outside `controlBlock`; gap only among field + quick picks |

### Change checklist (when adding a form field)

1. Prefer an existing shared field (`TextField`, `AmountField`, `DateField`, `SelectField`, `MultiSelectPillRow`, `EmojiIconField`).  
2. If you need a custom control, render `<FieldLabel label="…" />` then the control in the **same** non-gapped parent (or rely only on `FieldLabel`’s `marginBottom`).  
3. Do **not** hardcode uppercase field titles or a second title→control margin.  
4. Update **this §6b table** for the new field/screen.  
5. To retune density app-wide, change **only** `FieldLabel`’s `marginBottom` (`space[3]` today).

---

## 7. Domain & storage behaviors (non-UI)

### 7.1 Modules (seams)

| Module | Owns | Does not own |
|--------|------|--------------|
| `domain/money` | Minor units, display formats, running balance, calculator eval | SQLite, screens |
| `domain/dates` | ISO parse/format, statement period, payment grace, statement windows | UI chrome |
| `domain/creditCardStatus` | Card hub/cycle snapshots (FIFO, CF, cashback nets) | UI layout, SQLite |
| `storage/local/creditCardStatus` | List CC accounts + load → domain | Business rules (delegates to domain) |
| `domain/listOrder` | Dense assign, `planAlphabeticalListOrder` (flat + partitioned A→Z), next order | SQL |
| `domain/masters` | Others guards, subcategory match, scope resolution | Cascades / conversion I/O |
| `storage/local` | SQLite CRUD incl. transactions + T-id, seeds, dense reorder (A→Z uses same UPDATE as drag) | Business inventing in screens |
| `storage/mode` | AsyncStorage mode + React context | Ledger data |
| `ui/emoji` | Normalize/resolve emoji | Persistence |

### 7.2 Money storage

- Always **integer minor units** (paise).  
- UI converts at boundary (calculator → minor on form save).  
- Never IEEE float as authority.  
- Running balance is **computed**, not a stored ledger column.

### 7.3 Schema version

`SCHEMA_VERSION = 16` in `storage/local/schema.ts`:

| v | Content |
|---|---------|
| 3+ | Date/amount display on profile |
| 4+ | account_types; free-text accounts.type |
| 5+ | sort_order on master tables |
| 6+ | emoji icon on subcategories + payees; masters use emoji (not Ionicons keys as authority) |
| 7+ | `cashback_rates` master (`percent_bp`, `account_id` ready for Account-wise); scope type `cashback_rate` |
| 8+ | `time_display_format` (12h / 24h UI) |
| 9+ | Account-wise unique indexes on masters |
| 10+ | Master scope value `account_wise` (UI: Account-wise) |
| 11+ | `home_period_anchor` |
| 12+ | `transactions.status` includes `sms`; nullable `sms_body` |
| 13+ | `transactions.status` includes `excel_import` |
| 14+ | SMS helper tables (`sms_sync_state`, `sms_helper_settings`, `sms_account_keywords`, `sms_fingerprint_state`) |
| 15+ | `recurring_templates.skip_dates` |
| 16+ | `transaction_attachments` (local-only metadata; bytes on disk) |

Transactions store `cashback_percent_bp` only — **not** a FK to `cashback_rates`. Cashback ₹ is computed (`amount × %`), never stored as authority.

### 7.4 Seeds (first run / ensure)

| Entity | Seeded |
|--------|--------|
| Account types | Bank, Cash, Wallet, Credit card (system) |
| Categories | Others×2 (system) + Food (+ Groceries 🛒, Dining out 🍽️), Transport 🚗, Rent 🏠, Shopping 🛒, Bills 🧾, Health 🏥, Entertainment 🎬, Salary 💰, Freelance 👔, Interest 📈 |
| Payment modes | UPI 📱, Card 💳, Net banking 🏦, Cash 💵, Wallet 👛 |
| Cashback rates | 1%, 2%, 3%, 4%, 5% (global; user-editable) |
| Tags / payees | Empty |
| Accounts | Empty |
| Master scope settings | 6 × global (incl. cashback_rate) |

`ensureStarterMasters` is **idempotent**: only inserts starters if user list empty (does not re-add after user deletes all).

### 7.5 Data mode persistence quirk

Mode is still in **AsyncStorage** (`em:data_mode`) for gatekeeping onboarding.  
Profile row also has `data_mode` in SQLite after DB init — product path is offline SQLite CRUD regardless of Online selection until ticket 11.

### 7.6 Write safety

- All writers should go through `runDbWrite` so BEGIN/COMMIT do not interleave.  
- `withDbTransaction` avoids double-ROLLBACK errors on expo-sqlite.

---

## 8. Screen × option quick reference

### Settings tiles summary

| Group | Tile | Options available in UI |
|-------|------|-------------------------|
| Data | Storage mode | Offline (auto; Online picker hidden today) |
| Data | Backup & Restore | Excel · Full backup · Attachments |
| Display | Currency / Date / Amount / FY | Editable preference screens |
| Masters | Scope + 7 lists | Full CRUD + order (see §5.7–5.15); subs nested |
| Intelligence | Recurring · SMS Helper (Android) | Template CRUD; SMS keywords/rescan |
| Security | App PIN | Off / On → `/settings/app-pin` |

### Home period options

Day · Week · Month · Current financial year · Custom ≤360 · All time (shipped ticket 08)

### Cards hub status pills

`Due in N days` · `Overdue N days` · `Paid` (from domain `HubLastStatus`)

### Account type card flag

On / Off per type → drives account form card fields + Home liquid vs cards split.

### Category kind

Expense · Income (filter + create)

---

## 9. Explicitly not implemented (user-visible)

Do not document these as working:

1. Auth (email/password), logout, forgot password  
2. Online write-through sync / offline view-only banner (Online mode flag only)  
3. Freemium create limits / paywall (unlimited stubs; ticket **12**)  
4. Multi-device simultaneous edit / session  
5. Web UI  
6. Charts / budgets (Analysis has reports; **Cards tab** ships CC statement status viz — no charts/budgets)  
7. AI chat / AI quick-add  
8. Creating a recurring template **from an existing transaction**  
9. SMS on iOS (feature hidden)  
10. Attachment **cloud** sync (files stay on device)  
11. Battery unrestricted as a hard OS check (soft “reviewed” flag only)

~~Struck items that shipped:~~ … / **App PIN (12A)** / … — see status matrix §1.

---

## 10. Implementation tickets map (rough)

| Ticket | As-built |
|--------|----------|
| 01 Shell + mode + theme | Done |
| 02 Schema + money helpers | Done |
| 03 / 03b Accounts + types + Settings IA | Done |
| 04 Masters Global + Others | **Done** (manage UI + storage + seeds + emoji v6) |
| 04a–04d Maintainability prefactor | **Done** (icon write boundary, simpleMasters DRY, shared manage UI, subs primitives, unique errors, format load honesty) |
| 05 Transactions | **Done** (CRUD, running balance, calculator, ledger, T-ids) |
| 05a Transaction form layout + master gears | **Done** — layout Option A, stronger type wash, tags Choose button, FieldLabel gears, AccountForm footer; see §6a |
| 06 Account-wise scope | **Done** — Global / Account-wise + conversion |
| 07 Refund link / reconcile | **Done** — detail `/transactions/[id]`; link search; reverse list; Add refund; `is_reconciled` |
| 08 Home period stats (full) | **Done** — period + stats + Transactions tab + currency/FY + search host |
| 08a Transaction search filters | **Done** — fuzzy notes+T-id; full filter sheet; ledger pre-select; form link host |
| 09 Excel | **Done** — + ticket **17** masters hub/wizard; see §5.4a |
| 10 Recurring | **Done** — `domain/recurring` + Settings Intelligence + catch-up modal |
| 14 SMS Helper | **Done** — Android only; OS permissions chrome; see §5.20; `PRD/PRD.md` §29 |
| 15 Full backup | **Done** — `.embackup` create/restore |
| 16 Attachments | **Done** — form/detail/zip/All index; `PRD/PRD.md` §30 |
| 17 Excel masters | **Done** — import masters wizard + export Include masters |
| 11 Online auth/sync | Not started |
| 12 Freemium | Not started (import allowance stub unlimited) |
| 12A App PIN | **Done** — Security tile; lock every foreground; forgot wipe |
| 13 Deletes polish | Partial (account deletes shipped; PIN → **12A**; cloud wipe waits on **11**) |

---

## 11. How maintainers should update this file

**Mandatory** per **`PRD/PRD.md` §0.1** — same body of work as the code change.

When you ship a screen or change behavior:

1. Update the **Status matrix** (§1).  
2. Update that **screen section** (options tables + edge cases).  
3. Update **§9 Not implemented** if something moved from stub → shipped.  
4. Bump **Last inventory** date at top.  
5. Update **§3 Architecture** if seams or module depth changed.  
6. Do **not** rewrite PRD for as-built notes — PRD stays requirements.  
7. Do **not** create a second as-built file.

**Done definition:** code + (tests if required) + this file current.  
**Suggested commit note:** “Updated IMPLEMENTATION.md for [screen/area].”

---

## 12. File index (code)

| Concern | Path |
|---------|------|
| Routes | `app/**` |
| UI components | `ui/components/**` |
| UI hooks | `ui/hooks/**` |
| Emoji normalize | `ui/emoji/**` |
| Tokens | `ui/theme/tokens.ts` |
| Domain | `domain/{money,dates,listOrder,masters,sms,recurring,attachments,transactions,tags,freemium,pin}` |
| Application | `application/sms/**` |
| Android capture | `capture/**` |
| SMS UI | `ui/sms/**` |
| PIN UI | `ui/pin/**` (`PinLockProvider`, `PinKeypad`) |
| Attachments UI | `ui/attachments/**` |
| Excel / backup I/O | `importExport/{excel,fullBackup,attachments}` |
| SQLite | `storage/local/**` (incl. `pin.ts`, `wipeLocalData.ts`) |
| Mode | `storage/mode/**` |
| Requirements | `PRD/PRD.md` (v4.24 — single file; SMS §29 · Attachments §30 · Design §31–§32) |
| Module depth | `PRD/PRD.md` §6.4 |
| UI design rules | `PRD/PRD.md` §28 |
| Design overrides | `PRD/PRD.md` §31–§32 |
| Working UI notes | `prototype/ui-screens/UI_DECISIONS.md` |
| Tickets | `.scratch/phase-a/` |

---

*End of as-built inventory. Requirements remain in `PRD/PRD.md`.*
