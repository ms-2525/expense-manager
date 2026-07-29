# Product Requirements Document (PRD)

**Product:** Personal Expense / Finance Manager (working title)  
**Audience:** Individuals — salaried and personal finance users (**not** businesses)  
**Document version:** 4.6  
**Status:** **Grilling complete + stack locked + full DB schema + Phase A UI design frozen (§28) + Online sync policy locked (§7.2.1) + reverse refund-link UI locked (§10.8)** — awaiting owner **"PRD approved, start coding"** before app code (prototype HTML is throwaway).  
**Author:** Product owner (non-coder) + AI-assisted specification  
**Supersedes:** old `AI_Personal_Finance_OS_PRD_V2.docx` (removed; historical only); earlier drafts v4.0–v4.3a of this file  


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
| Structure | **One master PRD** (this file) |
| Phases | Inside this document — not separate PRDs |
| Coding | **Do not start** until owner explicitly approves |
| Conflicts | **This PRD wins** over chat memory or old v2 docx |
| Vague requests later | Re-clarify against this PRD before coding (no silent assumptions) |
| Database | **§27** is the canonical table/column list for Phase A (SQLite + Supabase) |
| UI / visual design | **§28** is the canonical Phase A UI system (wins over raw Copilot extract files) |

---

## 1. Executive summary

Build a **mobile-first personal finance app** for individuals with:

- Trustworthy **running balances** (per line, recalculated after changes)
- First-class **Excel import/export** on Android (template, all-or-nothing, preview)
- **Recurring** templates with catch-up on correct dates
- **Master data** (categories, subcategories, payment modes, tags, payee/payer) with **Global or Individual scope per type**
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
| **Account** | Bank, credit card, cash, or wallet bucket with opening balance + as-of date |
| **Transaction** | One money event: income, expense, or transfer |
| **Transfer** | One record moving money between two of the user’s accounts (not income/expense) |
| **Running balance** | Balance of an account **after** a given transaction in sort order |
| **Opening balance** | Starting point for an account as of a date |
| **Master** | Selectable list item: category, subcategory, payment mode, tag, payee/payer |
| **Global (master scope)** | Master visible for all accounts |
| **Individual (master scope)** | Master belongs to one account only |
| **Others** | System category; catch-all; user can select; cannot edit/delete/subcategorize |
| **Display id** | User-facing `T-000001` style reference |
| **Reconciliation tag** | Optional checkbox “I’ve matched this to my statement” — **no lock logic** |
| **Recurring template** | Rule that creates real transactions on a schedule |
| **Occurrence** | A real transaction created from a template |
| **Offline mode** | Data only on phone; full edit offline |
| **Online mode** | Cloud account; full edit only with internet; **view-only** offline from cache |
| **Create (freemium)** | Counting unit: new transaction saved (manual, import row, or recurring post) |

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
- Open banking / SMS / AI chat  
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
8. **Libraries over custom hacks**  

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
| AI / SMS | **Not in Phase A** | Separate module later |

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
| `domain/money` | Signed deltas, running balance, ordering, minor-unit conversion | UI, Excel I/O, Supabase calls |
| `domain/masters` | Global/Individual resolution, conversions, Others | Screens |
| `domain/recurring` | Next due, catch-up list, template rules | Direct UI layout |
| `domain/freemium` | Create counting, limit checks | Hardcoded store UI only |
| `importExport/excel` | Parse, validate (Zod), template, export workbook | Balance math (call domain) |
| `storage/local` | SQLite persistence (Offline + cache) | Business rules |
| `storage/cloud` | Supabase auth + Postgres access | Business rules |
| `storage/mode` | Offline vs Online adapter selection | |
| `ui/*` | Screens only; call domain/storage | Reimplement money math |

**Rule:** UI never recalculates balances with ad-hoc code; it calls `domain/money`.

**Rule:** Excel module validates with Zod then calls domain + storage to commit — never writes balances by hand.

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

Charts, **CC statement visualization only**, attachments optional, budgets.

### Phase B — Intelligence

AI quick-add; later chat/SMS.

### Later cross-cutting

Master Excel import, web UI, multi-device edit, offline-edit outbox, drag reorder same-day.

---

## 9. Accounts

### 9.1 Types

`bank` | `credit_card` | `cash` | `wallet`  
Not Phase A: investment.

### 9.2 Opening balance

| Field | Rule |
|-------|------|
| Opening balance | Required; 2 decimals |
| As-of date | Required |
| Credit card copy | User enters **amount currently owed** (positive number meaning outstanding) |
| Credit limit | Optional field for Phase C viz; not required for balances |

**Display:** always **2 decimal places** with currency **symbol** (default ₹).  
**Storage (stack-locked):** integer **minor units** (e.g. paise) **or** a decimal library — **never** raw JS floats for ledger math. Convert at UI and Excel boundaries.

### 9.3 Balance sign convention (locked for implementers)

**Asset accounts** (bank, cash, wallet): higher balance = more money you have.

**Credit card:** balance number means **outstanding owed** when positive.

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

### 9.5 New account when masters are Individual

- For each master type still **Global**: new account sees global lists.  
- For each master type **Individual**: new account starts with **empty** user lists, except system **Others** (categories) always available.  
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

Amounts obey §9.2 storage rule (integer minor units or decimal lib; never raw floats). UI/Excel always **2 decimal places**.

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

### 10.11 Source / status (for later AI/SMS; set now)

`transaction_status`: `manual` | `recurring` | (later: `ai`, `sms`)  
Import → `manual`. Recurring posts → `recurring`.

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
**Accounts** also support an optional **icon** for lists/forms.

### 12.2 Settings + form UX

- Full CRUD in Settings for each.  
- Add/Edit transaction: **searchable dropdowns** (type to filter); **must select existing**.  
- **Manage** control beside each field → that Settings screen.  
- **No create-on-type** on the form.  
- **Remarks only** free text + suggestions from past remarks.  
- **Icons:** categories, subcategories, payment modes, payees, and accounts may each have an icon key; show **once** as leading glyph in pickers (never emoji+text duplicate).  
- Ledger list icon resolution: **subcategory icon if set, else category icon** (§10.12 / §28).  

### 12.3 Tags

Multiple per transaction; from master list only.

### 12.4 Payment mode

Optional. Delete → warn → **clear** on transactions.

### 12.5 Payee/payer and tags delete

Same pattern as payment mode: warn → **clear / remove tag links** on transactions (do not block delete).  
(Categories use Others reassignment instead.)

### 12.6 Subcategory delete

Warn → set subcategory null on affected txs → delete subcategory.

### 12.7 Categories

- Income vs expense type.  
- Starter pack (seed at first run).  
- **Others:** system; selectable; no edit/delete/subcategories; always available.  
- Delete user category → warn → move txs to **Others** → delete.  
- No system category “Transfers”. Custom name “Transfer” allowed under income/expense.  

### 12.8 Global vs Individual (Phase A full)

**Five independent switches** (one per master type).

| Scope | Storage intent |
|-------|----------------|
| Global | `account_id` null / GLOBAL |
| Individual | `account_id` = specific account |

**Default for new users:** all five **Global** + seeds.

**Switch Individual → Global:** warn → unique names (per type rules) become global → re-point FKs → remove redundant individuals.  
**Switch Global → Individual:** warn → **clone** full global set to **each** account → re-point txs to that account’s clones.

**Dropdown resolution:**

| Tx type | When Individual |
|---------|-----------------|
| Expense | Masters for **outflow** account |
| Income | Masters for **inflow** account |
| Transfer | No category; mode/tags/payee from **outflow (from)** account |

Subcategory must belong to selected category and be valid in scope.

---

## 13. Recurring

### 13.1 Model

Template + real occurrence transactions.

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

- Create **all** missed occurrences with **scheduled dates** (not open date).  
- Cap **24 posts per template per open**.  
- Notice: “Created N recurring transactions.”  
- Free tier: each post counts; if batch would exceed remaining creates → **post none of that batch**; prompt subscribe.  

### 13.6 Edit

- Edit occurrence = **instance only**.  
- Edit template = future only.  
- Pause/stop without deleting history.  

### 13.7 Excel

Does not create templates.

---

## 14. Excel import / export

### 14.1 Scope

Phase A: **transactions only**. Later: master bulk import.

### 14.2 Export

- **All** transactions every time.  
- `.xlsx`; Android share.  
- Dates `YYYY-MM-DD`.  
- Include: display id, all business fields, **Reconciled**, optional running balance columns for readability.  

### 14.3 Import wizard (workflow)

1. Download official template (Instructions sheet + Data sheet + 1 sample row).  
2. User fills file (often on laptop).  
3. Pick file in app (≤ **1000** data rows).  
4. Validate every row (Zod/schema + domain rules).  
5. Errors → **block all**; show count + **few examples** with **column names**.  
6. OK → **preview** → user confirms → insert all → assign `T-…` → recalc balances → status `manual`.  
7. All-or-nothing.  

### 14.4 Dates

- Accept Excel real dates and text `YYYY-MM-DD`.  
- Reject ambiguous text-only regional dates.  
- Template instructs: format cells as date `YYYY-MM-DD`.  

### 14.5 Canonical import headers (Data sheet)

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
| Tags | No | Semicolon or comma-separated names; all must exist |
| Payee Payer | No | If set, must exist in scope |
| Remarks | No | Free text |
| Cashback Percent | No | 0–100 |
| Linked Transaction Id | No | `T-######` must exist if set |

**Forbidden on import template:** Reconciled, Balance, Id (UUID), User Id, Money Flow, Cashback Amount, Created At.

### 14.6 Free tier

Import row count > remaining free creates → block entire import.

---

## 15. Monetization

| Item | Rule |
|------|------|
| Model | Subscription freemium |
| Counts as create | Manual save, each import row, each recurring occurrence |
| Does not count | Edits, deletes, reconcile toggle, master CRUD |
| At limit | Block creates; allow edits/views |
| N and price | Config constant; example 100; set before store launch |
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

| Screen | Purpose |
|--------|---------|
| Onboarding | Offline vs Online |
| Auth | Sign up / login |
| Home | Search, period **dropdown**, account cards with I/E/T + counts, recent |
| Accounts | CRUD, opening, card fields |
| Transaction form/list/detail | CRUD per §10.4b/§10.12/§28, running balance, link, reconcile |
| Recurring | Template CRUD, pause/stop |
| Masters settings | Five types + scope switches |
| Excel hub | Template, import, export |
| Settings | Currency, FY month, PIN, mode, delete, subscription placeholder |

---

## 19. Clean / maintainable code (mandatory for all vibe-coding)

### 19.1 Libraries first (must match §6.2)

Use the **locked stack**: Expo, expo-sqlite, Supabase, Zod, date-fns, ExcelJS, TanStack Query, NativeWind, etc.

Do **not** hand-roll Excel parsers, date math, form schema validation, or float money math if a maintained library / integer minor units exist.

### 19.2 Principles

- **KISS / YAGNI** — no generic framework for imaginary features.  
- **Separation of concerns** — UI ≠ domain ≠ storage.  
- **DRY** — abstract at third duplication, not first.  
- **Fail fast** — validate at form submit and import boundary.  
- **One file, one job** — no 1000-line god screens.  
- **No silent catch** — user-visible errors.  
- **No debug logs left** in production paths.  
- **Type-safe** models for money and masters.  

### 19.3 Forbidden

- UI components that directly rewrite balances with inline arithmetic copies  
- Partial import “best effort”  
- User-editable running balance  
- Inventing multi-currency  
- Building web UI in Phase A “while we’re here”  
- Switching to Flutter/Firebase/web-first without PRD amendment  
- Using IEEE floating point as the ledger amount type  
- Building a multi-device offline-edit sync engine in Phase A  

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
| A3 | Masters CRUD Global-only first path + Others |
| A4 | Transactions CRUD + running balance + transfers |
| A5 | Individual scope switches + conversions |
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
- [ ] 4 account types; opening + as-of; card owed copy  
- [ ] Running balance per line; mid edit recalculates  
- [ ] Transfer one record two ledgers  
- [ ] Negative expense refunds; optional link UX  
- [ ] **§10.8.1:** original detail shows reverse “Linked transactions” when any child points at it; child shows linked original; many children → one original; no reverse column stored  

- [ ] `T-…` ids; never reused  
- [ ] Reconcile checkbox; export only  
- [ ] Masters: searchable dropdowns; manage links; remarks free+suggest  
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

Budgets, attachments, AI/SMS/chat, web UI, multi-device edit, offline-edit Online, master Excel import, partial import, investment accounts, multi-currency, Hindi UI, refund toggle, system Transfers category, user-edited balance, recon column on import, formal period lock.

---

## 23. Open items (non-blocking)

| Item | Notes |
|------|--------|
| App name | TBD |
| Free tier N / prices | Config before store |
| Starter seed lists exact names | Choose at A3 |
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
| Masters | Global/Individual **per type** |
| Form | Select only; remarks free |
| Tags | Multi |
| Recurring | Yes; catch-up all; cap 24 |
| Budgets/attachments | Not Phase A |
| Reconcile | Checkbox; export only |
| Export | All txs; YYYY-MM-DD |
| Import dates | YYYY-MM-DD + Excel serial dates |
| Home | Period picker; income/expense/transfer stats |
| Devices | One active |
| Online cache | Full SQLite mirror; no size/age window Phase A |
| Online sync | **§7.2.1** — write-through (cloud then cache) on every successful change; full pull on launch/foreground/back-online/login; no timer sync; no offline-edit queue |
| Save honesty | Success only after confirmed write (Online: cloud; Offline: SQLite) |
| Freemium | Lifetime creates; block over-limit import |
| Cloud delete | Export + wipe |
| Account delete | Nuclear + 2 warnings |
| Language | English UI |
| Grill | Frozen |
| Tech stack | **Locked** §6.2 — Expo RN, SQLite, Supabase, Zod, date-fns, ExcelJS, TanStack Query, NativeWind; minor-unit money; no Flutter/Firebase default |
| Database schema | **§27** — 12 tables, full columns for Phase A |
| UI design Phase A | **§28** — Manrope, tokens, home/add/ledger from prototype |
| Payee field labels | Dynamic: Payee/Merchant · Payer/Source · optional on transfer |
| Money colors | + green / − soft red; no “owed” copy |
| Master icons | Account, cat, subcat, mode, payee; list icon = sub else cat |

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

---

## 26. Design references

| Priority | File | Role |
|----------|------|------|
| **Canonical** | **§28** in this PRD | Phase A UI rules to implement |
| Working notes | `prototype/ui-screens/UI_DECISIONS.md` | Same decisions (must match §28) |
| Throwaway mockup | `prototype/ui-screens/index.html` | Visual reference only — not production code |
| Inspiration | `PRD/design-app.md` | Copilot-like dark finance mood |
| Inspiration | `PRD/design-auth.md` | Auth screen mood |

When inspiration conflicts with §28, **§28 wins**.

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
| 3 | `accounts` | Bank / card / cash / wallet |
| 4 | `master_scope_settings` | Global vs Individual switch **per** master type |
| 5 | `categories` | Income/expense categories (incl. system Others) |
| 6 | `subcategories` | Optional under a category |
| 7 | `payment_modes` | UPI, Card, Cash, … |
| 8 | `tags` | Tag master list |
| 9 | `payees` | Payee / payer master list |
| 10 | `transactions` | Ledger rows |
| 11 | `transaction_tags` | Many tags per transaction |
| 12 | `recurring_templates` | Recurring rules that spawn transactions |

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
| `created_at` | timestamptz | Yes | |
| `updated_at` | timestamptz | Yes | |

**Indexes:** PK `id`.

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

### 27.4 `accounts`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK | |
| `name` | TEXT | Yes | Unique per user (case-insensitive recommended) |
| `type` | TEXT | Yes | `bank` \| `credit_card` \| `cash` \| `wallet` |
| `opening_balance_minor` | INTEGER | Yes | Minor units; card = outstanding owed as positive |
| `opening_as_of_date` | TEXT (date) | Yes | `YYYY-MM-DD` |
| `credit_limit_minor` | INTEGER | No | Card only; for Phase C viz; null otherwise |
| `billing_cycle_day` | INTEGER | No | 1–31; card; Phase C |
| `payment_due_day` | INTEGER | No | 1–31; card; Phase C |
| `color_hex` | TEXT | No | UI |
| `icon` | TEXT | No | Optional icon key for pickers / cards |
| `sort_order` | INTEGER | No | UI ordering |
| `is_archived` | BOOLEAN | Yes | Default false (optional hide; hard delete still allowed per §9.4) |
| `created_at` | timestamptz | Yes | |
| `updated_at` | timestamptz | Yes | |

**Notes:**  
- Current balance is **computed**, not stored.  
- Delete account → delete all txs touching it (app transaction).  

**Indexes:** `(user_id)`, unique `(user_id, lower(name))`.

---

### 27.5 `master_scope_settings`

Exactly **five rows per user** (one per master type), or one row with five columns. **Preferred: one row per type** for clear conversion logic.

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK | |
| `master_type` | TEXT | Yes | `category` \| `subcategory` \| `payment_mode` \| `tag` \| `payee` |
| `scope` | TEXT | Yes | `global` \| `individual` |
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
| `account_id` | UUID | No | **NULL = Global**; set = Individual for that account |
| `is_system` | BOOLEAN | Yes | true for system **Others** (cannot edit/delete) |
| `icon` | TEXT | No | Optional icon key |
| `created_at` | timestamptz | Yes | |
| `updated_at` | timestamptz | Yes | |

**System seed:** at least two system rows if needed by kind: `Others` + `expense`, `Others` + `income` (both `is_system=true`, `account_id` null — always global).  
**No subcategories** allowed when `is_system=true`.  
**Delete user category:** reassign txs to Others of same `kind`, then delete.  

**Indexes:** `(user_id)`, `(user_id, account_id)`, unique name per scope: e.g. unique `(user_id, kind, lower(name), coalesce(account_id, zero-uuid))`.

---

### 27.7 `subcategories`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK | |
| `category_id` | UUID | FK → categories | Parent category |
| `name` | TEXT | Yes | |
| `account_id` | UUID | No | NULL = Global; set = Individual (must match scope rules) |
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
| `account_id` | UUID | No | NULL = Global; set = Individual |
| `icon` | TEXT | No | |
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
| `account_id` | UUID | No | NULL = Global; set = Individual |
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
| `account_id` | UUID | No | NULL = Global; set = Individual |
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
| `status` | TEXT | Yes | `manual` \| `recurring` (\| later `ai` \| `sms`) |
| `recurring_template_id` | UUID | No | FK templates; set when spawned from recurring |
| `created_at` | timestamptz | Yes | Used in same-day ordering |
| `updated_at` | timestamptz | Yes | |

**Check constraints (logical):**

| Type | Amounts | Accounts | Category |
|------|---------|----------|----------|
| income | only `income_amount_minor` meaningful; others 0 | `inflow_account_id` set; `outflow_account_id` null | required |
| expense | only `expense_amount_minor` meaningful | `outflow_account_id` set; `inflow_account_id` null | required |
| transfer | only `transfer_amount_minor` > 0 | both accounts set, distinct | null |

**Not stored:** running balance, money_flow generated column, cashback_amount, attachments.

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
user_profile 1──* accounts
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

| Seed | Content |
|------|---------|
| `user_profile` | Defaults: currency ₹/INR, fy_start_month=4, home_period=month, creates 0, limit from config, next_display_txn_seq=1 |
| `master_scope_settings` | 5 rows, all `global` |
| `categories` | System Others (income + expense) + starter pack (Food, Transport, Rent, Salary, … — exact list at build) |
| `payment_modes` | Starter: UPI, Card, Net banking, Cash, Wallet, … |
| `tags` / `payees` | Empty or minimal starters |
| `accounts` | None until user creates |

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
| Card statement fields | `billing_cycle_day`, `payment_due_day`, `credit_limit_minor` |
| Global/Individual | `master_scope_settings` + `account_id` null/set on masters |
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

Frozen from owner review of `prototype/ui-screens/` (HTML is **throwaway**; rebuild in Expo + NativeWind + **Manrope**).

### 28.1 Theme tokens

| Token | Value / rule |
|-------|----------------|
| Font | **Manrope** (400–800) for all UI |
| Background | Deep navy / near-black `#000814` |
| Surface / cards | Elevated navy (e.g. `#0a1f3d` / `#081b36`) |
| Primary action | Blue `#1c6cff` (CTAs, selected type) |
| Text primary | Near-white |
| Text muted / secondary | Slate-blue greys (e.g. `#7f8ba4`, `#6d82a0`) |
| Positive money | **Green** (e.g. `#3dde7a`) |
| Negative money | **Soft red/pink** (e.g. `#ff7a8a`) |
| Transfer amount | Neutral / white (not forced green/red) |
| Expense tint | Soft red wash (screens + ledger cards) |
| Income tint | Soft green wash |
| Transfer tint | Soft blue wash |
| Radius | Cards ~12–18px; pills full radius |

Do **not** implement marketing chrome (floating 3D chips, 112px heroes, dual paid fonts Jokker/Matter, light mode, Apple login).

### 28.2 Money display

- Always **2 decimals** + currency symbol (default ₹).  
- **+** amounts green; **−** amounts soft red.  
- Credit card outstanding: show number only — **never** the word “owed”.  

### 28.3 Home

- Search on Home (payee, remarks, T-id, …).  
- Period = **dropdown** (Day / Week / Month / FY Year / Custom) — not chips.  
- Account cards: current balance (colored) + period **Income / Expense / Transfer** each with **amount + txn count**.  
- Recent activity compact list optional under cards.  

### 28.4 Add / edit transaction

1. Account (with icon)  
2. Type: Income | Expense | Transfer (segmented)  
3. Amount + date (`YYYY-MMM-DD · weekday` display)  
4. Category + subcategory side by side (icons; N/A for transfer)  
5. Payment mode + payee/payer (icons; **dynamic label** §10.4a)  
6. Tags as pills  
7. Remarks large box  
8. **Link to original** (optional; before reconcile) — on the **child** form  
9. Matched to statement (reconcile)  
10. Save  

- Subtle **whole-screen background tint** follows selected type.  
- Master icon appears **once** (leading), not inside the label text.  

**Transaction detail (view):** if this row is an **original** that others point to, show **Linked transactions** section per **§10.8.1** (omit when empty). If this row has `linked_transaction_id`, show the single original with navigation.

### 28.5 Transactions list (ledger)

- Compact chrome: **search icon** + settings next to title; smaller filter chips/dropdown.  
- Target density: **≥10 cards** visible in the list viewport on a typical phone.  
- Day group headers: date + weekday.  
- Card layout:  
  - Leading icon: **subcategory icon if present, else category icon**; transfers → transfer icon.  
  - Row1: Category · Subcategory (highlight) | **T-id** top right  
  - Row2: Payment mode · Payee (**muted** color, not same as cat/sub) | Amount  
  - Row3: Notes (1 line ellipsis) | tag + running balance  
- Card background tinted by type; tags match type colors.  

### 28.6 Auth / onboarding

- Dark shell; email/password only for Online (no Apple/Google in Phase A).  
- Onboarding: Offline vs Online once.  
- Align spacing/CTA with `design-auth.md` mood, tokens from §28.1.  

### 28.7 Implementation note

Theme tokens live in one place (e.g. NativeWind theme / theme module). Screens reuse shared components: Screen, Card, Button, Field, MasterPicker, LedgerRow, AccountCard.


### Owner gate

**No application code until you reply that this PRD is approved.**

Suggested approval phrase: **“PRD approved, start coding”**  
Or list section numbers to correct (especially §27–§28).

*End of PRD v4.6*
