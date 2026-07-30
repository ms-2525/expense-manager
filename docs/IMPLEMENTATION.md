# Expense Manager — As-Built Implementation Inventory

**Purpose:** Describe what the app **actually does today** — screens, controls, options, edge cases, and gaps.  
**Not this file:** Product intent and future rules live in `PRD/PRD.md`. When they disagree, **code wins for “what ships now”**; **PRD wins for “what we still need to build.”**

| Meta | Value |
|------|--------|
| **Document type** | Implementation inventory (as-built) |
| **App name (UI)** | `Expense Manager` (`ui/branding.ts` → `APP_NAME`) |
| **Stack** | Expo (RN) · TypeScript · Expo Router · NativeWind · expo-sqlite · Manrope |
| **Data path today** | **Offline SQLite only** (Online mode is selectable but not cloud-wired) |
| **Last inventory** | 2026-07-30 (codebase scan) |
| **Related** | Requirements: `PRD/PRD.md` · UI rules: §28 · Working UI notes: `prototype/ui-screens/UI_DECISIONS.md` |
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
| App shell, dark theme, Manrope | **Shipped** | Tokens in `ui/theme/tokens.ts` |
| Offline / Online **choice** | **Partial** | Onboarding saves mode; Online has no Supabase auth/sync yet |
| Accounts CRUD + opening + as-of | **Shipped** | Delete = two-step WarningDialog |
| Account types CRUD + card flag | **Shipped** | System types cannot delete |
| List order A→Z / Z→A / drag | **Shipped** | Accounts, types, all master lists |
| Display date / amount formats | **Shipped** | Settings detail screens; auto-save on tap |
| Settings IA (groups → tiles) | **Shipped** | Data / Display / Masters / Coming soon |
| Masters: categories + subs | **Shipped** | Global only; Others protected |
| Masters: modes / tags / payees | **Shipped** | Global only; empty tags/payees until user adds |
| Starter seeds | **Shipped** | Categories + payment modes + system Others/types |
| Home overview + account cards | **Partial** | Balances = opening only (no txs); period UI local; stats zeros |
| Amount calculator screen | **Not built** | Inline `AmountField` keyboard only |
| Transactions / transfers / ledger | **Not built** | |
| Recurring | **Not built** | |
| Excel import/export | **Not built** | |
| Master Global/Individual scope | **Not built** | Schema has `master_scope_settings`; UI always Global |
| Online auth + sync | **Not built** | Mode flag only |
| Freemium / PIN / FY edit | **Not built** | Coming soon tiles |
| Search | **Stub** | Alert on Home search icon |

---

## 2. Navigation map

```
/  (index)
├── mode == null  → /onboarding
└── mode set      → /(tabs)

/(tabs)
├── index          Home (Overview)
├── settings       Settings root
└── accounts       (hidden) → redirect /settings/accounts

/accounts
├── new            New account
└── [id]/edit      Edit account

/settings/*
├── date-format
├── amount-format
├── accounts
├── account-types
├── categories
├── subcategories?categoryId=
├── payment-modes
├── tags
└── payees
```

**Tab bar (visible):** Home · Settings only.  
**Future tab (not coded):** CC Tracker.  
**Deep link legacy:** Tab `accounts` redirects to Settings → Accounts.

---

## 3. Shared chrome (every surface)

### 3.1 App chrome

| Element | Implementation |
|---------|----------------|
| Font | Manrope 400–800 |
| Canvas | `#000814` |
| Header on tabs | `AppHeader`: eyebrow `APP_NAME` + screen title |
| Stack screens | Native stack header; title = screen name; back |
| Bottom tabs | Floating pill `FloatingTabBar`; scroll content pads above pills |
| Extra bottom pad | ~10px above gesture pill (root layout) |

### 3.2 Buttons (`Button`)

| Variant | Meaning | Visual |
|---------|---------|--------|
| `primary` | Main CTA | Solid blue + white label |
| `success` | Save / confirm | Soft green well + green label |
| `warning` | Cancel / dismiss | Soft amber well + amber label |
| `danger` | Delete | Soft rose well + rose label |
| `secondary` / `ghost` | Lower emphasis | Outline / transparent |

Height locked to **52** (`BUTTON_HEIGHT`).

### 3.3 WarningDialog

One dialog system for both confirms and notices (same card chrome / tone bar):

| Mode | Use | Actions |
|------|-----|---------|
| **confirm** (default) | Quantified deletes (account, type, category, mode, tag, payee, subcategory) | Cancel + Confirm |
| **notice** | Validation / save failures (“Name required”, “already exists”, “Opening balance is required”) | Single OK |

Hook: `useNoticeDialog` — `showNotice` / `showError` + ready-to-render `noticeDialog`. Prefer this over system `Alert.alert` for in-app chrome.

### 3.4 Manage-list pattern (shared)

Used by: Accounts (settings), Account types, Categories, Subcategories, Payment modes, Tags, Payees.

| Control | Behavior |
|---------|----------|
| **Sort: A→Z** | One-shot rewrite of `sort_order` (case-insensitive name asc) |
| **Sort: Z→A** | Same, reverse |
| **+ Add** | Opens create modal / navigates to new form |
| **Drag ☰** | `react-native-sortables`; on drop → UPDATE dense `sort_order` only |
| **Tap row body** | Edit (modal or stack form) |
| **›** | Visual “open” affordance (with drag handle top-right) |

Shared pieces: `ManageListToolbar`, `ManageSortableList` (masters), sortables on accounts/types.

### 3.5 Master editor modal

`MasterEditorModal`: name field + optional extra children + footer Cancel · Delete (optional) · Save.

### 3.6 Form fields (shared)

| Component | Behavior |
|-----------|----------|
| `TextField` | Dark inset, label + optional helper |
| `AmountField` | Currency prefix; live grouping; max 2 decimals (or integer mode); **no calculator screen** |
| `DateField` | Type date in display format **or** open calendar sheet; storage always ISO; optional weekday in display |
| `SelectField` | Bottom sheet single-select; optional **None**; search when many; badges (e.g. CC ✓) |
| `Toggle` | Animated on/off (soft blue track when on) |

### 3.7 DateField calendar sheet (detail)

| Action | Result |
|--------|--------|
| Cancel | Close; field unchanged |
| Today | Jump grid to current month only (does **not** commit) |
| Tap a day | Commit ISO to field + close |
| Type + blur/parse | Validates against profile date format |

Library: `react-native-ui-datepicker`.

---

## 4. Screen inventory

### 4.1 Boot / Index — `/`

| Case | Behavior |
|------|----------|
| Loading mode | Spinner |
| No mode chosen | Redirect → `/onboarding` |
| Mode set | Redirect → `/(tabs)` |

---

### 4.2 Onboarding — `/onboarding`

**When shown:** First launch only (`data_mode` null in AsyncStorage key `em:data_mode`).  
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
| Save failure | System `Alert` with error |

#### Edge cases

- Invalid stored mode value is cleared → treated as not onboarded.
- Save verifies write (read-back) or throws.

---

### 4.3 Home (Overview) — `/(tabs)/index`

**Header:** Overview + search icon.

#### Search icon

| Case | Behavior |
|------|----------|
| Tap | `Alert`: search arrives with transactions (stub) |

#### Period control

Local React state only (**not** saved to `user_profile.home_period_*` yet).

| Option key | Label in sheet | Display chip example |
|------------|----------------|----------------------|
| `day` | Today | `Today · {day mon year}` |
| `week` | This week | `This week · Mon start` |
| `month` | This month (default) | `This month · {Mon YYYY}` |
| `year` | Financial year | `FY {start}–{yy}` (April FY display only) |
| Custom | Custom range… | Alert: coming with period stats (**not selectable as real range**) |

Period does **not** change account balances or stats today (stats are placeholders).

#### Summary widgets (only if ≥1 account)

Horizontal pages, **2 widgets per page**, swipe + dots.

| Widget | Amount | Hint |
|--------|--------|------|
| Liquid | Sum of balances where account is **not** credit-card type | Bank · cash · wallet |
| Cards | Sum of balances where type is credit-card | Credit outstanding |
| All accounts | Liquid + cards | Liquid + cards |
| Period income | **Always 0** | Stats soon |

Balance source: `currentBalanceMinor(opening, 0)` — **opening only** until transactions exist.

Money color: green if >0, soft red if <0, neutral if 0.

#### Accounts section

| Case | Behavior |
|------|----------|
| No accounts | `EmptyState` → **Add account** → `/accounts/new` |
| Has accounts | List of `AccountCard` (variant `home`) in `accounts.sort_order` |
| Tap card | → `/accounts/{id}/edit` |

Card shows: type, name, emoji icon (or type default), balance, last txn date (or none), period I/E/T cells currently **zero** until txs.

#### Load errors

Message + **Try again**.

---

### 4.4 Settings root — `/(tabs)/settings`

Groups with Copilot accents (blue / orange / green / pink).

#### Group: Data (blue)

| Tile | Value | Navigable? | Detail |
|------|-------|------------|--------|
| Storage mode | Offline / Online | **No** | Explains mode; Online says cloud later |
| Currency | `₹ · INR` | **No** | Default Phase A; not editable |

#### Group: Display (orange)

| Tile | Value | Navigable? |
|------|-------|------------|
| Date format | e.g. `DD-MM-YYYY` + sample | → `/settings/date-format` |
| Amount format | Indian / Western / No decimals title | → `/settings/amount-format` |

#### Group: Masters (green)

| Tile | Summary | Route |
|------|---------|-------|
| Accounts | `N account(s)` | `/settings/accounts` |
| Account types | `N type(s)` | `/settings/account-types` |
| Categories | `N categor(y/ies)` | `/settings/categories` |
| Payment modes | `N mode(s)` | `/settings/payment-modes` |
| Tags | `N tag(s)` | `/settings/tags` |
| Payees | `N payee(s)` | `/settings/payees` |

#### Group: Coming soon (pink, muted, not tappable)

| Tile | Shown value |
|------|-------------|
| Financial year | Apr start |
| App PIN | Off |

---

### 4.5 Date format — `/settings/date-format`

**Options (single select, auto-save on tap):**

| Value | Sample (for 2026-01-05) |
|-------|-------------------------|
| `DD-MM-YYYY` | 05-01-2026 |
| `DD-MMM-YYYY` | 05-Jan-2026 |
| `YYYY-MM-DD` | 2026-01-05 |
| `MM-DD-YYYY` | 01-05-2026 |

**Default:** `DD-MM-YYYY`.  
**Storage:** profile only; **never** rewrites ledger ISO dates.  
**Failure:** reverts selection + error text.

---

### 4.6 Amount format — `/settings/amount-format`

| Value | Title in UI | Sample |
|-------|-------------|--------|
| `indian` | Indian (lakhs) | 12,34,567.89 |
| `western` | USA / International | 1,234,567.89 |
| `integer` | No decimals | 12,34,568 (grouping still indian-style sample in labels) |

**Default:** `indian`.  
**Effect:** AmountField keyboard, MoneyText, account forms, Home.  
**Storage:** still integer **paise** minor units.

---

### 4.7 Settings → Accounts — `/settings/accounts`

Manage list (flat, global order = Home order).

| Action | Behavior |
|--------|----------|
| A→Z / Z→A | Sort by account **name** |
| Drag | Persist `accounts.sort_order` |
| + | → `/accounts/new` |
| Empty | EmptyState → Add account |
| Tap row | → `/accounts/{id}/edit` |

**Row content:** Type (uppercase) · Name · Start date + Opening · Last txn / Current balance.  
Current balance = opening (no txs).  
Emoji: account icon or type default via `EmojiIcon`.

---

### 4.8 New account — `/accounts/new`

Stack title: **New account**.  
Form: `AccountForm` (see §5). Footer: Cancel · Save (no Delete).

| Case | Behavior |
|------|----------|
| Save OK | Create in SQLite; navigate back |
| Validation fail | Inline error (Zod / domain messages) |
| Duplicate name | Error (unique per user, case-insensitive) |
| Cancel | Back without save |

Default type: first type in list order (usually Bank after seed).

---

### 4.9 Edit account — `/accounts/{id}/edit`

Stack title: **Edit account**.  
Footer: Cancel · **Delete** · Save.

#### Delete (PRD §9.4 two warnings)

| Step | Dialog |
|------|--------|
| 1 `impact` | Account name, total transactions to delete, transfers count, non-transfer count; urge Excel backup (Excel not built yet — copy still shown) |
| 2 `final` | Final confirm destructive |
| Confirm final | `deleteAccount` cascade; back on success |

Impact uses `getAccountDeleteImpact` (txn + transfer counts). With no transactions yet, counts are 0.

#### Other cases

| Case | Behavior |
|------|----------|
| Account missing | Load error message |
| Save OK | Update; back |

---

### 4.10 Account types — `/settings/account-types`

| Action | Behavior |
|--------|----------|
| List | System + custom; meta System/Custom · Card |
| A→Z / Z→A | By type **name** |
| Drag | Persist order (optimistic + background write chain) |
| + | Create modal |
| Tap | Edit modal |

#### Create / edit modal fields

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

### 4.11 Categories — `/settings/categories`

#### Kind filter chips

| Filter | Effect |
|--------|--------|
| All | All kinds (default) |
| Expense | Expense only |
| Income | Income only |

A→Z / drag / create respect current filter for list + sort scope.

#### Row

Name · kind chip · system badge if Others · subcategory count · open subcategories affordance.

#### Create / edit (`MasterEditorModal`)

| Field | Rules |
|-------|--------|
| Name | Required; unique per kind (global) |
| Kind | SelectField Expense / Income (create defaults from filter) |
| Icon | Free text **icon key** (Ionicons-style name string), optional |

#### System Others

| Action | Allowed? |
|--------|----------|
| Reorder | Yes |
| Edit | No — Alert explaining catch-all |
| Delete | No |
| Add subcategories | No (blocked on sub screen too) |

Two system rows: **Others** expense + **Others** income.

#### Delete user category

WarningDialog shows:

- Category name, kind  
- Transactions → reassigned to Others (count or None)  
- Subcategories count → deleted with category  

#### Navigate to subs

Opens `/settings/subcategories?categoryId={id}`.

---

### 4.12 Subcategories — `/settings/subcategories?categoryId=`

| Case | Behavior |
|------|----------|
| Missing `categoryId` | Error: open from a category |
| Parent not found | Error |
| Parent is system Others | Error: cannot have subcategories |
| Normal parent | Title `{Name} · Subs`; full manage list |

CRUD: name only. Delete → nulls `transactions.subcategory_id` when txs exist (count shown).  
Order is **within parent only**.

---

### 4.13 Payment modes — `/settings/payment-modes`

Same manage pattern as tags/payees.

| Field | Rules |
|-------|--------|
| Name | Required; unique (global) |
| Icon | Optional icon key |

**Delete:** WarningDialog with txn count → clears `payment_mode_id` on those txs (when txs exist).

#### Seeded modes

UPI · Card · Net banking · Cash · Wallet (with icon keys).

---

### 4.14 Tags — `/settings/tags`

| Field | Rules |
|-------|--------|
| Name | Required; unique global |

**Delete:** clears `transaction_tags` links (count shown).  
**Seed:** empty list (user creates).

---

### 4.15 Payees — `/settings/payees`

Same as tags (name only).  
**Delete:** clears `payee_id` on txs.  
**Seed:** empty.

---

### 4.16 Hidden / utility routes

| Route | Behavior |
|-------|----------|
| `/(tabs)/accounts` | Redirect → `/settings/accounts` |
| `+not-found` | Expo not-found screen |

---

## 5. Account form field matrix (`AccountForm`)

Used by New + Edit account.

| Field | Always? | Options / input | Notes |
|-------|---------|-----------------|-------|
| **Name** | Yes | Free text | Required on save |
| **Type** | Yes | SelectField of account types in `sort_order` + **None** | CC badge if type is card-kind |
| **Opening balance** / **Outstanding amount** | Yes | AmountField | Label switches when type is card-kind |
| **As-of date** | Yes | DateField | Defaults to **today** on new |
| **Credit limit** | Card only | AmountField optional | Cleared if type not card |
| **Billing cycle day** | Card only | 1–31 number | Live helper: statement period text |
| **Payment grace period** | Card only | 1–45 days after statement | Live helper: example due date |
| **Icon** | Yes | One emoji grapheme | Red × clears; type-default used on lists when empty |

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

## 6. Domain & storage behaviors (non-UI)

### 6.1 Modules (seams)

| Module | Owns | Does not own |
|--------|------|--------------|
| `domain/money` | Minor units, display formats, current balance helper | SQLite, screens |
| `domain/dates` | ISO parse/format, statement period, payment grace | UI chrome |
| `domain/listOrder` | Dense order assign, A→Z order lists | SQL |
| `domain/masters` | Others guards, subcategory match | Cascades |
| `storage/local` | SQLite CRUD, seeds, reorder SQL, Zod at write | Business inventing in screens |
| `storage/mode` | AsyncStorage mode + React context | Ledger data |

### 6.2 Money storage

- Always **integer minor units** (paise).  
- UI converts at boundary.  
- Never IEEE float as authority.

### 6.3 Schema version

`SCHEMA_VERSION = 5` in `storage/local/schema.ts`:

| v | Content |
|---|---------|
| 3+ | Date/amount display on profile |
| 4+ | account_types; free-text accounts.type |
| 5+ | sort_order on master tables |

Tables exist for transactions/recurring but **no product UI** yet.

### 6.4 Seeds (first run / ensure)

| Entity | Seeded |
|--------|--------|
| Account types | Bank, Cash, Wallet, Credit card (system) |
| Categories | Others×2 (system) + Food (+ Groceries, Dining out), Transport, Rent, Shopping, Bills, Health, Entertainment, Salary, Freelance, Interest |
| Payment modes | UPI, Card, Net banking, Cash, Wallet |
| Tags / payees | Empty |
| Accounts | Empty |
| Master scope settings | 5 × global (in seed plan) |

`ensureStarterMasters` is **idempotent**: only inserts starters if user list empty (does not re-add after user deletes all).

### 6.5 Data mode persistence quirk

Mode is still in **AsyncStorage** (`em:data_mode`) for gatekeeping onboarding.  
Profile row also has `data_mode` in SQLite after DB init — product path is Offline SQLite CRUD regardless of Online selection until ticket 11.

---

## 7. Screen × option quick reference

### Settings tiles summary

| Group | Tile | Options available in UI |
|-------|------|-------------------------|
| Data | Storage mode | Offline \| Online (read-only display) |
| Data | Currency | ₹ · INR only |
| Display | Date format | 4 formats (§4.5) |
| Display | Amount format | 3 formats (§4.6) |
| Masters | 6 lists | Full CRUD + order (see §4.7–4.15) |
| Soon | FY / PIN | Display only |

### Home period options

Today · This week · This month · Financial year · Custom (stub alert)

### Account type card flag

On / Off per type → drives account form card fields + Home liquid vs cards split.

### Category kind

Expense · Income (filter + create)

---

## 8. Explicitly not implemented (user-visible)

Do not document these as working:

1. Transactions create/edit/list/detail  
2. Transfers  
3. Running balance after txs  
4. Period income/expense/transfer stats  
5. Home search  
6. Custom period range  
7. Amount calculator modal  
8. Excel template / import / export  
9. Recurring templates / catch-up  
10. Auth (email/password), logout, forgot password  
11. Online write-through sync / offline view-only banner  
12. Master Global ↔ Individual switches  
13. Freemium create limits / paywall  
14. App PIN  
15. Editable currency / FY start  
16. Multi-device session  
17. Web UI  

Schema columns may already exist for some of the above (prepared for later tickets).

---

## 9. Implementation tickets map (rough)

| Ticket | As-built |
|--------|----------|
| 01 Shell + mode + theme | Done |
| 02 Schema + money helpers | Done |
| 03 / 03b Accounts + types + Settings IA | Done |
| 04 Masters Global + Others | **Done** (manage UI + storage + seeds) |
| 05 Transactions | Not started |
| 06 Individual scope | Not started |
| 07 Refund link / reconcile | Not started |
| 08 Home period stats (full) | Partial (period UI only) |
| 09 Excel | Not started |
| 10 Recurring | Not started |
| 11 Online auth/sync | Not started |
| 12 Freemium | Not started |
| 13 Deletes polish / PIN | Partial (account delete shipped) |

---

## 10. How maintainers should update this file

**Mandatory** per **`PRD/PRD.md` §0.1** — same body of work as the code change.

When you ship a screen or change behavior:

1. Update the **Status matrix** (§1).  
2. Update that **screen section** (options tables + edge cases).  
3. Update **§8 Not implemented** if something moved from stub → shipped.  
4. Bump **Last inventory** date at top.  
5. Do **not** rewrite PRD for as-built notes — PRD stays requirements.  
6. Do **not** create a second as-built file.

**Done definition:** code + (tests if required) + this file current.  
**Suggested commit note:** “Updated IMPLEMENTATION.md for [screen/area].”

---

## 11. File index (code)

| Concern | Path |
|---------|------|
| Routes | `app/**` |
| UI components | `ui/components/**` |
| Tokens | `ui/theme/tokens.ts` |
| Domain | `domain/{money,dates,listOrder,masters}` |
| SQLite | `storage/local/**` |
| Mode | `storage/mode/**` |
| Requirements | `PRD/PRD.md` |
| UI design rules | `PRD/PRD.md` §28 |

---

*End of as-built inventory. Requirements remain in `PRD/PRD.md`.*
