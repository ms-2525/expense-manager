# Product Requirements Document (PRD)

**Product:** Personal Expense / Finance Manager (working title)  
**Audience:** Individuals — salaried and personal finance users (**not** businesses)  
**Document version:** 4.22  
**Status:** **Phase A implementation in progress** — stack locked; schema + UI system (§27–§28) cover accounts E2E, display prefs, payment grace, form chrome, **user-managed account types**, **accounts as Masters**, **all master manage lists**, **unified emoji icons**, **select fields + toggles**, **user-controlled list order**, **amount calculator entry** (product rule; full calculator screen not yet shipped), **clean Settings IA**, **library-first UI**, **soft semantic footers**, **WarningDialog** + **CenteredOverlay**, **deep domain/storage seams**, and **tab bar Home · Transactions · Settings**. **Excel §14 is product-complete** (masters + separate **Icon** column, split Import transactions / Import masters, export Include masters toggle default off, full export Data columns, product name **Expense Manager** only). UI prototype: `prototype/excel-masters/`. Samples: `docs/samples/ExpenseManager-excel-template-v4.21.xlsx`. Implementation ticket: `.scratch/phase-a/issues/17-excel-masters-import-export.md`. As-built inventory: `docs/IMPLEMENTATION.md` §5.4a. **SMS:** `PRD/PRD-sms.md`.  
**Author:** Product owner (non-coder) + AI-assisted specification  
**Supersedes:** old `AI_Personal_Finance_OS_PRD_V2.docx` (removed; historical only); earlier drafts v4.0–v4.21 of this file  


**How this document is written (skills applied):**

| Skill | How it shows up here |
|-------|----------------------|
| **to-spec** | Unambiguous rules, field matrices, workflows, acceptance checks, full DB schema (§27), UI design (§28), no “TBD behavior” in Phase A core |
| **clean-maintainable-code** | Module boundaries, library-first, build slices, forbidden patterns (§19–20) |
| **clarify-and-structure** | Plain language, glossary, workflows a CA can follow; **no coding until explicit approval** |
| **prototype** | Visual decisions from `prototype/ui-screens/` locked into §28 |

---

## 0. Document policy

| Rule | Decision |
|------|----------|
| Structure | **One master PRD** (this file) for Phase A core + cross-cutting rules |
| Satellite PRDs | **Allowed for Phase B+ features** that would bloat this file. Canonical SMS: **`PRD/PRD-sms.md`**. Canonical transaction file attachments: **`PRD/PRD-attachments.md`**. Master remains source for money, freemium, form validation, Phase A schema; satellite owns feature-specific behaviour and points back here |
| Phases | Roadmap in this document; deep feature specs may live in satellites linked from §8 / §26 |
| Coding | **Do not start** until owner explicitly approves |
| Conflicts (product intent) | **This PRD wins** over chat memory or old v2 docx for core ledger rules. For SMS-only behaviour, **`PRD/PRD-sms.md` wins**. For transaction **file** attachments, **`PRD/PRD-attachments.md` wins** |
| Conflicts (what ships now) | **Code + `docs/IMPLEMENTATION.md`** describe as-built; if as-built ≠ PRD, close the gap or amend the PRD — do not leave silent drift |
| Vague requests later | Re-clarify against this PRD (and the relevant satellite) before coding (no silent assumptions) |
| Database | **§27** is the canonical table/column list for Phase A (SQLite + Supabase). SMS columns/status values are specified in `PRD/PRD-sms.md` and merged into §27 when the SMS slice ships |
| UI / visual design | **Product target:** PRD **§28**. **As-built look & feel:** [`docs/UI.md`](../docs/UI.md) + `ui/theme/tokens.ts` (if §28 ≠ code, close the gap — agents match **code** / `docs/UI.md` when shipping screens) |
| **As-built inventory** | **Single file only:** `docs/IMPLEMENTATION.md` (do **not** split into multiple implementation docs without owner approval) |

### 0.1 Mandatory: keep `docs/IMPLEMENTATION.md` in sync

**Requirement:** Whenever implementation changes **user-visible behaviour**, **screens**, **options**, **edge cases**, **seeds**, or **what is / is not shipped**, the agent (or human) **must update `docs/IMPLEMENTATION.md` in the same body of work** as the code change. Shipping code without updating the inventory is incomplete.

| Must update when… | Examples |
|-------------------|----------|
| A screen is added, removed, or reworked | New Settings tile; transaction form; route change |
| Options / pick lists change | New date format; period choices; filter chips |
| Edge cases / validation / delete rules change | Two-step delete copy; Others protected; unique-name errors |
| Status of a PRD area changes | Stub → shipped; partial → done; feature deferred |
| Seeds or defaults change | Starter categories, system types |
| Shared chrome patterns change | Footer buttons, WarningDialog, manage-list recipe |

| Do **not** put in IMPLEMENTATION.md | Put in… |
|-------------------------------------|---------|
| Future product rules / “should” | This PRD |
| Speculative designs | PRD §28 / design-app only after locked |
| Ticket checklists | `.scratch/phase-a/` |

**How to update (minimum):**

1. Status matrix (§1 in IMPLEMENTATION.md)  
2. Affected screen / option sections  
3. “Not implemented” list if something moved on or off  
4. **Last inventory** date at top of IMPLEMENTATION.md  

**Handoff / Done definition for vibe-coding:**  
Feature is not done until **(a)** code works, **(b)** tests if required, and **(c)** `docs/IMPLEMENTATION.md` reflects the new as-built behaviour. Prefer one sentence in the commit/PR body: “Updated IMPLEMENTATION.md for [screen/area].”

---

## 1. Executive summary

Build a **mobile-first personal finance app** for individuals with:

- Trustworthy **running balances** (per line, recalculated after changes)
- First-class **Excel import/export** on Android (template; split transaction vs masters import; export with optional masters; all-or-nothing per import action; preview)
- **Recurring** templates with catch-up on correct dates
- **Master data** (categories, subcategories, payment modes, tags, payee/payer) with **Global or Account-wise scope per type**
- **Reconciliation** checkbox (marker only)
- **Copilot Money–inspired** dark UI
- **Subscription freemium** (lifetime create limit; numbers configurable)

**Not this product:** business multi-user, client books, GST invoicing, employee claims, CA firm tools.

---

## 2. Glossary (ubiquitous language)

Use these words only as defined. Avoid synonyms in code and UI.

| Term | Meaning |
|------|---------|
| **User** | One person; one personal ledger |
| **Account** | Money bucket with opening balance + as-of date; has optional **account type** |
| **Account type** | User-managed label for an account (seed: Bank, Cash, Wallet, Credit card). **Name is the natural key** (no separate type id required). Stored on `accounts.type` as that name, or **null/blank** if cleared / type deleted. Card behaviour via `is_credit_card` on the type row — not only the label text |
| **Transaction** | One money event: income, expense, or transfer |
| **Transfer** | One record moving money between two of the user’s accounts (not income/expense) |
| **Running balance** | Balance of an account **after** a given transaction in sort order |
| **Opening balance** | Starting point for an account as of a date |
| **Billing cycle day** | Credit card only: day of month (1–31) when the statement **closes** |
| **Statement period** | Inclusive span from **day after previous close** through **this close day** (e.g. cycle 15 → 16 previous month to 15 current month) |
| **Payment grace period** | Credit card only: whole **days after statement close** until payment is due (typical **18–20**). **Not** a day-of-month (avoids 30/31-month bugs). Stored in column `payment_due_day` |
| **Master** | Selectable list item: category, subcategory, payment mode, tag, payee/payer |
| **Category** | Income or expense bucket label; parent of zero or more **subcategories** |
| **Subcategory** | Optional child of **exactly one category** (category-specific). Not a free-floating list. On a transaction, subcategory must match the selected category (or be empty). System **Others** has **no** subcategories |
| **Global (master scope)** | Master visible for all accounts |
| **Account-wise (master scope)** | Master belongs to one account only |
| **Others** | System category; catch-all; user can select; cannot edit/delete/subcategorize |
| **Display id** | User-facing `T-000001` style reference |
| **Reconciliation tag** | Optional checkbox “I’ve matched this to my statement” — **no lock logic** |
| **Recurring template** | Rule that creates real transactions on a schedule |
| **Occurrence** | A real transaction created from a template |
| **Offline mode** | Data only on phone; full edit offline |
| **Online mode** | Cloud account; full edit only with internet; **view-only** offline from cache |
| **Create (freemium)** | Counting unit: each **transaction row** in the database (manual, import, recurring, **SMS**, etc.). Delete removes the row and frees a slot. Free-tier max is config (e.g. 100). See freemium §15; SMS detail in `PRD/PRD-sms.md` |
| **SMS candidate** | Android SMS that passed helper filters and awaits Add/Cancel — not a ledger row until Save (`PRD/PRD-sms.md`) |
| **SMS Helper** | Settings tile for all SMS keyword setup (global + per-account). Capture UI is Home/account SMS icons only (`PRD/PRD-sms.md`) |
| **List order** | User-controlled sequence of options in a pick list (Settings). Stored as integer **`sort_order`**. One-shot **A→Z** / **Z→A** rewrites positions; **drag-and-drop** rearranges; **all pickers** in the app show that sequence (§12.9) |
| **Amount calculator** | Full-screen (or full-modal) keypad used to **enter or compute** a money amount for any `AmountField`. User runs basic arithmetic, then **green tick** commits the result into the field or **red cross** discards and returns. See **§9.2c** / **§28.6** |

---

## 3. Goals and non-goals

### 3.1 Goals

- One person manages personal money with confidence.
- Excel workflows a CA would trust (template, validation, no partial import).
- Balances always explainable from opening + ordered transactions.
- Android quality bar; architecture ready for future web.
- Maintainable under full vibe-coding.

### 3.2 Non-goals (Phase A)

- Business / multi-entity accounting  
- Multi-currency conversion  
- Open banking / **SMS helper** (Phase B — `PRD/PRD-sms.md`) / AI chat  
- Web UI  
- Budgets, attachments, investments  
- Multi-device simultaneous edit  
- Offline **editing** in Online mode  
- Partial Excel import  
- Period lock / formal reconciling engine  

---

## 4. Target user

| Attribute | Definition |
|-----------|------------|
| Who | Individuals, especially salaried personal-finance users |
| Device | **Android first** (primary testing device) |
| Jobs | Log money, balances, transfers, Excel backup/import, statement matching marker, recurring salary/rent |
| Not | Companies, multi-client CA practice |

---

## 5. Product principles

1. **Money truth first**  
2. **All-or-nothing import**  
3. **Calculated balances only**  
4. **Human display ids; hidden technical ids**  
5. **Mode honesty** (Offline vs Online)  
6. **Masters intentional** (select from list; remarks free text only)  
7. **YAGNI with seams** (web/AI later without rewrite)  
8. **Libraries over reinventing the wheel** — prefer maintained open-source libraries for UI and infrastructure (date pickers, drag reorder, Excel, validation, etc.). Do **not** hand-build fragile custom stacks when a solid library fits. When several libraries could work, **compare and pick the one that best matches the product need** (Android-first UX, Expo compatibility, theming, maintainability). Switching a library for a better fit is allowed when justified; inventing one-off replacements is not.

---

## 6. Platform and architecture intent

### 6.1 Ship matrix

| Layer | Phase A | Later |
|-------|---------|--------|
| Android | Primary product | Ongoing |
| iOS | Same codebase OK; low priority QA | When needed |
| Web UI | Not built | Required eventually (shared domain; UI may be separate) |
| Cloud | Online mode only | Same |

### 6.2 Tech stack — **LOCKED** (reviewed for product fit)

This stack was reviewed against Android-first, Offline/Online modes, Excel, sellable auth, vibe-coding, and future web. **Do not switch stacks mid-project without an explicit PRD amendment.**

#### 6.2.1 Core choices

| Layer | Locked choice | Why |
|-------|---------------|-----|
| Language | **TypeScript** | Safer money/domain code; better AI-assisted coding |
| App framework | **Expo (managed) + React Native** | Android-first, one codebase, strong docs/AI support |
| Navigation | **Expo Router** | File-based routes; simple for vibe-coding |
| UI styling | **NativeWind v4** (Tailwind-style) | Copilot-like dark UI; easy prompting |
| Bottom sheets / modals | **@gorhom/bottom-sheet** | Confirm sheets, import preview, quick actions |
| Icons | **Lucide** (or equivalent maintained set) | No hand-drawn SVG sets |
| Local database | **SQLite via expo-sqlite** | Offline source of truth; Online view-only cache; large ledgers |
| Cloud backend | **Supabase** | Auth, Postgres, RLS per user — fits relational money data |
| Cloud client | **Official Supabase JS client** | Standard path |
| Server/async state (Online) | **TanStack Query** | Loading/error/cache without custom spaghetti |
| Validation | **Zod** | Same schemas for forms **and** Excel import rows |
| Dates / FY math | **date-fns** (this one only; do not also use Day.js) | No custom date arithmetic |
| Excel read/write | **ExcelJS** (preferred for templates/export) | Official template + export; validate import with Zod |
| Excel file I/O on device | **expo-file-system** + **expo-document-picker** + **expo-sharing** | Pick file, write `.xlsx`, share to Drive/WhatsApp |
| Money amounts in storage | **Integer minor units** (e.g. paise: ₹10.50 → `1050`) **or** a decimal library | **Never** raw JS floating point for money |
| Subscriptions (when charging) | Create-count + plan flags in DB now; **RevenueCat** + Play Billing when paywall goes live | Avoid building store billing from scratch |
| AI / SMS | **Not in Phase A** | **SMS product locked** → `PRD/PRD-sms.md` (Phase B). AI chat still later |

**Excel license note:** If using SheetJS instead of ExcelJS, obtain a **commercial license** before selling. Prefer **ExcelJS** unless SheetJS Pro is purchased.

**Explicitly rejected as Phase A default:** Flutter, web-only PWA, Firebase-as-primary-DB, WatermelonDB (unless sync needs explode later), AsyncStorage-as-ledger, custom Node server.

#### 6.2.2 How Offline / Online maps to the stack

| Mode | Source of truth | Stack behavior |
|------|-----------------|----------------|
| **Offline** | Local **SQLite** only | Full CRUD, import, export; no Supabase required day-to-day |
| **Online + network** | **Supabase Postgres** | Auth session; read/write cloud; refresh local cache per **§7.2.1** |
| **Online + no network** | Last **SQLite/cache** snapshot | **View-only**; banner; no mutating ops (read-only export of cache allowed) |
| **Devices (v1)** | One active device | No multi-writer sync engine in Phase A |

Do **not** build a generic offline-edit CRDT/sync system in Phase A.  
**When sync runs (Online):** see **§7.2.1** (canonical).

#### 6.2.3 Future web (seam only)

- Reuse **`domain/*`** (money, masters, recurring, freemium, import validation).  
- Web UI may be Expo web or a separate web app later — **not** Phase A.  
- Online users already live in Supabase → web attaches to same project.

#### 6.2.4 Stack change policy

Product rules in this PRD outrank libraries. Swapping a small library is allowed only if behavior stays identical. Swapping **Expo → Flutter** or **Supabase → Firebase** requires a written PRD amendment and owner approval.

### 6.3 Hard seams (modules) — clean architecture

Implement as **separate modules** (names illustrative):

| Module | Responsibility | Must not do |
|--------|----------------|-------------|
| `domain/money` | Signed deltas, running balance, ordering, minor-unit conversion, amount display/parse, calculator eval | UI, Excel I/O, Supabase calls |
| `domain/dates` | ISO calendar dates, display/parse formats, statement period, payment grace | UI layout, SQLite |
| `domain/listOrder` | Dense `sort_order` assign, alphabetical plan (`planAlphabeticalListOrder` flat + partitioned), next order | Persistence SQL, screens |
| `domain/masters` | Others rules, subcategory↔category match, master-type vocabulary (scope conversions later) | Screens, SQLite cascades |
| `domain/recurring` | Next due, catch-up list, template rules | Direct UI layout |
| `domain/freemium` | Create counting, limit checks | Hardcoded store UI only |
| `importExport/excel` | Parse, validate (Zod), template, export workbook | Balance math (call domain) |
| `storage/local` | SQLite persistence (Offline + cache): accounts, account types, masters CRUD, seeds, dense reorder, write queue | Business rules (call domain) |
| `storage/cloud` | Supabase auth + Postgres access | Business rules |
| `storage/mode` | Offline vs Online adapter selection + onboarding mode gate | Ledger CRUD |
| `ui/*` | Screens + shared chrome only; call domain/storage | Reimplement money/master rules |
| `ui/emoji` | Normalize/resolve master + account emoji (legacy Ionicon map) | Persistence |

**Depth / seams (codebase-design):** Prefer **deep modules** — small **interface**, lots of **implementation**. Callers and tests cross the same **seam**. Do not put business rules in screens or re-layer thin pass-through wrappers. See **§6.4** for the as-built depth map and next deepenings.

**Rule:** UI never recalculates balances with ad-hoc code; it calls `domain/money`.

**Rule:** Excel module validates with Zod then calls domain + storage to commit — never writes balances by hand.

**Rule:** Master delete/edit guards (Others, subcategory parent match) live in **`domain/masters`**; SQLite cascades live in **`storage/local`**.

**Rule:** Icon storage is a **single emoji grapheme** (or null) for accounts, categories, subcategories, payment modes, and payees. Normalize at the UI/storage boundary via `ui/emoji` — never store Ionicons key strings as the product authority (legacy keys may migrate to emoji).

---

### 6.4 Module depth map (codebase-design — living)

Vocabulary: **module** (interface + implementation), **interface** (everything a caller must know), **seam** (where the interface lives), **adapter** (satisfies a seam), **depth** (leverage at the interface).

#### 6.4.1 Deep modules (keep deepening; test at the interface)

| Module | Interface (small surface) | Hidden implementation (depth) | Dependency class |
|--------|---------------------------|-------------------------------|------------------|
| `domain/money` | `parseAmountToMinor` / `formatMinorAmount` / `currentBalanceMinor` / display helpers | Grouping rules, integer minor units, color roles | In-process pure |
| `domain/dates` | ISO ↔ display, statement period, payment grace | Civil calendar, clamping, weekday | In-process pure |
| `domain/listOrder` | `assignDenseSortOrders`, `planAlphabeticalListOrder`, `applyAlphabeticalSortOrders`, `nextSortOrder` | Dense rewrite math; flat + partitioned A→Z plan (display rows + reorder id groups) | In-process pure |
| `domain/masters` | `assertCan*`, `subcategoryMatchesCategory`, `MasterType` | Others invariants | In-process pure |
| `storage/local` (per entity) | `list*`, `create*`, `update*`, `delete*`, `reorder*`, impact counts; thin `sort*Alphabetically` = domain plan + `reorder` | Zod at write, unique errors, cascades, dense SQL | Local-substitutable (SQLite in tests) |
| `storage/local/dbWrite` | `runDbWrite`, `withDbTransaction` | Serial write chain; safe BEGIN/COMMIT/ROLLBACK | Internal seam |
| `storage/local/denseSortUpdate` | `buildDenseSortOrderUpdate` | Table whitelist + SQL fragment | Internal seam |
| `ui/hooks/useManageSortableList` | `fetchRows` + `reorder` + `getSortKey` (+ optional `getSortPartition`) | Focus load; **A→Z = plan → paint → dense reorder** (same writes as drag); drag write chain | In-process + injected storage |
| `ui/components/MasterEditorModal` | name + optional emoji + soft footer + children slot | CenteredOverlay chrome, keyboard scroll | UI shell |
| `ui/components/ManageSortableList` | `renderBody` + drag callbacks | sortables grid, system/custom chrome, embedded mode | UI shell |
| `ui/emoji/masterEmoji` | `normalizeMasterEmoji` / picker constants | Legacy Ionicon map, grapheme cut | In-process pure |

#### 6.4.2 Acceptable thin modules (do not “deepen” into gods)

| Module | Why thin is OK |
|--------|----------------|
| Screen routes under `app/**` | Composition: load → call storage → render shared chrome. Keep **thin**; push rules into domain/storage |
| `storage/mode` today | Mode flag only (AsyncStorage). Becomes a real **adapter seam** when Online has a second path |
| `domain/money/currentBalanceMinor` | Stub until ticket 05; deepen **in place** when running balances ship — do not fork a second balance API |

#### 6.4.3 Planned modules (not built — keep empty until needed)

| Module | When | Interface intent |
|--------|------|------------------|
| `domain/money` running-balance engine | Ticket 05 | One function: ordered deltas + opening → balances / ledger lines |
| `storage/local/transactions` | Ticket 05 | CRUD + dual-account transfer + display-id allocation |
| `domain/recurring` | Ticket 10 | Catch-up list + pattern next-due |
| `domain/freemium` | Ticket 12 | `canCreate(n)` / remaining |
| `importExport/excel` | Ticket 09 | validate workbook → domain commit |
| `storage/cloud` | Ticket 11 | Same logical ops as local behind mode adapter |

#### 6.4.4 Seam discipline (mandatory)

1. **One adapter = hypothetical seam.** Do not invent `IRepository` ports until Online + Offline (or test double) need two adapters. Today Offline SQLite is the only ledger adapter — tests open the real SQLite schema.
2. **Interface is the test surface.** Prefer tests on `domain/*` and `storage/local` public functions over testing private SQL strings.
3. **Deletion test.** If removing a helper only deletes a pass-through, delete the helper; if complexity would scatter across screens, keep the module.
4. **Internal vs external seams.** `dbWrite` / `denseSortUpdate` stay **internal** to storage — screens must not import them.
5. **Replace, don’t layer.** When ticket 05 deepens balances, extend `domain/money` + storage; do not leave screens computing opening-only math beside a second engine.

#### 6.4.5 UI module map (chrome depth)

| Concern | Deep shared module | Screens must not… |
|---------|-------------------|-------------------|
| Tokens | `ui/theme/tokens.ts` (`colors`, `moneyFlow`, `settingsSectionAccents`) | Invent neon footer fills or second palettes |
| Brand | `ui/branding.ts` `APP_NAME` | Hardcode product name |
| Confirms / notices | `WarningDialog` + `useNoticeDialog` | Parallel confirm systems; prefer over `Alert` for in-app chrome |
| Overlay shell | `CenteredOverlay` | One-off full-screen modals with different dim/card |
| Manage lists | `ManageListToolbar` + `ManageSortableList` + `useManageSortableList` (plan + reorder; not a separate sort SQL path) | Hand-roll drag or entity-specific A→Z that waits on DB before painting |
| Master CRUD modal | `MasterEditorModal` (+ `EmojiIconField`) | Different footer recipes per list |
| Account form | `AccountForm` + `buildAccountInput` | Duplicate Zod/card rules in routes |
| Money field | `AmountField` → future calculator screen | System keyboard as final product entry |
| Date field | `DateField` + `react-native-ui-datepicker` | System date dialog as primary UX |

#### 6.4.6 Known design debts (document, then close on purpose)

| Debt | Impact | Close when |
|------|--------|------------|
| Mode in AsyncStorage **and** `user_profile.data_mode` | Dual sources for mode | Ticket 11 / profile-as-authority |
| Online mode selectable but not cloud-wired | Dishonest “Online” until A10 | Ticket 11 |
| `currentBalanceMinor` throws if txs exist | Home/Accounts safe only with 0 txs | Ticket 05 |
| No `domain/transactions` validation module | Form rules will live in storage/UI until extracted | Ticket 05 |
| Home period not persisted to profile | Period choice forgotten | Ticket 08 |
| Amount calculator not shipped | Product rule §9.2c incomplete | Before txn forms |

---

## 7. Offline vs Online mode

Chosen **once at first setup**. No casual switching.

### 7.1 Offline mode

- All data on device.  
- Full create/edit/delete/import/export without internet.  
- Backup = Excel export (remind on home/settings).  
- Optional PIN.  
- Later: Offline → Online migration wizard (upload).  

### 7.2 Online mode

- Email + password; logout; forgot password.  
- Optional PIN.  
- **Online (has internet):** full read/write; cloud is authoritative; sync per **§7.2.1**.  
- **Cache:** full **mirror** of the user’s ledger on device after last successful sync (same logical schema as cloud — **§27.17**).  
- **No size/age window in Phase A:** do **not** drop old transactions or cap cache at e.g. 10 MB; offline view uses the full last snapshot so balances stay consistent.  
- **Offline (no internet):** **view-only** from that cache; banner; no add/edit/import/export that mutates (export of cached data **allowed** for backup — prefer allow read-only export).  
- **v1:** **one active device**.  

### 7.2.1 Online sync policy (canonical — Phase A)

**Recommended approach (locked):** **write-through on every successful change + full pull when the app comes online.**  
Simple, honest, matches one-device Online mode. No background timer, no offline-edit queue.

#### Goals

1. User never sees **“Saved”** unless the **cloud write succeeded** (save honesty — Option A).  
2. Phone SQLite is a **full mirror** after each successful sync path — safe for view-only offline.  
3. No multi-device merge, no CRDT, no “sync every N minutes” engine in Phase A.

#### When sync happens

| Event | What runs | Order / rule |
|-------|-----------|--------------|
| **Create / edit / delete** any user data (tx, account, master, recurring, settings that live in cloud) **while online** | **Push** that change | **1)** Write to **Supabase** → **2)** only if cloud OK, update **SQLite cache** to match → **3)** then show success. If cloud fails: **user-visible error**; stay on form; **do not** mark saved; **do not** leave cache ahead of cloud. |
| **Excel import** while online | **Push** (all-or-nothing) | Same as product import rules: validate → commit to **cloud** in one logical unit → on success **refresh cache** for affected data (or full pull) → then success. Failure: no partial cloud ledger; no “saved”. |
| **App launch** or app returns to foreground **with network** | **Pull** | Download authoritative cloud state into SQLite (**full mirror refresh**). If pull fails: keep **last good cache**; show a clear “couldn’t refresh” state; remain viewable offline from last good cache. |
| **Network returns** while app is open (was offline, now online) | **Pull** | Same full mirror refresh as launch. Editing only allowed after app knows it is online (and after pull attempt per implementation; prefer pull-then-edit when practical). |
| **Login / switch active session** | **Pull** (replace cache) | After auth OK, load cloud into SQLite. Do not reuse another user’s cache. |
| **Logout** | Clear or isolate cache | Do not show previous user’s ledger. |
| **User idle, no edits** | **No** required background sync | YAGNI — no periodic timer sync in Phase A. |
| **Online mode but no network** | **No push** | View-only; no mutating ops; no queue of offline edits. |

#### Explicit non-goals (Phase A)

- Offline **editing** with later upload/merge.  
- Partial cache (“last 90 days only” / “max 10 MB”).  
- Continuous background sync on a timer.  
- Multi-writer conflict resolution across devices.  
- Post-save **re-read every row** to prove the write (overkill); rely on cloud write success + correct cache update; tests cover save paths.

#### Save honesty (applies to Online writes)

- Success UI / navigate-away **only after** storage confirms the write path above.  
- Errors must be **visible** (no silent catch).  
- Offline-only mode is separate: success only after **SQLite** write OK (no cloud).

### 7.3 Mode change policy

| Direction | Policy |
|-----------|--------|
| Offline → Online | Migration wizard |
| Online → Offline | Rare; strong warnings |
| Free flip | Not allowed |

### 7.4 Delete cloud account

1. Urge Excel export.  
2. Strong confirm (e.g. type DELETE).  
3. Wipe server data for user.  
4. Tell user local cache may remain until app data cleared.  

### 7.5 Delete all local data (Offline or local wipe)

Two warnings; irreversible.

---

## 8. Phased roadmap

### Phase A — Solid core (large; build in slices §20)

Mode, auth, accounts, masters+scope, transactions+balances, transfers, refunds+link, reconcile checkbox, recurring, home period+stats, Excel, freemium hooks, English, dark UI.

### Phase C — Analysis

Charts, **CC statement visualization only**, attachments optional (product-locked in **`PRD/PRD-attachments.md`**), budgets.

### Phase B — Intelligence

| Slice | Spec | Notes |
|-------|------|--------|
| **SMS transaction helper (Android)** | **`PRD/PRD-sms.md`** (canonical) | Settings → SMS Helper keywords; Home + account SMS lists; live notify → Add form; amount/date/account pre-fill; full SMS attached; same form as manual; `status = sms` |
| AI quick-add | TBD later | Not specified in SMS PRD |
| Chat | TBD later | — |

**SMS summary (see satellite for full rules):** Android-only; setup only in Settings → SMS Helper; capture via Home header SMS icon and account SMS icon; keyword filters (expense/income/skip + per-account “must contain”); Full Rescan last **90 days** ∩ max **100** SMS (restores Cancelled; keeps Added while linked); live notify = system tray title (amount · account · date) + SMS body → Add form; Cancel/Add; normal transaction on Save with freemium row count; no email in this slice.

### Later cross-cutting

Web UI, multi-device edit, offline-edit outbox, drag reorder same-day.  
**(Excel masters import/export product-locked in §14 — implement when owner prioritises.)**

---

## 9. Accounts

### 9.1 Account types (user-managed — Option C)

Account type is **not** a fixed four-value enum forever.

| Rule | Detail |
|------|--------|
| **Storage of type list** | Table **`account_types`** (§27.3b). **Name** is the natural key per user (unique case-insensitive). No separate type UUID required. |
| **Storage on account** | `accounts.type` = type **name** text, or **null** (none/blank). |
| **Seed (system)** | **Bank**, **Cash**, **Wallet**, **Credit card** — `is_system = true` (cannot delete). **Credit card** has `is_credit_card = true`. |
| **User CRUD** | Create / rename / delete **non-system** types (Settings or Account-types manage screen). |
| **Rename** | Update type name **and** rewrite all `accounts.type` values that matched the old name (name is the key). |
| **Delete** | Remove type row; set every account that used it to **`type = null`**. If the account is no longer card-kind, clear card-only fields (`credit_limit_minor`, `billing_cycle_day`, `payment_due_day`). |
| **Card behaviour** | Driven by type’s **`is_credit_card`** flag (seed Credit card; user may mark other types as card when creating/editing the type). Card form fields + outstanding sign rules apply only when the account’s resolved type is card-kind. |
| **Blank type** | Allowed after delete or explicit None. Treat as **asset** (not card): no card fields; include in “liquid” Home totals with bank/cash/wallet-style accounts. |
| **List order** | Each type has **`sort_order`**. Manage screen: one-shot **A→Z** / **Z→A** + **drag-and-drop** (§12.9). |
| **Picker UI** | Overflow pills + **…** full chooser (§28.6) in **saved `sort_order`**, not forced alphabet. Account form uses **SelectField** (§28.4). |
| **Not Phase A** | Investment-specific product features (users may still invent a free-text type name “Investment” without special math). |

**Migration from older builds:** map stored codes `bank`→Bank, `cash`→Cash, `wallet`→Wallet, `credit_card`→Credit card; assign initial `sort_order` (seed default order or A→Z once).

### 9.2 Opening balance

| Field | Rule |
|-------|------|
| Opening balance | Required |
| As-of date | Required; **storage always ISO `YYYY-MM-DD`**; UI uses profile **date display format** (§9.2a) |
| Credit card copy | User enters **amount currently outstanding** (positive = outstanding); UI never says “owed” |
| Credit limit | Optional; card only; not required for balances |

**Display:** currency **symbol** (default ₹) + profile **amount display format** (§9.2a).  
**Storage (stack-locked):** integer **minor units** (e.g. paise) only — **never** raw JS floats for ledger math. Convert at UI and Excel boundaries.

### 9.2a Display preferences (profile — UI only)

Stored on `user_profile`. **Never rewrite** ledger dates or money storage when prefs change.

| Preference | Column | Allowed values | Default | Effect |
|------------|--------|----------------|---------|--------|
| **Date display format** | `date_display_format` | `DD-MM-YYYY` · `DD-MMM-YYYY` · `YYYY-MM-DD` · `MM-DD-YYYY` | `DD-MM-YYYY` | All date **labels** and date **text entry** parse/show in this format; optional weekday on helpers (e.g. `15-Mar-2026 · Sun`) |
| **Amount display format** | `amount_display_format` | `indian` · `western` · `integer` | `indian` | Grouping/decimals for amount **fields and money text** only |

**Amount formats:**

| Mode | Rule |
|------|------|
| `indian` | Indian grouping (e.g. `1,23,456.78`); max **2** decimals |
| `western` | Western grouping (e.g. `123,456.78`); max **2** decimals |
| `integer` | Whole minor-unit display as whole currency units only (no decimals in input) |

**Domain modules:** `domain/dates` (ISO storage + display/parse), `domain/money` (minor units + amount input/display + calculator eval).

### 9.2b Credit card statement fields (Phase A form + storage)

Card-only optional fields (balances do **not** depend on them):

| UI label | Storage | Rule |
|----------|---------|------|
| **Billing cycle day** | `billing_cycle_day` INTEGER 1–31 | Statement **close** day of month. Short months clamp (e.g. 31 → last day of month when computing examples). |
| **Payment grace period** | `payment_due_day` INTEGER **1–45** | **Days after statement close** until due (typical **18** or **20**). Historical column name kept for schema continuity; **value is grace days, not day-of-month**. |
| **Credit limit** | `credit_limit_minor` | Optional minor units |

### 9.2c Amount calculator (entry for every amount field)

**Goal:** When the user taps any **amount** control, open a **calculator-style screen** so they can type and compute the value (split bills, tips, multi-item totals, etc.), then accept or discard the result.

| Rule | Detail |
|------|--------|
| **Where it applies** | **Every** amount control built on `AmountField`: transaction amount (income / expense / transfer), account **opening balance** / **outstanding**, **credit limit**, and any future amount field that reuses the same component. |
| **Open** | **Tap** the amount field (display row with currency prefix). Opens the calculator screen/modal. **Do not** use the system decimal keyboard as the primary amount editor. |
| **Seed** | Opening the calculator loads the **current field value** (0 / empty if blank). User can clear and start over. |
| **Operations** | Basic four: **+ − × ÷** (display as `+` `−` `×` `÷` or `*`). Sequential calculator is fine (e.g. `120 + 30 ÷ 2` evaluated left-to-right **or** with standard operator precedence — **lock one** in implementation and keep it consistent; prefer **left-to-right chain** like a simple phone calculator for predictability). |
| **Equals / live result** | Show a clear **running / final result** as the user calculates (expression line optional; result line required). `=` evaluates pending op. |
| **Negative results** | **Allowed.** Final calculator result may be **negative** (e.g. refunds, adjustments). Provide a clear way to enter negatives (unary **±** / sign toggle and/or subtraction that yields a negative). |
| **Green tick (confirm)** | Commits the **current result** into the amount field (formatted per `amount_display_format`), then **closes** the calculator. That value becomes the form draft amount. |
| **Red cross (discard)** | **Does not** change the amount field. Closes calculator; previous field value remains. |
| **Precision** | Display and commit follow profile amount format: max **2** decimals (`indian` / `western`) or whole units (`integer`). Intermediate calc may keep more precision until commit, then **round half-up to the display precision** (and to minor units when the form saves). |
| **Invalid states** | Division by zero (or non-finite result): show inline error; **green tick disabled** until result is a finite number. |
| **Form validation after commit** | Calculator may accept a signed result; **downstream form rules still apply** on Save (e.g. transfer amount must be **> 0**). Invalid-for-type values stay in the field until the user fixes them or cancels the form — calculator does not re-block negatives that the field type allows (expense refunds, signed income, etc.). |
| **Math library** | Evaluate with **decimal-safe** arithmetic (same stack rule as money: no IEEE float as the money authority). `domain/money` (or a thin helper next to it) owns parse → compute → format for commit. |
| **No persistence** | Calculator state is ephemeral; only the confirmed amount is stored on the form / later on save. |

**Not in Phase A:** scientific keys, memory (M+/MR), currency conversion, history of past expressions, percent key (optional later).

**Live helpers on Add/Edit account (card):**

1. **Statement period** (when cycle day valid): e.g. cycle **15** → *Statement period: 16 of previous month to 15 of current month*.  
2. **Payment due example** (when cycle day **and** grace days valid): e.g. *Due 20 days after statement (e.g. statement 15 Mar 2026 → due 4 Apr 2026)* — uses civil calendar add-days so month lengths are correct.

**Domain:** `domain/dates/statementPeriod.ts`, `domain/dates/paymentGrace.ts`.

### 9.3 Balance sign convention (locked for implementers)

**Asset accounts** (bank, cash, wallet): higher balance = more money you have.

**Credit card:** balance number means **outstanding** when positive (UI never says “owed”).

| Event on card | Effect on card running balance |
|---------------|--------------------------------|
| Opening “I owe 12,000” | Start at **+12,000.00** |
| Spend (expense, card outflow) | **+** expense amount |
| Refund (negative expense) | **+** (negative amount) → reduces outstanding |
| Payment (transfer **to** card) | **−** transfer amount |
| Overpayment | Balance can go **negative** (credit). Show the number as-is (e.g. −500.00). User may interpret as overpaid; optional “Cr” label later. |

**Asset effects:**

| Event | Effect on asset running balance |
|-------|----------------------------------|
| Income into account | **+** income amount |
| Expense from account | **−** expense amount (negative expense increases balance) |
| Transfer out | **−** transfer amount |
| Transfer in | **+** transfer amount |

### 9.4 Delete account

- Deletes account **and all its transactions** (including both sides of transfers that touch it).  
- **Two warnings** + urge Excel backup.  
- Cannot undo.  
- Recalculate running balances on any remaining accounts affected.  

### 9.5 New account when masters are Account-wise

- For each master type still **Global**: new account sees global lists.  
- For each master type **Account-wise**: new account starts with **empty** user lists, except system **Others** (categories) always available.  
- User adds masters per account via Settings.  

---

## 10. Transactions

### 10.1 Types

| Type | Meaning |
|------|---------|
| `income` | Money in |
| `expense` | Money out; refunds = **negative expense amount** (no refund toggle) |
| `transfer` | Between own accounts; not income/expense; **no category** |

### 10.2 Amount storage (canonical)

Amounts obey §9.2 storage rule (integer minor units or decimal lib; never raw floats). UI/Excel always **2 decimal places**. **Entry UI:** amount calculator (§9.2c / §28.6) for all amount fields.

Store **exactly one** amount role per type (others 0):

| Type | Populated field | Others |
|------|-----------------|--------|
| income | `income_amount` (>0 typical; negative allowed only if product allows clawback — **allow signed**, 2 decimals) | expense=0, transfer=0 |
| expense | `expense_amount` (positive spend; **negative = refund**) | income=0, transfer=0 |
| transfer | `transfer_amount` (>0) | income=0, expense=0 |

Do **not** let two amount columns be non-zero on one row.

Optional: `cashback_percentage`; `cashback_amount` **always calculated** when % set (do not trust import of cashback_amount as authority).

### 10.3 Account fields by type

| Type | Outflow account | Inflow account | Category |
|------|-----------------|----------------|----------|
| expense | **Required** (money leaves) | Empty | **Required** (user or Others) |
| income | Empty | **Required** (money enters) — store as inflow_account_id | **Required** |
| transfer | **Required** (from) | **Required** (to), ≠ from | **Empty / null** |

### 10.4 Optional fields

- Payment mode, tags (0..n), payee/payer, remarks, cashback %, linked transaction (refunds), reconciliation flag  
- Attachment: **not Phase A**

### 10.4a Dynamic label — payee / payer field

Same stored master (`payees`); **label changes by transaction type**:

| Type | Field label |
|------|-------------|
| Expense | **Payee / Merchant** |
| Income | **Payer / Source** |
| Transfer | **Payee / Payer (Optional)** |

### 10.4b Add / edit transaction form layout (Phase A)

Canonical visual rules: **§28**. Summary:

- **Account** control **above** Income / Expense / Transfer type control.  
- Category + subcategory **side by side** (disabled/hidden for transfer).  
- Amount + date on one row where space allows; date **display** `YYYY-MMM-DD` + weekday (e.g. `2026-Jul-28 · Tue`). Storage remains ISO `YYYY-MM-DD`.  
- Tags as **pills**; remarks = **large multi-line** box.  
- Masters show a **single leading icon** (not duplicated in the text).  
- Subtle **full-screen background tint** by type (expense soft red, income soft green, transfer soft blue).  
- **Link to original** block near end, **immediately before** reconcile control.  
- Reconcile = matched to statement (marker only).  

### 10.5 Running balance display

- Each ledger line shows running balance **after** that line for that account.  
- Transfer appears on **both** accounts with each side’s running balance.  
- Any create/edit/delete/import/recurring post → recompute from opening for affected account(s) in sort order.  

### 10.6 Sort order

1. `transaction_date` (date, and time if present)  
2. If same timestamp/date-only: `created_at` ascending  
3. Excel import without times: assign stable order = **file row order** for that date (store sequence or created_at increments)  

### 10.7 Display id

- Format `T-` + zero-padded sequence per user (`T-000001`…).  
- Never reuse after delete.  
- Not user-editable.  
- Export includes; import assigns new.  

### 10.8 Refund link

**Storage (one-way):** only the linking transaction stores `linked_transaction_id` → original. No second column on the original.

| Rule | Detail |
|------|--------|
| Direction | Child (usually refund) → original. **Many children may point to one original** (many → one). |
| Per child | Optional; **at most one** linked original (`linked_transaction_id` null or one FK). |
| Meaning | **Reference only** — does not auto-change amounts or balances by itself. |
| Set link | Search overlay keeps form draft; filter by remarks, date, amount, tags, payment mode, payee; show `T-…`; pick one. |
| Shortcut | “Add refund” from original **pre-fills** link on the **new** refund. |
| Form placement | On Add/Edit form: **Link to original** block sits **before** reconcile (see §10.4b / §28). |

#### 10.8.1 Reverse visibility on the original (**locked — Option B**)

When any transaction(s) link **to** original **A**, opening **A** (transaction **detail** / view screen) **must** show that related links exist.

| Surface | Phase A requirement |
|---------|---------------------|
| **Original detail (required)** | Section **“Linked transactions”** (or equivalent plain label). Lists every tx where `linked_transaction_id = A.id`. Show at least: `T-…`, date, amount, short type/remarks. **Tap** opens that transaction. If none, **omit** the section (or show empty only if product prefers — prefer **omit when empty**). |
| **Child detail / edit (required)** | Shows the single **linked original** (`T-…`); tap opens original. Clear/change link on edit as today. |
| **Ledger list (not required Phase A)** | No mandatory “has links” badge on list rows (YAGNI). Detail is enough. |
| **How reverse is found** | **Query** by `linked_transaction_id` (index already in §27). Do **not** store a reverse array on the original row. |
| **Delete original** | Product already hard-deletes txs per rules. If original is deleted while children still point at it: **clear** children’s `linked_transaction_id` (or block delete until unlinked — **prefer clear links** so delete stays simple). Document in implementer notes for A6. |
| **Online cache** | Reverse list is derived from cached rows the same as any other query; no special sync field. |

### 10.9 Reconciliation tag

- Boolean; default false.  
- No lock / no block on edit.  
- **Import template: no column**; imports → false.  
- **Export: include column** (TRUE/FALSE or Yes/No).  

### 10.10 Delete one transaction

One confirm → delete → recalculate.

### 10.11 Source / status (manual / recurring / SMS / later AI)

`status` on `transactions`: `manual` | `recurring` | `sms` | (later: `ai`)

| Source | When set |
|--------|----------|
| `manual` | User typed, Excel import, or **SMS detached** after save |
| `recurring` | Spawned from a recurring template |
| `sms` | Saved from SMS helper **with SMS body still attached** |
| `ai` | Reserved — not specified yet |

Import → `manual`. Recurring posts → `recurring`.

**SMS full product rules** (filters, lists, live notify, attachment field, Android-only): **`PRD/PRD-sms.md`**.  
Phase A may store only `manual` | `recurring` until SMS UI ships; schema already allows `sms` + `sms_body`.

### 10.12 Transactions list (ledger) UI

Canonical visual rules: **§28**. Summary:

- Day headers: calendar date + **weekday** (Mon, Tue, …).  
- Compact cards (~**≥10 visible** on a typical phone list area without excessive chrome).  
- Header: title + **search icon** and settings icon (not a permanent full-width search bar). Compact filter row.  
- Each card: leading icon (subcategory if set, else category; transfer uses transfer icon) +  
  1. **Category · Subcategory** (highlight) | **T-id** top right  
  2. **Payment mode · Payee** (muted secondary color) | **Amount** (+ green / − soft red)  
  3. **Notes** one line | tag pill(s) + running balance  
- Card surface tinted by type (expense / income / transfer). Tags colored by type family.  

---

## 11. Home screen

### 11.1 Account cards

- Each account with **current** running balance (as stored/computed).  
- **No “owed” wording** on credit cards — show the signed amount only.  
- **Color:** positive balances **green**; negative balances **soft red/pink** (see §28 tokens).  
- No forced “assets − dues” net-worth formula.  
- For the **selected period**, each card also shows **Income / Expense / Transfer**:  
  - amount for that account in period, and  
  - **transaction count** for that type (e.g. `3 txns`).  

### 11.2 Period stats (on cards)

Per account, for selected period:

- **Income** = sum of income amounts touching that account in period + count  
- **Expense** = sum of expense amounts (incl. negatives → net) + count  
- **Transfer** = sum of transfer amounts involving that account + count  

(Global home totals optional; per-card I/E/T is required.)

### 11.3 Period picker

| Option | Rule |
|--------|------|
| Day | That calendar day |
| Week | Monday start |
| Month | Calendar month |
| Year | Financial year; **default start month April** (Settings) |
| Custom | Single date or range; **max 360 days** |

- Control is a **dropdown** (not a row of period chips).  
- **Remember last choice.**  
- **First launch:** current month.  
- Balances on cards = **current**, not period-end.  

### 11.4 Search on Home

- Search field on Home (payee/merchant/payer, remarks, T-id, etc.) — filters recent activity / navigation into ledger results as implemented.  

---

## 12. Master data

### 12.1 Types

Categories, subcategories, payment modes, tags, payee/payer.  
**Account types** are a separate list (§9.1) with the same **list-order** rules (§12.9).  
**Accounts** (money buckets) also support optional **emoji icon** and **list order** for Home/Accounts screens.

### 12.2 Settings + form UX

- Full CRUD in Settings for each master (and for account types) — reached via **Settings tiles** (§12.10 / §28.7), not as long expanded lists on the root Settings screen.  
- Each manage list supports **list order** (§12.9): **A→Z** / **Z→A** one-shot + **drag-and-drop**.  
- Add/Edit transaction: **searchable dropdowns** (type to filter); **must select existing**; options ordered by saved **`sort_order`**.  
- Subcategory picker options = **only subcategories of the currently selected category** (empty if none / if category is Others). Changing category clears subcategory if it no longer belongs.  
- Add/Edit account type picker and tag pills: same saved order (§28.4 / §28.6).  
- **Manage** control beside each field → the **detail Settings screen** for that list (not the root Settings page dump).  
- **No create-on-type** on the form.  
- **Remarks only** free text + suggestions from past remarks.  
- **Icons (unified emoji — locked):** categories, subcategories, payment modes, and payees store a **single emoji grapheme** (or null) in `icon` — same scheme as accounts. Edit via shared **`EmojiIconField`** (type/paste + 30 quick picks + red × clear). Normalize with `ui/emoji/masterEmoji` (`normalizeMasterEmoji`). Show **once** as leading glyph in lists/pickers (never emoji duplicated in the name text).  
- **Account icon:** same emoji control in `accounts.icon`; type-default emoji when empty on lists/cards (`resolveAccountEmoji`).  
- **Tags:** name only (no icon column).  
- **Legacy:** old Ionicons-style keys may still appear in older rows; normalize/map to emoji at read/display — do not seed new Ionicon keys.  

- Ledger list icon resolution: **subcategory emoji if set, else category emoji** (§10.12 / §28).  

### 12.3 Tags

Multiple per transaction; from master list only.

### 12.4 Payment mode

Optional. Delete → warn → **clear** on transactions.

### 12.5 Payee/payer and tags delete

Same pattern as payment mode: warn → **clear / remove tag links** on transactions (do not block delete).  
(Categories use Others reassignment instead.)

### 12.6 Subcategory delete

Warn → set subcategory null on affected txs → delete subcategory.

### 12.7 Categories and subcategories (parent / child)

- Categories: income vs expense type.  
- Starter pack (seed at first run).  
- **Others:** system; selectable; no edit/delete/**no subcategories**; always available.  
- Delete user category → warn → move txs to **Others** → delete.  
- No system category “Transfers”. Custom name “Transfer” allowed under income/expense.  

**Subcategories are category-specific:**

| Rule | Detail |
|------|--------|
| **Parent** | Every subcategory row has required `category_id` → one parent category. |
| **Not global list** | There is **no** flat “all subcategories” independent of category for pickers. Manage UI may show subcategories **grouped under** (or filtered by) parent category. |
| **On transaction** | User picks category first (or together); subcategory choices are **only** children of that category. |
| **Mismatch** | If category changes, clear subcategory when it does not belong to the new category. |
| **Storage** | `transactions.subcategory_id` null allowed; when set, domain/storage must ensure it points at a subcategory whose `category_id` matches `transactions.category_id`. |
| **Order** | `sort_order` is **within parent category** (§12.9). A→Z / drag on a subcategory list only reorders siblings under that parent. |
| **Others** | Cannot add subcategories under system Others. |

### 12.8 Global vs Account-wise (Phase A full)

**Five product switches** on Settings → Master scope:

| Switch | Covers |
|--------|--------|
| **Categories & subcategories** | Both types always share the same scope (one toggle) |
| Payment modes | Independent |
| Tags | Independent |
| Payees | Independent |
| Cashback rates | Independent |

DB still stores a scope row per master type (including separate `category` and `subcategory` rows); conversion always flips the category family together.

| Scope | Storage intent |
|-------|----------------|
| Global | `account_id` null / GLOBAL |
| Account-wise | `account_id` = specific account |

**Default for new users:** all types **Global** + seeds.

**Switch Account-wise → Global:** warn → unique names (per type rules) become global → re-point FKs → remove redundant account-wise rows.  
**Switch Global → Account-wise:** warn → **clone** full global set to **each** account → re-point txs to that account’s clones. For categories, clone includes the subcategory graph under each account’s category clones.

**Dropdown resolution:**

| Tx type | when Account-wise |
|---------|-----------------|
| Expense | Masters for **outflow** account |
| Income | Masters for **inflow** account |
| Transfer | No category; mode/tags/payee from **outflow (from)** account |

Subcategory must belong to selected category and be valid in scope (**category-specific** — §12.7).

### 12.9 List order (canonical — all pick lists)

Applies to every user-facing **option list** that is stored as rows the user can manage:

| List | Table | Notes |
|------|--------|--------|
| Account types | `account_types` | §9.1 |
| Accounts (bucket list) | `accounts` | Home cards / account pickers / **Settings → Masters → Accounts** |
| Categories | `categories` | Per scope; Others remains in list, reorderable, not deletable |
| Subcategories | `subcategories` | Order **within parent category** (and scope) |
| Payment modes | `payment_modes` | |
| Tags | `tags` | |
| Payees / payers | `payees` | |

#### Storage

- Integer column **`sort_order`** (required; non-null) on each row above.  
- **Lower number = earlier** in pickers and manage lists.  
- **New row:** append at end → `sort_order = max(existing)+1` (or 0 if empty).  
- **Ties:** secondary sort by name A→Z only as a stable fallback; prefer renumbering after drag so orders are unique dense 0…n−1 or 1…n.

#### Manage UI (Settings / list manage screen)

| Control | Behaviour |
|---------|-----------|
| **A→Z** | **One-shot** sort: rewrite **all** `sort_order` values for that list (scope filter applied) so names are alphabetical ascending (case-insensitive). Does **not** stay in a sticky “alphabet mode” — order is saved until the user changes it again. |
| **Z→A** | Same, reverse alphabetical. |
| **Drag-and-drop / rearrange** | User reorders rows; on drop, **persist** new `sort_order` for every affected row. |
| After either | All app pickers immediately use the new order (same source query: `ORDER BY sort_order, name`). |

#### Implementation rule (A→Z ≡ drag persist path)

A→Z / Z→A is **not** a separate product mode or a one-off SQL path per master. At app level:

1. **Plan** new order in pure domain code (`domain/listOrder.planAlphabeticalListOrder`) — sort key + optional **partition** (e.g. category kind when listing All; subcategory parent).  
2. **Paint** the manage list **immediately** from the plan (same optimism as drag).  
3. **Persist** with the **same dense `reorder` UPDATE** drag uses (`sort_order` only, dense 0…n−1 per partition group).  

Do **not** block the UI on a cold DB round-trip before showing the sorted list. On persist failure, reload storage truth and show an error. Screens that cannot use the shared manage-list hook (e.g. grouped subcategories, accounts metrics list) must still call the **same domain plan + reorder** — no entity-only sort algorithm.

| List | Sort key | Partition |
|------|----------|-----------|
| Account types, accounts, tags, payees, payment modes | Name | None |
| Cashback rates | Numeric percent (stable string key e.g. zero-padded bp) | None |
| Categories | Name | **`kind`** when manage filter is All; none when one kind |
| Subcategories | Name | **Parent category** (siblings only) |

#### App-wide display rule

- **Every** dropdown, overflow pill row, sheet, and manage list for these tables shows options in **`sort_order`**.  
- **Do not** force permanent alphabetical order in pickers after the user has customized order.  
- Search/filter: filter the set, then keep relative **`sort_order`** among matches (do not re-alphabetize filtered results).

### 12.10 Settings information architecture (clean — groups → tiles → detail)

**Problem to avoid:** Root Settings must **not** dump every choice inline (e.g. all date formats as radio rows, all amount formats, full master lists). That is what the temporary Phase A Settings screen currently does for formats — **replace** that pattern.

**Target pattern (iOS / Android settings style):**

| Layer | What the user sees |
|-------|--------------------|
| **1. Root Settings** | **Grouped sections** with short titles. Under each group, **one row (tile) per setting or manage area**. Tile shows title + optional **current value summary** (e.g. `Date format` → `DD-MM-YYYY`) + chevron. **No** multi-option pickers expanded on this screen. |
| **2. Detail screen** | User taps a tile → navigates (push) into a **dedicated screen** for that setting or list. **There** they change the value (radios, steppers, CRUD list, scope switch, etc.) and save / auto-save as appropriate. |
| **3. Nested manage** | List manage (categories, modes, …) may open add/edit forms from the list detail — still not from the root. |

#### Groups and tiles (Phase A target)

Exact labels can be polished; **structure** is locked:

| Group | Accent (Copilot) | Tiles (shipped / target) | Detail content |
|-------|------------------|--------------------------|----------------|
| **Data** | Action **blue** `#1c6cff` | Storage mode | Read-only mode explanation (Online wiring later) |
| | | Currency | ₹ · INR display only (Phase A; not editable yet) |
| **Display** | Accent **orange** `#f68002` | Date format | Options list + examples; pick one |
| | | Amount format | Options list + examples; pick one |
| **Masters** | Accent **green** `#00cc4b` | **Accounts** | CRUD + **flat** list order (§12.9 / §28.13) — **not** a bottom tab |
| | | **Account types** | CRUD + list order + card-behaviour toggle |
| | | **Categories** | CRUD + list order + emoji; kind filter; open → **Subcategories** |
| | | **Payment modes** | CRUD + list order + emoji |
| | | **Tags** | CRUD + list order (name only) |
| | | **Payees** | CRUD + list order + emoji |
| | | Master scope | Five Global / Account-wise switches (cat+sub paired) |
| **Intelligence** | Accent **purple** `#c084fc` | **Recurring** | Template list + add/edit/pause/stop (ticket **10**). **Only** place to create templates in Phase A |
| | | **SMS Helper** | Keyword setup + Full Rescan — **Phase B** (`PRD/PRD-sms.md`); same group as Recurring (see `prototype/sms-helper/`) |
| **Coming soon** | Accent **pink** `#ff33aa` | App PIN | Muted tiles until shipped |
| **Danger zone** *(later)* | Accent **red** | Wipe / delete | Warning flows |

**Subcategories:** not a root Settings tile. Reach via Categories row affordance or `/settings/subcategories` (optional `?categoryId=` to scroll/highlight parent). Manage UI is **grouped by parent category** (category boxes; drag within parent only).

**Navigation (app chrome):**

| Control | Phase A |
|---------|---------|
| **Bottom tab bar** | **Home** · **Settings** only. **No** Accounts / Masters tab. Future third tab: **CC Tracker**. |
| **Accounts manage** | **Settings → Masters → Accounts** only. Deep-link `/settings/accounts`. |
| **Add / edit account** | Stack routes under `accounts/new` and `accounts/[id]/edit` (header title = screen name). |

**Rules:**

1. Root = **navigation hub only** — groups + tiles + summary values.  
2. Editing happens **inside** the tile’s screen.  
3. Master CRUD and list-order toolbars live on **list detail** screens, not root.  
4. Subcategories managed **under a category** — never as a flat global list without parent.  
5. Same visual language as app: dark groups, Manrope, chevrons; **section accent colors** per §28.7; reuse tokens.  
6. Deep-links from forms open the **same** Settings detail routes, not a second UI.  
7. **Do not invent one-off chrome** for a screen — apply §28.0–28.5 first, then the per-screen section.  
8. **Confirms:** use **`WarningDialog`** for quantified destructive paths (not a parallel confirm system).

**Visual / UI system:** §28 (especially §28.0 global rules + §28.7 Settings).

---

## 13. Recurring

### 13.1 Model

Template + real occurrence transactions.

| Concept | Where the user sees it |
|---------|------------------------|
| **Template** (rule) | **Settings → Intelligence → Recurring** only (manage list + form) |
| **Occurrence** (posted money) | Normal ledger — Global / Home / account lists (`status=recurring`) |
| **Catch-up candidates** (not yet posted) | Full-screen **modal** on app open (§13.5) — not Settings |

### 13.1a Template management (Phase A)

| Rule | Decision |
|------|----------|
| **Create / edit / pause / stop templates** | **Only** via **Settings → Intelligence → Recurring** |
| **From existing transaction** | **Out of Phase A** — no “Make recurring” on tx detail |
| **Settings group** | **Intelligence** (purple accent `#c084fc`) — same group as **SMS Helper** (Phase B); pattern from `prototype/sms-helper/` Settings screen |
| **Tile** | **Recurring** — summary e.g. active template count; chevron → manage list |
| **Add path** | Recurring list → **Add** → template form (type, amounts, accounts, masters, pattern, start/end, optional name) |
| **Catch-up review** | **Not** a Settings tile (modal interrupt only) |

### 13.2 Patterns

- Daily  
- Weekly once (one weekday)  
- Weekly multi (any set of M–S)  
- Monthly once (day of month; missing day → **last day of month**)  
- Annually once  

### 13.3 Types

Income, expense, **or** transfer templates.

### 13.4 Schedule bounds

- Start date **required**  
- End date **optional** (null = until pause/stop)  

### 13.5 Catch-up

On app open / due processing:

- Compute **missed occurrences** with **scheduled dates** (not open date). Cap **24 candidates per template per open**.  
- **Never post silently.** Show **one** full-screen **modal** (overlay — not a permanent Settings / tab destination) that lists **all** pending candidates for this open — same chrome for **1 or many**.  
- **List chrome = Global Transactions** (day sections, Option E cards, account pills, type rail; virtualized). Candidates are not yet ledger rows; cards are previews until Accept / Edit→Save.  
- Per candidate actions:  
  - **Accept** — create as proposed (scheduled date, template fields).  
  - **Edit** — open transaction form prefilled (template + scheduled date); save creates; dismiss without save leaves the candidate in the list.  
  - **Cancel** — skip that scheduled occurrence (no write); advance past that due so it does not re-prompt next open.  
- Optional batch actions on the modal: **Accept all** remaining / **Cancel all** remaining (same per-item rules).  
- Closing the modal without resolving items = **defer** (no writes; same unresolved candidates offered again next open).  
- After accepts in the session, optional summary: “Created N recurring transactions.”  
- Free tier: each **accepted** post counts; if Accept / Accept all would exceed remaining → block with subscribe prompt (no silent partial freemium skip).  

### 13.6 Edit

- Edit occurrence = **instance only**.  
- Edit template = future only.  
- Pause/stop without deleting history.  

### 13.7 Excel

Recurring **templates** are not created or changed by Excel.  
Excel **may** create-missing **global masters** via **Import masters** (§14.6). Transaction import still does not invent masters.

---

## 14. Excel import / export

**UI / flow reference (product-locked):** `prototype/excel-masters/` (throwaway HTML; decisions live here).  
**Format sample workbooks (keep in sync with §14.4.1 + §14.7):**  
- `docs/samples/ExpenseManager-excel-template-v4.21.xlsx` — **documented** file: on each data/master sheet, **row 1 = Export? Yes/No**, **row 2 = Import? Yes/No**, **row 3 = headers**, row 4+ = samples (see `docs/samples/README-excel-masters-sample.md`).  
- `docs/samples/ExpenseManager-excel-template-import-ready-v4.21.xlsx` — **import-ready** (headers on row 1 only).  
**Official Download template (in app):** `buildTemplateWorkbook()` — import-ready shape only (Instructions + six master sheets with **Icon** where applicable + Data; **no** legend rows — headers on row 1).  
**As-built:** `docs/IMPLEMENTATION.md` §5.4a — transaction import/export shipped; export Data columns expanded; **Include masters** export toggle + master sheets with Icon; multi-sheet template; `validateMastersImport` / `commitMastersImport` seams. **Import masters** hub card / full wizard UI still open.

### 14.1 Scope

| In Excel | Out of Excel (use Full backup / Settings) |
|----------|-------------------------------------------|
| **Transactions** (sheet name **`Transactions`**) | Accounts, account types |
| **Global masters only:** categories, subcategories, payment modes, tags, payees, cashback rates | Master **scope** settings, prefs, recurring, SMS keywords |
| **Export-only columns on Transactions:** reconciled, time, running balances, SMS text, cashback amount (calculated), attachment names/size, timestamps, status, transaction id | Attachment **file contents** (use Attachments zip / Full backup story) |

- One official **workbook shape** (multiple sheets).  
- **Two independent import entry points** (transactions vs masters) — each button only reads its sheets.  
- Unknown / random sheet names are **ignored** (not an error).  
- Full app clone remains **Full backup** (`.embackup`), not Excel.

### 14.2 Settings hub (Excel)

Path: **Settings → Data → Backup & Restore → Excel**.

| Control | Behaviour |
|---------|-----------|
| Header **Download template** | **One** template only: Instructions + all master sheets + **Transactions** (sample rows). Same sheet names + headers as §14.6–§14.8. |
| **Import transactions** | Wizard: only processes sheet **`Transactions`**. Ignores master sheets and unknown sheets. |
| **Import masters** | Wizard: only processes the **six master sheets** (each if present). Ignores **`Transactions`** and unknown sheets. |
| **Export** | Summary → share. Always exports all transactions on sheet **`Transactions`**. Toggle **Include masters** default **OFF**; when ON, appends global master sheets. |

### 14.3 Sheet recognition

A sheet is processed only when **both** are true:

1. **Sheet name** matches the official name exactly (after trim).  
2. **Row 1** column headers match the official header strings exactly (after trim per cell).

Missing optional sheets are fine. Wrong headers on a present official sheet → validation error for that import action.

### 14.4 Export

- **All** transactions every time (no date/account filters).  
- `.xlsx`; Android system share.  
- Dates `YYYY-MM-DD`. Time: stored clock string (typically `HH:mm` 24h storage); blank if none.  
- File name stamp: `all_transactions_export_YYYY-MM-DD_HH-MM.xlsx` (24h local; not Settings date format).  
- **One** transactions sheet only — name **`Transactions`** (not `Data`; not a second “export example” sheet).  
- **Include masters** toggle (**default OFF**):  
  - **OFF** — **Transactions** sheet only (export columns §14.4.1).  
  - **ON** — master sheets first (§14.7, including **Icon** where schema has icons), then **Transactions**.  
- **Account-wise** master type while toggle ON: that type’s sheet is still present but **empty body** (headers only). Export **summary informs** the user which types were skipped because they are Account-wise.  
- Global export rows only for types that are Global.

#### 14.4.1 Export Transactions sheet columns (canonical order)

Exact header strings on export sheet **`Transactions`** (import template uses the smaller set in §14.8 on the **same sheet name**):

| Header | Source | Notes |
|--------|--------|--------|
| Transaction Id | `display_id` | User-facing id e.g. `T-000042`. **Not** internal UUID (product: human ids only) |
| Date | `transaction_date` | `YYYY-MM-DD` |
| Time | `transaction_time` | Blank if null |
| Type | type | Income / Expense / Transfer |
| Income Amount | amount | Display decimals; blank if 0 |
| Expense Amount | amount | Display decimals; blank if 0 |
| Transfer Amount | amount | Display decimals; blank if 0 |
| Outflow Account | name | |
| Outflow Running Balance | **calculated** | Balance of the **outflow** account **after** this transaction (same domain engine as ledger). Blank if no outflow account (e.g. pure income). Display decimals. **Export only** |
| Inflow Account | name | |
| Inflow Running Balance | **calculated** | Balance of the **inflow** account **after** this transaction. Blank if no inflow account (e.g. pure expense). Transfer fills **both** balance columns. **Export only** |
| Category | name | |
| Subcategory | name | |
| Payment Mode | name | |
| Tags | tag names | **Comma-separated** with space after comma: `Tag1, Tag2` (export). Import accepts comma **or** semicolon (§14.8) |
| Payee Payer | name | |
| Remarks | text | |
| Cashback Percent | `cashback_percent_bp` | Display percent; blank if 0 |
| Cashback Amount | **calculated** | Domain cashback amount from % × primary amount (not stored as authority). Blank if 0. **Export only** — not accepted on import |
| Linked Transaction Id | linked `display_id` | `T-######` of linked row if set |
| Reconciled | `is_reconciled` | `Yes` / `No` |
| Status | status | e.g. Manual, Excel Import, SMS, Recurring |
| SMS Text | `sms_body` | Full SMS body when present; blank otherwise. **Export only** |
| Attachments | attachment `original_filename`s | **Comma-separated** with space: `receipt.jpg, bill.pdf`. Order = app list order. Blank if none. **Names only** — not file contents. **Export only** |
| Attachment Size (MB) | sum of `byte_size` | **Total size of all attachments on that transaction**, always in **MB with two decimal places** (e.g. `0.22`, `1.50`) even when the total is only KB/bytes. 1 MB = 1024×1024 bytes. Blank if none. Not per-file sizes; not file contents in the xlsx. **Export only** |
| Created At | `created_at` | ISO timestamp when row was first saved. **Export only** |
| Updated At | `updated_at` | ISO timestamp of last edit. **Export only** |

**Import does not apply** any export-only columns (running balances, cashback amount, reconciled, SMS text, attachments metadata, timestamps, transaction id, status, time, etc.).

#### 14.4.2 Intentionally not on Excel export

| Omitted | Why |
|---------|-----|
| Internal UUID (`id`) | Hidden technical key; use **Transaction Id** (`T-######`) |
| User id | Single-user personal app |
| Sort key | Internal same-day ordering |
| Recurring template id | Internal FK; **Status** = Recurring is enough for most CA use |
| Attachment **file contents** | Excel carries **names + total bytes only**; restore bytes via Attachments zip / Full backup |
| Per-file byte sizes | Only **total** Attachment Size (MB) per transaction (sum across all files on that row) |
| Account type / master sort order | Not on transaction row; masters export uses **Name + Icon** (where schema has icon) |

Running balances are **recalculated** on export from opening + ordered ledger (not stored columns).

### 14.5 Import — transactions (`Import transactions`)

Workflow (unchanged product shape from ticket 09; sheet name **`Transactions`**):

1. Pick `.xlsx` (system picker).  
2. Load workbook; find sheet **`Transactions`** only (legacy sheet name `Data` may be accepted once for older files).  
3. Cap: ≤ **1000** data rows.  
4. Validate every row (Zod + domain). Masters on the row must **already exist** by name in scope (this button **never** creates masters).  
5. Any error → **import no transactions** (all-or-nothing). Show count + few examples with **Excel row + column name + message**.  
6. OK → preview (I/E/T + Global list chrome) → confirm → insert all → new `T-…` → status `excel_import` → success.  
7. Other sheets in the file are ignored. Export-only columns on the sheet, if present, are **ignored** (not errors).

### 14.6 Import — masters (`Import masters`)

**Create-missing only:** no updates to existing masters, no deletes.

| Rule | Detail |
|------|--------|
| Sheets | `Categories`, `Subcategories`, `Payment Modes`, `Tags`, `Payees`, `Cashback Rates` — process each present sheet with valid headers |
| Scope | **Global only.** If a type is **Account-wise** in the app and that sheet has data rows → **fail entire masters import** with clear copy (switch type to Global or use Full backup). Empty/absent sheet for that type is OK. |
| Identity | Trim leading/trailing spaces; names case-insensitive (same as app). Categories: **Kind + Name**. Subcategories: **Category Kind + Category + Name**. Cashback: percent value. |
| **Icon** | Separate **`Icon`** column (emoji). **Never** inside the name cell. On **create**, normalize to one grapheme or null (legacy Ionicon keys mapped). Blank → null. **Already exists** → skip row (create-missing; **do not** update icon). Tags & Cashback Rates have **no** Icon column. |
| Duplicates | Same identity more than once on a sheet → **keep uniques only** (not a hard error). |
| Already exists | Skip create (includes system **Others** — no special path beyond “name already exists”). |
| Other errors | Bad headers, bad Kind, empty name, over cap, invalid percent, subcategory parent missing (not in DB and not on `Categories` in this file), Account-wise data rows, etc. → **import no masters**. |
| Cap | ≤ **100** data rows **per** master sheet. |
| Masters-only | OK if at least one master sheet has ≥1 data row. Headers-only / nothing to create → fail “nothing to import”. |
| `Transactions` sheet | **Ignored** on this button. |
| Freemium | Master creates **do not** count toward free-tier transaction creates. |
| Preview | **Counts only** of will-create per type (not full name lists). |
| Success | Counts of created per type. |
| Commit | One SQLite transaction; all-or-nothing for masters unit. Order: Categories → Payment Modes / Tags / Payees / Cashback Rates → Subcategories (parents first). Pending creates from this file resolve subcategory parents and must not write if any non-duplicate error. |

### 14.7 Official master sheet headers

Exact sheet names and row-1 headers (template = export masters shape). **`Icon` is always its own column** — never concatenated into `Name`.

| Sheet name | Headers | Notes |
|------------|---------|--------|
| `Categories` | `Name`, `Kind`, `Icon` | Kind: `Income` or `Expense` (case-insensitive). Icon optional emoji |
| `Subcategories` | `Category Kind`, `Category`, `Name`, `Icon` | Parent = kind + name of a category (DB or same-file Categories sheet) |
| `Payment Modes` | `Name`, `Icon` | |
| `Tags` | `Name` | **No icon** in product schema |
| `Payees` | `Name`, `Icon` | |
| `Cashback Rates` | `Percent` | Display percent (e.g. `1.5`); **no icon** |
| `Instructions` | free text | Never imported |
| `Transactions` | §14.8 import headers on import template; §14.4.1 on export | **One sheet name** for both import and export of transactions |

No sort order or account columns on master sheets. Export of masters (toggle on) writes the same headers; Account-wise types export header-only empty body + inform user.

There is **no** separate “Export Data” or “Data” sheet in the official product shape — only **`Transactions`**.

### 14.8 Canonical import headers (`Transactions` sheet)

Exact header strings (stable for template + docs):

| Header | Required | Notes |
|--------|----------|--------|
| Date | Yes | YYYY-MM-DD or Excel date |
| Type | Yes | Income / Expense / Transfer (case-insensitive) |
| Income Amount | If income | 2 decimals |
| Expense Amount | If expense | 2 decimals; negative = refund |
| Transfer Amount | If transfer | 2 decimals > 0 |
| Outflow Account | Expense/Transfer | Must exist (name match, trimmed) |
| Inflow Account | Income/Transfer | Must exist |
| Category | Income/Expense | Must exist in scope for that account |
| Subcategory | No | If set, must belong to category |
| Payment Mode | No | If set, must exist in scope |
| Tags | No | Comma- or semicolon-separated names (`Tag1, Tag2` preferred on export); all must exist |
| Payee Payer | No | If set, must exist in scope |
| Remarks | No | Free text |
| Cashback Percent | No | 0–100 |
| Linked Transaction Id | No | `T-######` must exist if set |

**Forbidden on import template / not applied on import:** Reconciled, Balance, Id (UUID), User Id, Money Flow, **Cashback Amount**, Created At, **SMS Text**, **Attachments**, Attachment Size, Display Id / Transaction Id, Status, Time, running balances, Updated At (export-only columns).  
If an **export** file is re-imported, the sheet is still **`Transactions`**; only §14.8 columns are used; export-only columns are **ignored** (not errors).

### 14.9 Dates (transactions)

- Accept Excel real dates and text `YYYY-MM-DD`.  
- Reject ambiguous text-only regional dates.  
- Template instructs: format cells as date `YYYY-MM-DD`.  

### 14.10 Free tier

Transaction import row count (rows on **`Transactions`**) > remaining free creates → block **entire transaction import**. Master import is not limited by transaction create quota.

### 14.11 Explicit non-goals (Excel)

- Creating accounts / account types from Excel  
- Changing Global ↔ Account-wise from Excel  
- Updating or deleting existing masters from Excel  
- Partial transaction import  
- Importing prefs, recurring, SMS, attachment **file contents**  
- Naming the product or files “Expanager” — product name is **Expense Manager** only  

### 14.12 Implementation ticket

| Item | Value |
|------|--------|
| Ticket | `.scratch/phase-a/issues/17-excel-masters-import-export.md` |
| Blocks | Completes remaining UI vs §14 (hub Import masters wizard; hub copy; template parity; IMPLEMENTATION sync) |
| Already shipped (partial) | Ticket **09** transactions path; export Data columns §14.4.1; Include masters export toggle; multi-sheet template builder; master validate/commit seams |
| Prototype | `prototype/excel-masters/` |
| Samples | `docs/samples/ExpenseManager-excel-template-v4.21.xlsx` (legend rows); import-ready twin; in-app Download template = import-ready only |

---

## 15. Monetization

| Item | Rule |
|------|------|
| Model | Subscription freemium |
| What counts | Each **transaction row** present in the database (manual save, each import row, each recurring occurrence, **each SMS Save** — see `PRD/PRD-sms.md`) |
| Does not count | Edits, reconcile toggle, master CRUD; **delete removes the row** and frees a free-tier slot |
| At limit | Block new creates on **Save** (and block over-limit import); allow edits/views; SMS may open form but Save blocked |
| N and price | Config constant; example **100** rows; set before store launch |
| Dev | Flag to disable limits |
| Live billing later | **RevenueCat** + Google Play Billing when subscriptions go live |

---

## 16. Phase C preview — credit card viz

No second ledger. Use billing day, due day, credit limit + sum txs in date windows. Phase A only stores the settings fields on card accounts.

---

## 17. Security, language, design

| Item | Rule |
|------|------|
| UI language | English only |
| User text | Any language |
| Auth | Email/password (Online) |
| PIN | Optional |
| **UI system** | **§28** (canonical). Inspiration only: `PRD/design-app.md`, `PRD/design-auth.md` |
| **Font** | **Manrope** (all Phase A UI) |
| Default currency symbol | ₹ |
| Money colors | Positive **green**; negative **soft red/pink**; no “owed” label |

## 18. Screens (Phase A)

| Screen | Route / entry | Purpose |
|--------|---------------|---------|
| Onboarding | `/onboarding` | Offline vs Online once |
| Auth | later | Sign up / login (Online) |
| **Home** | Tab `index` | Brand header, period control, liquid total, account cards (I/E/T), search affordance |
| **Settings (root)** | Tab `settings` | Groups + tiles only (§12.10 / §28.7); Copilot section accents |
| Settings → Date / Amount format | `/settings/date-format`, `amount-format` | Pick one option with examples |
| Settings → **Accounts** (Masters) | `/settings/accounts` | Manage accounts: flat reorder list, metrics card, A→Z, add |
| Settings → **Account types** (Masters) | `/settings/account-types` | Manage types: reorder, card toggle, CRUD modal |
| Settings → **Categories** | `/settings/categories` | Kind filter; manage list + emoji; Others protected; open subs |
| Settings → **Subcategories** | `/settings/subcategories` | Grouped by parent; order within parent; optional `?categoryId=` |
| Settings → **Payment modes / Tags / Payees** | `/settings/payment-modes`, `tags`, `payees` | Manage lists + soft footers + WarningDialog |
| **New / Edit account** | `/accounts/new`, `/accounts/[id]/edit` | Form (§28.14); stack title only |
| Transaction form/list/detail | later | §10.4b / §10.12 / §28.16 |
| Settings → **Intelligence → Recurring** | `/settings/recurring` (+ form routes) | Template CRUD / pause / stop only (ticket **10**) |
| Settings → Intelligence → SMS Helper | later | Phase B — `PRD/PRD-sms.md` |
| Excel | Settings → Data → Backup & Restore → Excel | §14 v4.22 · ticket **17** (masters import wizard + finish hub); sample `docs/samples/ExpenseManager-excel-template-v4.21.xlsx` · prototype `prototype/excel-masters/` |

**Tab bar (locked for Phase A shipping UI):** Home · Settings. **Not** Accounts. Future: Home · Settings · CC Tracker.

---

## 19. Clean / maintainable code (mandatory for all vibe-coding)

### 19.1 Libraries first (must match §6.2 + product principle §5.8)

**Owner preference:** use **existing libraries** wherever practical — **do not reinvent the wheel**.

| Rule | Detail |
|------|--------|
| **Default** | Prefer a maintained package over custom widgets, parsers, math, or gesture systems. |
| **Locked core** | Platform stack stays §6.2: Expo, expo-sqlite, Supabase, Zod, **date-fns** (domain dates only — do not also use Day.js for product math), ExcelJS, TanStack Query, NativeWind, etc. |
| **Feature libraries** | For UI/features **not** named in §6.2 (date pickers, drag lists, keyboards, charts later, …), **evaluate options** and choose the best fit for our use case. Multiple candidates are fine; document the pick in code/PRD when it becomes a pattern. |
| **How to choose** | Android-first, Expo-friendly, themeable to §28 dark UI, active maintenance, license OK, small enough for the job, clear docs. Prefer battle-tested over clever. |
| **Examples (shipped)** | List reorder: **`react-native-sortables`**. Calendar date entry: **`react-native-ui-datepicker`** (custom themed sheet — system dialog could not do Today jump + day-tap commit + day border). Keyboard: **`react-native-keyboard-aware-scroll-view`**. |
| **Do not** | Hand-roll Excel parsers, civil-date arithmetic, form schema validation, float money math, or custom drag/calendar engines when a library covers it. |
| **Switching** | If a library fails the product UX (e.g. native date dialog cannot outline “today”), **replace it** with another library — do not paper over with brittle hacks. |

### 19.2 Principles

- **KISS / YAGNI** — no generic framework for imaginary features.  
- **Separation of concerns** — UI ≠ domain ≠ storage.  
- **DRY** — abstract at third duplication, not first.  
- **Fail fast** — validate at form submit and import boundary.  
- **One file, one job** — no 1000-line god screens.  
- **No silent catch** — user-visible errors.  
- **No debug logs left** in production paths.  
- **Type-safe** models for money and masters.  
- **As-built docs** — update **`docs/IMPLEMENTATION.md`** with every user-visible change (**§0.1**). Single mega file; do not invent parallel “what we built” docs.  

### 19.3 Forbidden

- UI components that directly rewrite balances with inline arithmetic copies  
- Partial import “best effort”  
- User-editable running balance  
- Inventing multi-currency  
- Building web UI in Phase A “while we’re here”  
- Switching to Flutter/Firebase/web-first without PRD amendment  
- Using IEEE floating point as the ledger amount type  
- Building a multi-device offline-edit sync engine in Phase A  
- Shipping a screen/option/behaviour change **without** updating `docs/IMPLEMENTATION.md`  
- Splitting as-built docs into multiple files without owner approval (keep **one** IMPLEMENTATION.md)  

### 19.4 Tests to prioritize (when coding)

1. Running balance after insert/edit/delete mid-chain  
2. Transfer dual-account effects  
3. Card outstanding + payment + overpay  
4. Excel validate all-or-nothing  
5. Recurring catch-up dates + cap 24  
6. Master scope conversion re-points txs  
7. Freemium block import/catch-up  

---

## 20. Phase A build slices (implementation order)

Code **one slice at a time**; each slice demoable. Do not “generate whole app” in one shot.

| Slice | Deliverable |
|-------|-------------|
| A0 | Expo app shell, TypeScript, Expo Router, NativeWind theme, Offline/Online flag storage |
| A1 | Implement **§27 database schema** in expo-sqlite (+ Supabase mirror for Online) + domain money helpers (minor units) + tests |
| A2 | Accounts CRUD + opening + balances display |
| A2b | **Account types CRUD** (name key; delete→blank) + overflow pills + **list order** (A→Z/Z→A + drag); migrate off fixed enum |
| A3 | Masters CRUD Global-only first path + Others + **list order** on each master list |
| A4 | Transactions CRUD + running balance + transfers |
| A5 | Account-wise scope switches + conversions |
| A6 | Refund link: search + set `linked_transaction_id`; **§10.8.1 reverse list on original detail** (“Linked transactions”, many→one, tap to open); reconcile checkbox; delete original clears children’s links |
| A7 | Home period picker + stats |
| A8 | Excel template + import wizard + export |
| A9 | Recurring templates + catch-up |
| A10 | **Online mode end-to-end:** Supabase auth (email/password); **§7.2.1 sync** (push on every successful change: cloud → then SQLite cache; full **pull** on launch / foreground / back-online / login); full-mirror cache (no size/age trim); offline **view-only** + banner; one-device session; save honesty (no success until cloud write OK) |
| A11 | Freemium counters + paywall stubs (RevenueCat later) |
| A12 | Delete account / delete cloud / polish PIN |

Slices A3–A5 may be reordered slightly but **money domain before Excel/recurring**.

---

## 21. Phase A acceptance criteria (checklist)

- [ ] Offline full CRUD without network  
- [ ] Online: edit only with network; offline view-only cache  
- [ ] Online sync **§7.2.1**: push on each successful change (cloud then cache); full pull on launch/foreground/back-online/login; no timer background sync; no offline-edit queue  
- [ ] Online: success UI only after cloud write OK; on failure visible error and form retained  
- [ ] Online cache is full mirror (no 10 MB / age drop of old txs)  
- [ ] One active device policy documented in UI if session replaced  
- [ ] Account types user-managed (seed 4 system); opening + as-of; card rules when `is_credit_card`; blank type allowed  
- [ ] Running balance per line; mid edit recalculates  
- [ ] Transfer one record two ledgers  
- [ ] Negative expense refunds; optional link UX  
- [ ] **§10.8.1:** original detail shows reverse “Linked transactions” when any child points at it; child shows linked original; many children → one original; no reverse column stored  

- [ ] `T-…` ids; never reused  
- [ ] Reconcile checkbox; export only  
- [ ] Masters: searchable dropdowns; manage links; remarks free+suggest; **list order** A→Z/Z→A + drag; pickers follow `sort_order`  
- [ ] Master manage lists: categories (+ grouped subcategories), payment modes, tags, payees — Global path; unified **emoji** icons  
- [ ] Account types: CRUD + list order; account form **SelectField** (CC badge); tags multi-select uses overflow pills later  
- [ ] Five scope switches + both conversions + warnings  
- [ ] Others rules; category delete → Others  
- [ ] Payment mode/payee/tag delete clears links  
- [ ] Recurring patterns + catch-up + instance vs template  
- [ ] Home period remember + stats  
- [ ] Excel all-or-nothing, preview, sample errors, 1000 cap, headers as §14.5  
- [ ] Freemium create counting + import/catch-up blocks  
- [ ] Cloud delete wipe path; account delete 2 warnings  
- [ ] English; ₹; 2 decimals; dark Copilot-like UI  
- [ ] Code in modules §6.3; no god-file money math in UI  

---

## 22. Out of scope (Phase A) — explicit

Budgets, **SMS helper** (product locked for Phase B — **`PRD/PRD-sms.md`**), AI chat, web UI, multi-device edit, offline-edit Online, **partial transaction import**, investment accounts, multi-currency, Hindi UI, refund toggle, system Transfers category, user-edited balance, recon column on import, formal period lock, email/Gmail/Outlook parsing.  
**Note:** Excel **masters** create-missing import is **in scope for product** (§14) — not “out of scope”; shipping is a prioritised build slice. Transaction **file attachments** product-locked in `PRD/PRD-attachments.md`.

---

## 23. Open items (non-blocking)

| Item | Notes |
|------|--------|
| App name | TBD |
| Free tier N / prices | Config before store |
| Starter seed lists exact names | **Locked in code** — `storage/local/masterSeeds.ts` (§27.16) |
| Online→Offline fine print | Edge |
| Legal privacy | Pre-launch |
| Font licensing | Substitutes OK |

---

## 24. Decision log (grilling)

| # | Lock |
|---|------|
| Customer | Personal individuals only |
| Platform | Mobile Android-first; web-ready |
| Excel | Tx only; template; all-or-nothing; full business fields |
| Currency | Symbol; default ₹; 2 decimals |
| Roadmap | A → C → B |
| Balances | Running; opening+as-of; recalc |
| Transfers | One record |
| Refunds | Negative expense + optional link |
| Refund link reverse UI | **§10.8.1** — original **detail** lists linked children (query by `linked_transaction_id`); many→one; no reverse DB column; list badge not required Phase A |
| Ids | T-000001 |
| Account types | Bank, card, cash, wallet |
| Masters | Global/Account-wise **per type** |
| Form | Select only; remarks free |
| Tags | Multi |
| Recurring | Templates only under **Settings → Intelligence → Recurring**; catch-up full-screen modal Accept/Edit/Cancel (no silent post); cap 24; no “from existing tx” in Phase A |
| Budgets/attachments | Not Phase A — attachments product-locked in **`PRD/PRD-attachments.md`** (ticket **16**) |
| Reconcile | Checkbox; export only |
| Export | All txs; YYYY-MM-DD |
| Import dates | YYYY-MM-DD + Excel serial dates |
| Home | Period picker; income/expense/transfer stats |
| Devices | One active |
| Online cache | Full SQLite mirror; no size/age window Phase A |
| Online sync | **§7.2.1** — write-through (cloud then cache) on every successful change; full pull on launch/foreground/back-online/login; no timer sync; no offline-edit queue |
| Save honesty | Success only after confirmed write (Online: cloud; Offline: SQLite) |
| Freemium | Count **transaction rows** in DB (manual/import/recurring/**SMS**/…); delete frees slot; config max e.g. 100; block on Save / over-limit import |
| SMS helper | **Phase B** — full spec **`PRD/PRD-sms.md`**; Android-only; Settings setup + Home/account capture |
| Cloud delete | Export + wipe |
| Account delete | Nuclear + 2 warnings |
| Language | English UI |
| Grill | Frozen |
| Tech stack | **Locked** §6.2 — Expo RN, SQLite, Supabase, Zod, date-fns, ExcelJS, TanStack Query, NativeWind; minor-unit money; no Flutter/Firebase default |
| Database schema | **§27** — 13 tables, full columns for Phase A (incl. `account_types`) |
| UI design Phase A | **§28** — Manrope, tokens, home/add/ledger from prototype |
| Payee field labels | Dynamic: Payee/Merchant · Payer/Source · optional on transfer |
| Money colors | + green / − soft red; no “owed” copy |
| Master icons | **Unified emoji** (accounts + cat/subcat/mode/payee); tags name-only; list icon = sub else cat; `EmojiIconField` + `ui/emoji` |
| Date display | Profile `date_display_format`; storage always ISO |
| Amount display | Profile `amount_display_format` (indian / western / integer) |
| Card payment due | **Grace days** after statement (`payment_due_day` column); not day-of-month |
| Account form chrome | §28.7–28.8 side-well fields; label helpers in brackets; red/green action pills |
| Account types | CRUD table; **name = key**; delete→`accounts.type` null; `is_credit_card` flag |
| Overflow pills | §28.6 fit + **…** full list; order = saved **`sort_order`** (tags multi-select; types on form use SelectField) |
| List order | §12.9 — A→Z / Z→A one-shot + drag; all pickers use `sort_order` |
| Amount entry | §9.2c / §28.6 — tap amount → calculator; + − × ÷; green tick commit / red cross discard; **signed** finals allowed |
| Settings IA | §12.10 / §28.7 — **groups → tiles → drill-in**; **Masters** holds Accounts + Account types; root never expands all options |
| Tab bar | **Home · Settings** only; Accounts is **not** a tab; CC Tracker reserved |
| Subcategories | **Category-specific** (§12.7); picker filtered by selected category; order within parent |
| Design contract | §28.0 — **global chrome first**; per-screen sections only add deltas (do not re-specify tokens/buttons) |
| Footer buttons | Soft tint wells + hue labels (§28.4) — not neon solid fills on dark canvas |
| Confirm dialogs | **`WarningDialog`** for quantified destructive / caution confirms (§28.4) |
| Starter masters | Locked seed pack in `masterSeeds.ts` (§27.16) |
| As-built inventory | **Single** `docs/IMPLEMENTATION.md`; update mandatory with every user-visible change (§0.1) |
| Module depth | §6.4 — deep domain/storage; thin screens; no fake ports until Online |
| Schema | **`SCHEMA_VERSION` 6** — emoji on subcategories + payees; masters use emoji not Ionicon keys |

---

## 25. Document history

| Version | Notes |
|---------|--------|
| 2.0 | AI OS docx draft |
| 3.0 | Mid-grill consolidate |
| 4.0 | Full grill freeze |
| 4.1 | to-spec + clean-code polish |
| 4.2 | Tech stack locked (§6.2) |
| **4.3** | **Full Phase A database schema (§27)** — all tables and columns from PRD rules |
| **4.3a** | Renamed files: `PRD/PRD.md`, `PRD/design-app.md`, `PRD/design-auth.md` (content same as v4.3) |
| **4.4** | **Phase A UI design frozen (§28)**; home/add/ledger UX; dynamic payee labels; master icons; schema icon columns |
| **4.5** | **Online sync policy locked (§7.2.1)** — write-through + pull on open; full-mirror cache; A10 ticket + acceptance updated; save honesty |
| **4.6** | **Refund reverse link UI (§10.8.1)** — original detail shows linked children; many→one; A6 + acceptance updated |
| **4.7** | **Accounts E2E + display prefs + form chrome** — `date_display_format` / `amount_display_format` on profile; `payment_due_day` = **grace days** (not day-of-month); billing cycle statement-period + due helpers; account emoji icons; §28.7–28.8 field chrome (side-well, label brackets, Cancel/Save pills); implementation in progress |
| **4.8** | **Account types CRUD (Option C)** — `account_types` table; name natural key; delete clears `accounts.type`; `is_credit_card` behaviour flag; seed Bank/Cash/Wallet/Credit card; **§28.10** overflow pills + **…**; tags reuse same pattern; slice **A2b** / ticket **03b** |
| **4.9** | **List order (all pick lists)** — §12.9: `sort_order` on account_types, accounts, categories, subcategories, payment_modes, tags, payees; manage UI **A→Z** / **Z→A** one-shot + **drag-and-drop**; pickers/overflow/dropdowns follow saved order (not permanent alphabet); PRD + tickets updated |
| **4.10** | **Amount calculator** — §9.2c / §28.12: tap any amount field → calculator screen; **+ − × ÷**; live result; **green tick** commits to field, **red cross** discards; **negative finals accepted**; decimal-safe math; form-type validation still on Save |
| **4.11** | **Settings IA** — §12.10 / §28.13: clean root = **groups + tiles** with summary values; change options **only after opening a tile**; no expanded radios/lists on root (replaces current format dump). **Subcategories** restated as **category-specific** (§12.7 glossary + form filter). Tickets 04 / 08 / 06 / 03b / 13 aligned |
| **4.12** | **UI contract + Masters/Accounts** — §28 rewritten: global design rules first (so screens do not restate chrome); **Accounts** under **Settings → Masters** (no Accounts tab); manage-list row pattern; account form SelectField/Toggle/icon clear; Settings section **Copilot accents**; tab bar **Home · Settings**; design-app + UI_DECISIONS aligned |
| **4.13** | **Library-first explicit** — §5.8 / §19.1 / §28.0: prefer existing libraries; compare candidates and pick best fit (not reinvent the wheel). **DateField** UX locked: `react-native-ui-datepicker` sheet; Cancel · Select date · Today; day-tap commits; Today jumps month only. Account delete on edit footer + Cancel/Delete/Save row colors. |
| **4.14** | **UI chrome + masters seams aligned to code** — soft semantic Cancel/Save/Delete buttons (tint wells + hue labels, not solid neon); **`WarningDialog`** for quantified confirms; footer/dialog tokens in §28.1; **starter seed pack locked** (§27.16 / `masterSeeds.ts`); **`domain/dates` · `domain/listOrder` · `domain/masters`** named in §6.3; component map includes ManageListToolbar, WarningDialog, MoneyText; SQLite schema note v5 (`sort_order` on masters); design-app + UI_DECISIONS synced. |
| **4.15** | **As-built inventory policy** — single file `docs/IMPLEMENTATION.md` is mandatory; **§0.1** requires updating it with every user-visible implementation change (same work as the code). §19 clean-code + forbidden: no ship without inventory update; no splitting IMPLEMENTATION without owner approval. |
| **4.16** | **SMS satellite PRD** — product-locked SMS transaction helper in **`PRD/PRD-sms.md`** (Phase B, Android-only). Master §0 allows satellite PRDs for B+ features; §8 Phase B, §10.11 status/`sms`, §22 out-of-scope, glossary freemium/SMS terms, §26 references updated. Freemium clarified as **DB transaction row count**. |
| **4.17** | **Codebase-design + masters UI as-built** — **§6.4 module depth map** (deep vs thin seams, planned modules, design debts). Masters manage lists **shipped** (categories, grouped subcategories, modes, tags, payees). **Unified emoji icons** (`EmojiIconField`, `ui/emoji`, schema **v6**). Settings IA tiles for all masters. Subcategories **grouped-by-parent** manage screen. Component map: `CenteredOverlay`, `useManageSortableList`, `ManageSortableList`, `moneyFlow` tokens. design-app + UI_DECISIONS + IMPLEMENTATION aligned. |
| **4.18** | **List order A→Z = drag persist path (app-wide)** — §12.9 implementation rule: `planAlphabeticalListOrder` → paint immediately → dense `reorder` (same SQL as drag); no entity-only “wait on SQLite then re-list” A→Z. `useManageSortableList` injects `getSortKey` + optional partition (category kind All; subcategory parent). Cashback sort key = numeric percent. §6.4 / §28.4 / IMPLEMENTATION aligned. |
| **4.19** | **Recurring IA + Intelligence Settings group** — §12.10 / §13.1a / §28.7: **Intelligence** (purple) holds **Recurring** (Phase A ticket **10**) and **SMS Helper** (Phase B). Template create/edit = **Settings only** (no make-from-existing-tx in Phase A). Catch-up remains full-screen modal, not a Settings tile. Aligns with `prototype/sms-helper/` Settings layout. |

---

## 26. Design references

| Priority | File | Role |
|----------|------|------|
| **Canonical (product target)** | **§28** in this PRD | Phase A UI rules to implement |
| **As-built look & feel** | **`docs/UI.md`** | Color theme, type, components, Settings accents — synced from shipped code; agents match this when coding UI |
| **As-built inventory (required)** | `docs/IMPLEMENTATION.md` | **Single** inventory of what the app does today (screens, options, gaps). **Must stay current** — §0.1. Not a second PRD. |
| **SMS feature (Phase B)** | **`PRD/PRD-sms.md`** | Canonical SMS helper product rules |
| **Transaction attachments** | **`PRD/PRD-attachments.md`** | Canonical file/photo attachments on transactions (local-only; zip backup) |
| Tokens (code) | `ui/theme/tokens.ts` | Source of truth for hex / scales if docs lag |
| Legacy pointer | `prototype/ui-screens/UI_DECISIONS.md` | Points to `docs/UI.md` — do not treat HTML prototypes as visual authority |
| Throwaway mockup | `prototype/ui-screens/index.html` | Visual reference only — not production code |
| Inspiration | `PRD/design-app.md` | Copilot-like dark finance mood |
| Inspiration | `PRD/design-auth.md` | Auth screen mood |
| SMS UX inspiration | Repo root SMS reference JPGs | Not production; see `PRD/PRD-sms.md` |

When inspiration conflicts with §28, **§28 wins**. When as-built conflicts with this PRD, **code is truth for now**; PRD remains the target until the gap is closed or the PRD is amended.

---

## 27. Database schema (Phase A) — complete

This section is the **canonical data model** for coding. It implements every entity required by §§7–15 and §6.2.  
Old v2 SQL in the historical docx is **obsolete**.

### 27.0 Conventions (apply to every table)

| Convention | Rule |
|------------|------|
| **IDs** | `id` = UUID (text in SQLite, `uuid` in Postgres) |
| **Ownership** | `user_id` on all user data. Online: matches Supabase `auth.users.id`. Offline: fixed local profile id for the single device ledger |
| **Money** | **INTEGER minor units** (paise). Example: ₹10.50 → `1050`. UI/Excel convert to 2 decimals |
| **Percentages** | Store as integer **basis points** or `NUMERIC` with scale 2 — prefer **INTEGER** ×100 (5.00% → `500`) for `cashback_percent` to avoid floats. Documented below as `cashback_percent_bp` (basis points: 1% = 100) |
| **Timestamps** | ISO-8601 UTC `TEXT` (SQLite) / `TIMESTAMPTZ` (Postgres): `created_at`, `updated_at` |
| **Booleans** | `0/1` SQLite / `boolean` Postgres |
| **Enums** | Check constraints or app-enforced string enums (listed per column) |
| **Running balance** | **Not stored** as source of truth on rows. Always **computed** by `domain/money` from opening + ordered txs |
| **Soft delete** | **Not used** in Phase A (hard delete per product rules) |
| **Dual storage** | Offline: SQLite only. Online: Postgres (Supabase) + SQLite cache mirror of same logical schema |
| **RLS (Online)** | Every user table: `user_id = auth.uid()` |

**Cashback amount:** do **not** store as authoritative; compute when needed from amount × percent. Optional cache column omitted in Phase A.

---

### 27.1 Table inventory

| # | Table | Purpose (plain English) |
|---|--------|-------------------------|
| 1 | `user_profile` | App settings for one person (mode, currency, FY, freemium, PIN, display-id counter, home period) |
| 2 | `device_session` | One active device for Online mode |
| 3 | `account_types` | User-managed account type labels (name key; card flag) |
| 4 | `accounts` | Money buckets (type name or blank) |
| 5 | `master_scope_settings` | Global vs Account-wise switch **per** master type |
| 6 | `categories` | Income/expense categories (incl. system Others) |
| 7 | `subcategories` | Optional under a category |
| 8 | `payment_modes` | UPI, Card, Cash, … |
| 9 | `tags` | Tag master list |
| 10 | `payees` | Payee / payer master list |
| 11 | `transactions` | Ledger rows |
| 12 | `transaction_tags` | Many tags per transaction |
| 13 | `recurring_templates` | Recurring rules that spawn transactions |

No separate “balances” table. No attachments table in Phase A. No budgets table.

---

### 27.2 `user_profile`

One row per user (Offline: one local profile).

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | Same as `user_id` used on child tables (Offline: generated once; Online: = `auth.users.id`) |
| `data_mode` | TEXT | Yes | `offline` \| `online` — chosen at setup; not casually flipped |
| `email` | TEXT | No | Set when Online; null Offline |
| `display_name` | TEXT | No | Optional |
| `currency_symbol` | TEXT | Yes | Default `₹` |
| `currency_code` | TEXT | Yes | Default `INR` (display/metadata only; no FX) |
| `fy_start_month` | INTEGER | Yes | 1–12; default **4** (April) |
| `home_period_type` | TEXT | Yes | `day` \| `week` \| `month` \| `year` \| `custom` — last remembered; default `month` |
| `home_period_custom_start` | TEXT (date) | No | For custom range |
| `home_period_custom_end` | TEXT (date) | No | For custom range; span ≤ 360 days enforced in app |
| `pin_hash` | TEXT | No | Optional app PIN (hashed); null = no PIN |
| `lifetime_creates_used` | INTEGER | Yes | Freemium counter; default 0 |
| `lifetime_creates_limit` | INTEGER | Yes | Free tier max; config default e.g. 100; high number if limits disabled in dev |
| `plan_tier` | TEXT | Yes | `free` \| `subscribed` (extend later) |
| `next_display_txn_seq` | INTEGER | Yes | Next number for `T-000001`; start at 1; **never decrease** |
| `date_display_format` | TEXT | Yes | `DD-MM-YYYY` \| `DD-MMM-YYYY` \| `YYYY-MM-DD` \| `MM-DD-YYYY`; default `DD-MM-YYYY`. **UI only** — does not rewrite stored dates |
| `amount_display_format` | TEXT | Yes | `indian` \| `western` \| `integer`; default `indian`. **UI only** — money storage stays integer minor units |
| `created_at` | timestamptz | Yes | |
| `updated_at` | timestamptz | Yes | |

**Indexes:** PK `id`.  
**Schema note (SQLite `SCHEMA_VERSION` in `storage/local/schema.ts`):**  
- **≥ 3** — profile display format columns  
- **≥ 4** — `account_types` + free-text nullable `accounts.type`  
- **≥ 5** — `sort_order` on master tables (categories, subcategories, payment_modes, tags, payees); migrations in `storage/local/db.ts`  
- **≥ 6** — emoji `icon` on **subcategories** + **payees**; masters store **emoji** (not Ionicons keys as authority); legacy keys migrate via `ui/emoji`

---

### 27.3 `device_session` (Online primarily)

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → profile | |
| `device_key` | TEXT | Yes | Stable install id |
| `device_label` | TEXT | No | e.g. model name |
| `is_active` | BOOLEAN | Yes | Only one `is_active=true` per user in v1 |
| `last_seen_at` | timestamptz | Yes | |
| `created_at` | timestamptz | Yes | |

**Indexes:** `(user_id)`, unique partial one active device per user (enforce in app if DB partial unique is hard on SQLite).

---

### 27.3b `account_types`

User-managed account type list (**name = natural key**).

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `user_id` | UUID | PK part | FK → profile |
| `name` | TEXT | PK part | Display name; **natural id**; unique per user case-insensitive |
| `is_system` | BOOLEAN | Yes | Seed rows true; user cannot delete system types |
| `is_credit_card` | BOOLEAN | Yes | When true: outstanding rules + card fields on accounts of this type |
| `sort_order` | INTEGER | Yes | List order (§12.9); lower = earlier in pickers |
| `created_at` | timestamptz | Yes | |
| `updated_at` | timestamptz | Yes | |

**Seed (per user):** Bank, Cash, Wallet (`is_credit_card=false`); Credit card (`is_credit_card=true`); all `is_system=true`; assign initial `sort_order` (e.g. Bank=0, Cash=1, Wallet=2, Credit card=3).  
**Indexes:** PK `(user_id, name)` or unique `(user_id, lower(name))` with stored display name; list queries `ORDER BY sort_order, name`.  
**Delete:** non-system only → set matching `accounts.type` to null; clear card columns on those accounts if no longer card-kind.

### 27.4 `accounts`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK | |
| `name` | TEXT | Yes | Unique per user (case-insensitive recommended) |
| `type` | TEXT | No | **Account type name** matching `account_types.name` for this user, or **null** (none/blank). Not a fixed enum. |
| `opening_balance_minor` | INTEGER | Yes | Minor units; card-kind = outstanding as **positive** |
| `opening_as_of_date` | TEXT (date) | Yes | **Only** `YYYY-MM-DD` (ISO); never locale display strings |
| `credit_limit_minor` | INTEGER | No | Card-kind only; optional; null otherwise |
| `billing_cycle_day` | INTEGER | No | Card-kind only; **1–31**; statement close day; null if unset |
| `payment_due_day` | INTEGER | No | Card-kind only; **payment grace period in days** after statement close (**1–45**, typical 18–20). **Not** day-of-month. Null if unset. Column name retained for continuity |
| `color_hex` | TEXT | No | UI |
| `icon` | TEXT | No | Optional **emoji / short glyph** for lists & form (not limited to a fixed Ionicons set) |
| `sort_order` | INTEGER | Yes | List order for Home / Settings → Masters → Accounts / account pickers (§12.9) |
| `is_archived` | BOOLEAN | Yes | Default false (optional hide; hard delete still allowed per §9.4) |
| `created_at` | timestamptz | Yes | |
| `updated_at` | timestamptz | Yes | |

**Notes:**  
- Current balance is **computed**, not stored.  
- Delete account → delete all txs touching it (app transaction).  
- Card statement helpers (period + due example) are **UI/domain only** — no extra columns.  
- Non-card-kind accounts must store `credit_limit_minor`, `billing_cycle_day`, `payment_due_day` as **null**.  
- Resolve card-kind via join/lookup on `account_types` for `(user_id, type)`; blank type ⇒ not card.  
- Soft FK: type name may be null even if orphaned after delete (by design).  

**Indexes:** `(user_id)`, unique `(user_id, lower(name))`.

---

### 27.5 `master_scope_settings`

Exactly **five rows per user** (one per master type), or one row with five columns. **Preferred: one row per type** for clear conversion logic.

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK | |
| `master_type` | TEXT | Yes | `category` \| `subcategory` \| `payment_mode` \| `tag` \| `payee` |
| `scope` | TEXT | Yes | `global` \| `account_wise` |
| `updated_at` | timestamptz | Yes | |

**Constraints:** unique `(user_id, master_type)`.  
**Default seed:** all five `global`.

---

### 27.6 `categories`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK | |
| `name` | TEXT | Yes | e.g. Food, Salary, **Others** |
| `kind` | TEXT | Yes | `income` \| `expense` |
| `account_id` | UUID | No | **NULL = Global**; set = Account-wise for that account |
| `is_system` | BOOLEAN | Yes | true for system **Others** (cannot edit/delete) |
| `icon` | TEXT | No | Optional **single emoji** grapheme (same scheme as accounts); null if unset |
| `sort_order` | INTEGER | Yes | List order within kind + scope (§12.9) |
| `created_at` | timestamptz | Yes | |
| `updated_at` | timestamptz | Yes | |

**System seed:** at least two system rows if needed by kind: `Others` + `expense`, `Others` + `income` (both `is_system=true`, `account_id` null — always global).  
**No subcategories** allowed when `is_system=true`.  
**Delete user category:** reassign txs to Others of same `kind`, then delete.  
**Order:** pickers `ORDER BY sort_order, name` (Others may sit anywhere the user places it).  

**Indexes:** `(user_id)`, `(user_id, account_id)`, unique name per scope: e.g. unique `(user_id, kind, lower(name), coalesce(account_id, zero-uuid))`.

---

### 27.7 `subcategories`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK | |
| `category_id` | UUID | FK → categories | Parent category |
| `name` | TEXT | Yes | |
| `account_id` | UUID | No | NULL = Global; set = Account-wise (must match scope rules) |
| `icon` | TEXT | No | Optional **single emoji** grapheme |
| `sort_order` | INTEGER | Yes | Order **within parent category** (+ scope) (§12.9) |
| `created_at` | timestamptz | Yes | |
| `updated_at` | timestamptz | Yes | |

**Rules:** Parent must not be system Others for new subs. Delete → null out `transactions.subcategory_id`.  

**Indexes:** `(user_id)`, `(category_id)`.

---

### 27.8 `payment_modes`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK | |
| `name` | TEXT | Yes | UPI, Card, Cash, Cred, … |
| `account_id` | UUID | No | NULL = Global; set = Account-wise |
| `icon` | TEXT | No | Optional **single emoji** grapheme |
| `sort_order` | INTEGER | Yes | List order (§12.9) |
| `created_at` | timestamptz | Yes | |
| `updated_at` | timestamptz | Yes | |

**Delete:** set `transactions.payment_mode_id` null.  
**Indexes:** `(user_id)`, `(user_id, account_id)`.

---

### 27.9 `tags`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK | |
| `name` | TEXT | Yes | Without forcing `#` prefix in DB |
| `account_id` | UUID | No | NULL = Global; set = Account-wise |
| `sort_order` | INTEGER | Yes | List order (§12.9); overflow pills + tag pickers use this |
| `created_at` | timestamptz | Yes | |
| `updated_at` | timestamptz | Yes | |

**Delete:** remove rows in `transaction_tags`.  
**Indexes:** `(user_id)`, unique per scope on `(user_id, lower(name), coalesce(account_id,…))`.

---

### 27.10 `payees`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK | |
| `name` | TEXT | Yes | Payee or payer name |
| `account_id` | UUID | No | NULL = Global; set = Account-wise |
| `icon` | TEXT | No | Optional **single emoji** grapheme |
| `sort_order` | INTEGER | Yes | List order (§12.9) |
| `created_at` | timestamptz | Yes | |
| `updated_at` | timestamptz | Yes | |

**Delete:** set `transactions.payee_id` null.  
**Indexes:** `(user_id)`, unique per scope on name.

---

### 27.11 `transactions`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | Internal id |
| `user_id` | UUID | FK | |
| `display_id` | TEXT | Yes | `T-000001` … unique per user; never reused |
| `transaction_date` | TEXT (date) | Yes | `YYYY-MM-DD` (calendar date of the txn) |
| `transaction_time` | TEXT | No | Optional `HH:mm:ss` or full time; null = date-only |
| `sort_key` | INTEGER | Yes | Tie-break within same date/time; Excel import uses row order |
| `type` | TEXT | Yes | `income` \| `expense` \| `transfer` |
| `income_amount_minor` | INTEGER | Yes | 0 if not income; signed allowed |
| `expense_amount_minor` | INTEGER | Yes | 0 if not expense; **negative = refund** |
| `transfer_amount_minor` | INTEGER | Yes | 0 if not transfer; must be ≥ 0 when transfer |
| `outflow_account_id` | UUID | No | FK accounts; required for expense & transfer |
| `inflow_account_id` | UUID | No | FK accounts; required for income & transfer |
| `category_id` | UUID | No | FK categories; required income/expense; **null for transfer** |
| `subcategory_id` | UUID | No | FK subcategories |
| `payment_mode_id` | UUID | No | FK payment_modes |
| `payee_id` | UUID | No | FK payees |
| `remarks` | TEXT | No | Free text |
| `cashback_percent_bp` | INTEGER | Yes | Default 0; basis points (5% = 500) |
| `linked_transaction_id` | UUID | No | FK → `transactions.id`; optional refund reference; **max one original per this row**. Many rows may share the same original (many→one). Reverse list on original is **queried**, not stored. |
| `is_reconciled` | BOOLEAN | Yes | Default false; marker only |
| `status` | TEXT | Yes | `manual` \| `recurring` \| `sms` \| later `ai`. SMS rules: **`PRD/PRD-sms.md`** |
| `sms_body` | TEXT | No | Full raw SMS while attached; **null** if none / detached. Fingerprint / received-at live outside this table (candidate store) — see `PRD/PRD-sms.md` |
| `recurring_template_id` | UUID | No | FK templates; set when spawned from recurring |
| `created_at` | timestamptz | Yes | Used in same-day ordering |
| `updated_at` | timestamptz | Yes | |

**Check constraints (logical):**

| Type | Amounts | Accounts | Category |
|------|---------|----------|----------|
| income | only `income_amount_minor` meaningful; others 0 | `inflow_account_id` set; `outflow_account_id` null | required |
| expense | only `expense_amount_minor` meaningful | `outflow_account_id` set; `inflow_account_id` null | required |
| transfer | only `transfer_amount_minor` > 0 | both accounts set, distinct | null |

**Not stored (Phase A):** running balance, money_flow generated column, cashback_amount, generic attachments.  

**SMS on transaction (Phase A schema prep):** nullable `sms_body` (full SMS text). `status` may be `sms` while body is attached. Candidate fingerprint store is separate (not on this row). Optional `sms_received_at` / row-level `sms_fingerprint` **not** used. Not general file attachments.

**Indexes:**  
`(user_id, transaction_date, sort_key)`,  
`(user_id, display_id)` UNIQUE,  
`(outflow_account_id)`, `(inflow_account_id)`,  
`(recurring_template_id)`,  
`(linked_transaction_id)`.

---

### 27.12 `transaction_tags`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `transaction_id` | UUID | PK part, FK | |
| `tag_id` | UUID | PK part, FK | |
| `user_id` | UUID | FK | Denormalized for RLS simplicity |

**PK:** `(transaction_id, tag_id)`.

---

### 27.13 `recurring_templates`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK | |
| `name` | TEXT | No | Optional label e.g. “Rent” |
| `is_active` | BOOLEAN | Yes | false = paused/stopped; no new posts |
| `type` | TEXT | Yes | `income` \| `expense` \| `transfer` |
| `income_amount_minor` | INTEGER | Yes | 0 if N/A |
| `expense_amount_minor` | INTEGER | Yes | 0 if N/A |
| `transfer_amount_minor` | INTEGER | Yes | 0 if N/A |
| `outflow_account_id` | UUID | No | Same rules as transactions by type |
| `inflow_account_id` | UUID | No | |
| `category_id` | UUID | No | Null for transfer |
| `subcategory_id` | UUID | No | |
| `payment_mode_id` | UUID | No | |
| `payee_id` | UUID | No | |
| `remarks` | TEXT | No | |
| `cashback_percent_bp` | INTEGER | Yes | Default 0 |
| `pattern` | TEXT | Yes | `daily` \| `weekly_once` \| `weekly_multi` \| `monthly_once` \| `annually_once` |
| `weekly_weekday` | INTEGER | No | 0=Mon … 6=Sun for `weekly_once` |
| `weekly_days_mask` | INTEGER | No | Bitmask Mon–Sun for `weekly_multi` (bit0=Mon … bit6=Sun) |
| `month_day` | INTEGER | No | 1–31 for monthly; clamp to last day of month |
| `annual_month` | INTEGER | No | 1–12 for annually |
| `annual_day` | INTEGER | No | 1–31 for annually |
| `start_date` | TEXT (date) | Yes | |
| `end_date` | TEXT (date) | No | Null = no end |
| `last_posted_date` | TEXT (date) | No | Last successfully created occurrence date |
| `next_due_date` | TEXT (date) | No | Cached next due; recompute if null |
| `created_at` | timestamptz | Yes | |
| `updated_at` | timestamptz | Yes | |

**Occurrence rows** live in `transactions` with `status=recurring` and `recurring_template_id` set.  
Editing an occurrence does **not** change this template.

**Indexes:** `(user_id)`, `(user_id, is_active)`, `(next_due_date)`.

---

### 27.14 Entity relationship (logical)

```
user_profile 1──* account_types
user_profile 1──* accounts
accounts.type ──o account_types.name  (soft; null allowed)
user_profile 1──* master_scope_settings
user_profile 1──* categories 1──* subcategories
user_profile 1──* payment_modes
user_profile 1──* tags
user_profile 1──* payees
user_profile 1──* transactions
user_profile 1──* recurring_templates
user_profile 1──* device_session

accounts 1──* transactions (as outflow and/or inflow)
categories 1──* transactions
payees 1──* transactions
payment_modes 1──* transactions
transactions *──* tags  (via transaction_tags)
recurring_templates 1──* transactions
transactions *──0..1 transactions (linked_transaction_id: many children → one original; reverse UI §10.8.1)
```

---

### 27.15 What is computed (not tables / not columns)

| Concept | How |
|---------|-----|
| Running balance per line | `domain/money` from opening + ordered deltas |
| Account current balance | Last running balance (or opening if no txs) |
| Cashback amount | From amount × `cashback_percent_bp` when needed |
| Home period stats | Sum filters on transactions |
| CC billed/unbilled (Phase C) | Query by dates + account settings; no statement table |
| Free remaining creates | `lifetime_creates_limit - lifetime_creates_used` (unless subscribed) |

---

### 27.16 Seed data (first run)

**Canonical code:** `storage/local/masterSeeds.ts` (starters) + `seed.ts` / `ensureMasters.ts` (apply on first run and upgrades).

| Seed | Content |
|------|---------|
| `user_profile` | Defaults: currency ₹/INR, fy_start_month=4, home_period=month, creates 0, limit from config, next_display_txn_seq=1, date/amount display formats |
| `master_scope_settings` | 5 rows, all `global` |
| `account_types` | System: Bank, Cash, Wallet, Credit card (card flag on last) |
| All pick lists | Initial `sort_order` dense from seed order |
| `categories` | **System Others** (income + expense, `is_system=true`, no subcategories) + **starter pack** (user rows): **Expense** — Food (subs: Groceries, Dining out), Transport, Rent, Shopping, Bills, Health, Entertainment; **Income** — Salary, Freelance, Interest. Icons = **emoji** (e.g. 🍔 Food, 🚗 Transport) — same scheme as accounts (`masterSeeds.ts`). |
| `payment_modes` | Starter: **UPI**, **Card**, **Net banking**, **Cash**, **Wallet** (with emoji icons) |
| `tags` / `payees` | **Empty** until user creates |
| `accounts` | None until user creates |
| Upgrade path | `ensureStarterMasters` inserts starters only when that master list is empty (idempotent; does not overwrite user data) |

---

### 27.17 Offline vs Online physical placement

| Mode | Where schema lives |
|------|-------------------|
| Offline | SQLite file on device only |
| Online | Supabase Postgres (authoritative when online) + SQLite **full mirror** cache for view-only offline |
| Column names | Keep **identical** across SQLite and Postgres so domain code is shared |
| Cache scope | **Full** user ledger snapshot after last successful sync — **not** size-capped or age-trimmed in Phase A |
| Sync timing | Canonical rules in **§7.2.1** (push on change; pull on launch / back-online / login) |

---

### 27.18 Mapping PRD concepts → tables

| PRD concept | Table / column |
|-------------|----------------|
| Offline/Online mode | `user_profile.data_mode` |
| Online sync timing | Product rules **§7.2.1** (not a separate table) |
| Currency symbol | `user_profile.currency_symbol` |
| FY start April | `user_profile.fy_start_month` |
| Remember home period | `user_profile.home_period_*` |
| Freemium creates | `user_profile.lifetime_creates_*`, `plan_tier` |
| T-000001 | `transactions.display_id` + `user_profile.next_display_txn_seq` |
| Opening balance | `accounts.opening_balance_minor` + `opening_as_of_date` |
| Card statement fields | `billing_cycle_day` (close day), `payment_due_day` (**grace days**), `credit_limit_minor` |
| Account type list | `account_types` (name key, `is_system`, `is_credit_card`, `sort_order`) |
| Account’s type | `accounts.type` = type name or null |
| List order | `sort_order` on types, accounts, categories, subcategories, payment_modes, tags, payees (§12.9) |
| Date display preference | `user_profile.date_display_format` |
| Amount display preference | `user_profile.amount_display_format` |
| Account emoji icon | `accounts.icon` |
| Master emoji icons | `categories.icon`, `subcategories.icon`, `payment_modes.icon`, `payees.icon` (emoji; tags have no icon) |
| Global/Account-wise | `master_scope_settings` + `account_id` null/set on masters |
| Others category | `categories.is_system` |
| Multi tags | `transaction_tags` |
| Reconcile checkbox | `transactions.is_reconciled` |
| Refund link (forward) | `transactions.linked_transaction_id` on child |
| Refund link (reverse on original) | Query children by `linked_transaction_id`; UI **§10.8.1** |
| Recurring | `recurring_templates` + txs with `status=recurring` |
| Excel import | Writes `transactions` (+ tag links); no reconcile column |
| One active device | `device_session` |

---


---

## 28. Phase A UI design system (canonical)

Frozen from owner review of `prototype/ui-screens/` plus **shipped Expo UI** (HTML is **throwaway**). Rebuild in Expo + NativeWind + **Manrope**. Code tokens: `ui/theme/tokens.ts`.

### 28.0 Design contract (read first — do not restate on every screen)

**Purpose:** Owners and implementers should **not** re-specify colors, headers, buttons, or field chrome on every feature request. Those live **once** here.

| Rule | Detail |
|------|--------|
| **Default to global** | Every screen inherits §28.1–28.5 unless a per-screen subsection explicitly overrides. |
| **Deltas only** | Per-screen sections (§28.8+) list **content, layout order, and exceptions** — not fonts, surface colors, or button recipes. |
| **Reuse components** | Prefer existing `ui/components/*`. New one-off chrome needs a PRD amendment. |
| **Library-first** | Prefer **existing maintained libraries** over reinventing UI/infra (see §5.8, §19.1). Examples: drag → `react-native-sortables`; date calendar → `react-native-ui-datepicker`. **Several libraries may be candidates** for one use case — evaluate Expo/Android fit, theming, and maintenance, then pick the best. Do not invent custom drag/calendar/Excel stacks. |
| **Conflicts** | This §28 wins over marketing extract (`design-app.md` YAML), chat, and prototype HTML. |

**When adding a screen, implementers must:**

1. Apply global shell (§28.2) and tokens (§28.1).  
2. Use shared fields/buttons/manage patterns (§28.3–28.5).  
3. Read only the matching **per-screen** subsection for structure and special rules.  
4. Not invent alternate headers, tab bars, or card recipes without updating this PRD.

---

### 28.1 Theme tokens

| Token | Value / rule | Code |
|-------|----------------|------|
| Font | **Manrope** 400–800 only | `fonts.*` |
| Background | `#000814` | `colors.background` |
| Surface / cards | `#0a1f3d` (alt `#081b36`) | `colors.surface` |
| Primary | `#1c6cff` | `colors.primary` |
| Primary bright / soft | `#3d82ff` / soft rgba wells | `primaryBright`, `primarySoft` |
| Text primary | `#f0f4fa` | `colors.textPrimary` |
| Text soft / muted / secondary | slate-blues | `textSoft`, `textMuted`, `textSecondary` |
| Money + | `#3dde7a` | `moneyPositive` |
| Money − | `#ff7a8a` | `moneyNegative` |
| Stroke | white alpha 0.07 / 0.12 | `stroke`, `strokeStrong` |
| Card radius | ~18 | `radii.card` |
| Field / CTA height | **52** | `space[52]`, `BUTTON_HEIGHT` |
| **Semantic footer buttons** | Soft tint **wells** + matching **hue labels** (not neon solid fills). Success / warning / danger each have bg + border + label tokens | `btnSuccess*`, `btnWarning*`, `btnDanger*` |
| **Dialog chrome** | Dim navy backdrop; warning/danger accent bar | `dialogBackdrop`, `dialogAccentWarning`, `dialogAccentDanger` |
| **Copilot accents** (section chips) | Blue `#1c6cff`, Green `#00cc4b`, Orange `#f68002`, Pink `#ff33aa`, Red `#ff4433` + soft fills | `accent*`, `settingsSectionAccents` |
| Switch | Soft on-track (not neon primary); distinct off track + thumbs | `switchTrack*` / `switchThumb*` |

Do **not** implement marketing chrome (floating 3D chips, 112px heroes, Jokker/Matter, light mode, Apple/Google login).

---

### 28.2 Global app chrome

| Element | Rule |
|---------|------|
| **App name** | Placeholder **`Expense Manager`** (`ui/branding.ts` → `APP_NAME`). Change only there when product name is final. |
| **In-screen header (`AppHeader`)** | **Always** show app name as small **eyebrow** above the **screen title** (same spacing as original “Your money” layout — do not add a second centered brand row that pushes content down). Optional trailing **HeaderIconButton** (circular ring border). |
| **Tab screens** | `headerShown: false`; `AppHeader` + `Screen` with top safe edge. All tabs must share the **same header vertical start** so switching feels stable. |
| **Stack screens** | Native stack header; title = screen name (e.g. New account, Account types). Back affordance. Body uses `Screen` with left/right/bottom edges as needed. |
| **Screen shell** | `Screen`: dark bg, horizontal pad 16, optional scroll. |
| **Bottom tab bar** | Floating pill; **only** routes in the allowlist: **Home**, **Settings**. **Never** show Accounts/Masters as a tab. Future: **CC Tracker**. Equal-width slots. |
| **Empty states** | `EmptyState`: icon well + title + body + optional primary CTA. |
| **Keyboard** | Forms: keyboard-aware scroll so focused fields stay above keyboard; keyboard closed = normal (no forced empty scroll). |

---

### 28.3 Money & date display (global)

| Rule | Detail |
|------|--------|
| **Currency** | Symbol from profile (default ₹) + amount format `indian` \| `western` \| `integer`. |
| **Decimals** | Max **2** when not integer; live grouping in amount fields. |
| **Colors** | + green; − soft red; zero neutral. Transfer amounts neutral unless signed. |
| **Credit cards** | Positive number = outstanding; **never** say “owed”. |
| **Dates** | Storage always **ISO `YYYY-MM-DD`**. Display via profile format. Fields may show `date · Day` (weekday after middle-dot). |

---

### 28.4 Shared interactive patterns (global)

#### Buttons (`Button`)

| Variant | Use | Visual (shipped) |
|---------|-----|------------------|
| **primary** | Default blue CTA | Solid primary fill + white label |
| **success** | Save / confirm | Soft **green** well + green label (`btnSuccess*`) — **not** neon solid fill |
| **warning** | Cancel / dismiss without save | Soft **amber** well + amber label (`btnWarning*`) |
| **danger** | **Delete / destructive only** | Soft **rose** well + rose label (`btnDanger*`); always pair with confirm |
| **secondary / ghost** | Lower emphasis | Surface / transparent + muted label |

**Why soft wells:** On the deep navy canvas, solid neon green/yellow/red footers fight the Copilot dark mood. Hue still encodes meaning (green = save, amber = cancel, rose = delete); fills stay calm.

Equal-width footer pills when Cancel · Delete · Save share a row; transparent footer bg; explicit height (`BUTTON_HEIGHT` = 52). Android: never size the colored pill with `flex: 1` inside `Pressable` (collapses height).

#### Confirm / warning dialogs (`WarningDialog`)

| Rule | Detail |
|------|--------|
| **When** | Prefer **`WarningDialog`** over system `Alert.alert` when the user needs **quantified impact** before confirm (counts, names, “transactions affected”, backup urge). |
| **Chrome** | Modal card on dim backdrop; optional **tone** `warning` \| `danger` accent; title + message + optional detail rows + footnote. |
| **Actions** | Cancel (warning/soft) + Confirm (success or danger when destructive). |
| **Multi-step** | Parents own multi-step flows (e.g. account delete §9.4 two warnings) by swapping copy and re-opening — do not invent a second dialog system. |
| **Masters / deletes** | Category → Others reassignment, type delete → blank accounts, mode/tag/payee clear links: use this pattern. |

#### Text / amount / date fields

| Component | Rule |
|-----------|------|
| **FieldLabel** | Uppercase name; optional `(helper)` same line, normal case. |
| **TextField** | Dark inset, 1.5 stroke, radius md, min height 52. |
| **AmountField** | Currency prefix; live format; integer mode → number pad; else decimal pad. Tap may open calculator (§28.6). |
| **DateField** | Side-well calendar (24px icon, primary accent on **right** of well); typed entry + **library calendar sheet** (`react-native-ui-datepicker`). **Toolbar:** Cancel (bordered pill) · title **Select date** (not the field label) · **Today** (bordered pill, same chrome as Cancel — border on **inner View** for Android). **Today** only jumps the grid to this month (does not save). **Tap a day** commits the field and closes (no Done). Today-cell outline in the grid; selected day solid primary. ISO storage; display format + optional weekday in-field (` · Mon`). No separate weekday line under the field. |
| **SelectField** | Single select: field shows value (or placeholder) + chevron; tap opens bottom sheet (search if many options). Options may show badges (e.g. **CC ✓** when type has credit-card behaviour). Replaces overflow pills for account type on the account form. |
| **Toggle** | Custom animated switch; on/off must read as different (muted blue on, dark slate off); size ~15% under default iOS; spring animation. |
| **Icon / emoji field (`EmojiIconField`)** | **One control for accounts + all masters that have icons.** Side-well preview; free-type/paste **one grapheme**; red **×** clears; optional **30 quick-pick** emoji row (`MASTER_EMOJI_PICKER`); label `Icon (any emoji)`. Normalize via `normalizeMasterEmoji` (legacy Ionicon keys → emoji map). Account lists use type-default when empty (`resolveAccountEmoji`). |
| **Centered overlays** | Create/edit master modals and dialogs use **`CenteredOverlay`** (dim navy backdrop + card) — same shell language as `WarningDialog`. |

#### Manage-list row (Settings list CRUD — accounts, account types, masters)

**One recipe for all manage lists** so Accounts, Account types, and masters stay consistent:

| Element | Rule |
|---------|------|
| **Toolbar** | Label `Sort:` + **A→Z** / **Z→A** pills (border on **inner View**, surface fill, `textMuted` border — Android-safe) + spacer + circular **Add** `HeaderIconButton`. |
| **Hint** | One muted line under toolbar (drag / drop behaviour). |
| **Card row** | Surface + **1.5** `strokeStrong` + `radii.card`; vertical pad ~12. |
| **Body** | Tap opens edit (form or modal). Leading content left-aligned. |
| **Top-right trail** | **›** chevron and **☰** drag handle **side-by-side at top-right** (not a tall right rail that steals width from body). |
| **Drag** | `react-native-sortables` (or equivalent): custom handle only; insert strategy; visible drop indicator (dashed primary border). |
| **Persist** | On drop / A→Z: UPDATE `sort_order` only (dense 0…n−1); no delete/recreate rows for reorder. **A→Z uses the same dense reorder write as drag** after an in-memory plan + immediate paint (§12.9 implementation rule). |
| **Order scope** | **Flat list** for global order (Home + pickers). Do not group rows by type on the manage list if that breaks global sort — type is shown **on the card** instead. |

#### Account surface card (Home / summary cards — `AccountCard`)

| Element | Rule |
|---------|------|
| Surface | Same card chrome as manage rows (1.5 stroke). |
| Type | Optional uppercase label (Home may show type; manage list shows type as card header line). |
| Name | Bold; ~**15% larger** than body `lg` (≈18). |
| Glyph | `EmojiIcon` well; letter/digit icons use **light** text color. |
| Home extras | Balance (colored) + period I/E/T cells with amount + txn count (zeros until transactions ship). |

---

### 28.5 Form field chrome (side-well detail)

| Pattern | Rule |
|---------|------|
| **Side-well field** | Height **52**; left tinted well (`primarySoft`); **3px primary accent on the RIGHT edge of the well**; text fills remainder. |
| **No redundant sections** | Do not title a block “Opening” above “Opening balance”. Prefer short section labels only when needed (e.g. Card details, Icon). |
| **Footer actions** | One row: **Cancel** (`warning` soft amber) · **Delete** (`danger` soft rose, edit/CRUD only + **WarningDialog**) · **Save** (`success` soft green); equal-width pills when sharing a row. |

---

### 28.6 Overflow pills, list order, amount calculator

#### Overflow pill row (tags / multi-select)

Still valid for **tags** and multi-select chips: fit + **…** sheet; order = `sort_order`. **Account type on the account form uses SelectField** (§28.4), not pills.

#### List order

See **§12.9**. Manage UI: A→Z / Z→A + drag (§28.4 manage-list row).

#### Amount calculator

| UI | Rule |
|----|------|
| Open | Tap AmountField |
| Keypad | Digits, decimal (if allowed), **+ − × ÷**, clear, backspace, **±** |
| Confirm | Green tick → commit → close |
| Discard | Red cross / back → no change |
| Signed | Negative finals allowed; form rules still on Save |

---

### 28.7 Settings root (groups + tiles + accents)

Matches **§12.10**.

| Rule | Detail |
|------|--------|
| **Layout** | Scroll: group labels + card of tiles. |
| **Tile** | Leading icon well (section accent) · title · trailing summary · chevron if navigable. |
| **Section accent** | Data=blue, Display=orange, Masters=green, **Intelligence=purple**, Coming soon=pink (`settingsSectionAccents`). Label color + left accent bar + icon soft fill + border tint. |
| **Forbidden on root** | Expanded radios, full master tables, multi-option dumps. |
| **Detail** | Stack push; header = tile title. |
| **Muted tiles** | Coming soon / non-navigable: reduced opacity; no chevron. |

---

### 28.8 Screen: Onboarding

| | |
|--|--|
| **Entry** | `/onboarding` when mode unset |
| **Chrome** | `Screen` scroll; no tab bar |
| **Content** | Mode cards Offline / Online; Continue primary CTA |
| **Global** | Tokens, buttons only — no second design system |

---

### 28.9 Screen: Home

| | |
|--|--|
| **Entry** | Tab Home |
| **Chrome** | `AppHeader` title **Overview** + search icon; period control; liquid total card |
| **Accounts** | Ordered by `accounts.sort_order` (same as Masters → Accounts). Cards per §28.4 Account surface card. |
| **Manage link** | Deep-link to **Settings → Accounts** (`/settings/accounts`), not a tab. |
| **Empty** | `EmptyState` → Add account |
| **Deltas only** | Period dropdown; I/E/T stats on cards (may be zero until txs). |

---

### 28.10 Screen: Settings root

| | |
|--|--|
| **Entry** | Tab Settings |
| **Chrome** | `AppHeader` title **Settings** |
| **Groups** | Data · Display · Masters · **Intelligence** · Coming soon (§28.7 accents) |
| **Masters tiles (shipped)** | Accounts · Account types · Categories · Payment modes · Tags · Payees — each with **count summary** + chevron |
| **Intelligence tiles** | **Recurring** (ticket **10**); **SMS Helper** (Phase B — hide on iOS per SMS PRD) |
| **Not on root** | Subcategories (nested under Categories); catch-up review (modal only) |
| **Deltas only** | Tile summaries and routes; no inline pickers |

---

### 28.11 Screen: Date format / Amount format (detail)

| | |
|--|--|
| **Entry** | Settings → Display tiles |
| **Chrome** | Stack title; list of options with sample + radio/selected state |
| **Deltas only** | Option lists and examples; field chrome from §28.4–28.5 if any |

---

### 28.12 Screen: Account types manage

| | |
|--|--|
| **Entry** | Settings → Masters → Account types |
| **Chrome** | Stack title **Account types**; manage-list pattern §28.4 |
| **Row body** | Name + meta (System/Custom · Card) |
| **Edit** | Modal: name (system locked), **Toggle** credit-card behaviour; footer row **Cancel** · **Delete** (non-system only) · **Save** (soft semantic variants §28.4); Delete → **WarningDialog** (accounts using type go blank) |
| **Order** | Flat drag + A→Z/Z→A → `account_types.sort_order` |

---

### 28.13 Screen: Accounts manage (Masters)

| | |
|--|--|
| **Entry** | Settings → Masters → Accounts (also Home “Manage”) |
| **Chrome** | Stack title **Accounts**; **same** manage-list chrome as Account types (§28.4) |
| **List shape** | **Flat** (not grouped by type) so sort/drag is global for Home |
| **Card content** | **Type** (uppercase, ~body size) · **Name** (~15% larger) · metrics grid full width under header: **Start** date + **Opening** amount · **Last txn** date + **Current** amount. Type not repeated as a group header. |
| **Last txn** | Max `transaction_date` for account; if none → “No transactions”. |
| **Current balance** | Until running-balance engine: equals opening when no txs (§9.3). |
| **Order** | Flat drag + A→Z/Z→A → `accounts.sort_order`; Home uses this order |
| **Add** | Toolbar + → `/accounts/new` |
| **Tap row** | → `/accounts/[id]/edit` |

---

### 28.14 Screen: New / Edit account

| | |
|--|--|
| **Entry** | Stack from Home empty CTA, Accounts manage Add, or card tap |
| **Chrome** | Stack title only (**New account** / **Edit account**) — no in-body page title |
| **Fields (order)** | Name · **Type** (`SelectField` + CC badge in sheet) · Opening/Outstanding amount · As-of date · Card block if type is card · Icon (one emoji + red clear) |
| **No** | Basics section title; overflow type pills; emoji suggestion chips; weekday line under date |
| **Footer** | **Cancel** · **Delete** (edit only, §9.4 two warnings + Excel urge via **WarningDialog**) · **Save** — same row, soft semantic variants (§28.4) |
| **Keyboard** | Keyboard-aware scroll for all fields |

---

### 28.15 Screens: Master manage lists (Categories, modes, tags, payees) — **shipped**

| | |
|--|--|
| **Entry** | Settings → Masters tiles (drill-in; not expanded on root) |
| **Chrome** | Same manage-list recipe as Accounts / Account types (§28.4): **ManageListToolbar**, **ManageSortableList**, `useManageSortableList`, flat drag, A→Z / Z→A, card rows |
| **Categories** | Kind filter chips (All / Expense / Income); system **Others** reorderable, not editable/deletable; row opens subcategories; emoji + kind meta |
| **Icons** | **Emoji** via `EmojiIconField` / `MasterEditorModal` `showIcon` — same as accounts |
| **CRUD** | `MasterEditorModal` on `CenteredOverlay`; soft Cancel · Delete · Save; deletes use **WarningDialog** + cascade rules (§12.4–12.7); validation/notices via `useNoticeDialog` |
| **Order** | `sort_order`; A→Z scope respects current kind filter; filter **All** partitions by kind (§12.9) |
| **Seeds** | §27.16 / `masterSeeds.ts` (emoji) |

---

### 28.15b Screen: Subcategories manage — **shipped**

| | |
|--|--|
| **Entry** | From Categories (row affordance) or `/settings/subcategories` · optional `?categoryId=` scrolls/highlights parent box |
| **Chrome** | Stack title **Subcategories** (or parent-specific when deep-linked); kind filter chips matching Categories |
| **Layout (delta)** | **Grouped by parent category** — each category is a surface **box**; sub rows are compact drag tiles **inside** that box only. Not a flat global sub list. |
| **Add** | **+** on each category box header (not a single global Add that ignores parent). Toolbar A→Z/Z→A applies **within each parent** (partitioned plan). |
| **Edit** | Modal: name + emoji; optional parent category change via SelectField (must not be system Others). |
| **System Others** | Boxes for Others may appear empty; **cannot** add subs under Others (`domain/masters`). |
| **Order** | Drag within parent only → `subcategories.sort_order` for that `category_id`. A→Z uses same domain plan + dense reorder (partition = parent), not a flat global sub sort. |

---

### 28.16 Screens: Transactions (form / list / detail) — target

Unchanged product rules: §10.4b, §10.12. Visual: global §28.0–28.5 + ledger density ≥10 cards; type tints (`moneyFlow` screen washes); master **emoji** once.

**Amount entry status:** Product rule remains full calculator (§9.2c / §28.6). Shipped UI currently uses **inline AmountField** (grouped keyboard entry). Calculator screen is still required before transaction forms ship.

---

### 28.17 Component & file map (shipped / in progress)

| Concern | Module |
|---------|--------|
| Tokens / accents / soft buttons / dialog / moneyFlow | `ui/theme/tokens.ts` |
| App name | `ui/branding.ts` |
| Header / icon button | `ui/components/AppHeader.tsx` |
| Screen / Empty / Button | `Screen`, `EmptyState`, `Button` |
| Overlay shell | `CenteredOverlay` |
| Fields | `FieldLabel`, `TextField`, `AmountField`, `DateField`, `SelectField`, `Toggle`, **`EmojiIconField`** |
| Account form / card | `AccountForm`, `AccountCard`, `buildAccountInput`, `EmojiIcon` |
| Confirm / notice | `WarningDialog`, `useNoticeDialog` |
| Manage lists | `ManageListToolbar`, `ManageSortableList`, `manageListStyles`, `useManageSortableList`, `useReorderWriteChain` |
| Master create/edit modal | `MasterEditorModal` (name + optional emoji + soft footer) |
| Money display | `MoneyText` |
| Multi-select pills | `OverflowPillRow` / `MultiSelectPillRow` (tags on txn form) |
| Emoji normalize | `ui/emoji/masterEmoji.ts` |
| Tab bar | `FloatingTabBar` (allowlist routes only) |
| Domain | `domain/money`, `domain/dates`, `domain/listOrder` (`planAlphabeticalListOrder`), `domain/masters` |
| Storage | `storage/local` — accounts, accountTypes, profile, categories, subcategories, paymentModes, tags, payees, masterSeeds, ensureMasters, denseSortUpdate, dbWrite |
| Mode | `storage/mode` — AsyncStorage gate + `DataModeContext` |

**Architecture detail:** §6.4 module depth map. **As-built:** `docs/IMPLEMENTATION.md`.

---

### Owner gate

Phase A coding is **underway** against this PRD. Further product changes still require explicit owner confirmation when ambiguous.

Suggested phrase for new large work: **“Looks good, build it”** (or section numbers to correct, especially §6.4 / §9 / §12.7 / §12.10 / §27–§28).

*End of PRD v4.18*
