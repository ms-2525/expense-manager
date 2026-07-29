# 03 — Accounts end-to-end

**PRD:** A2 · §§9, 9.2a–c, 12.10, 18, 27.4, 28.0, 28.2, 28.4–28.5, 28.7 (Settings accounts), 28.12 (calc follow-up)  
**Blocked by:** 02 — Local database + money helpers (minor units)  
**Status:** implemented (awaiting phone smoke)  
**Canonical:** **PRD v4.13**

---

## Problem Statement

Users need bank, card, cash, and wallet buckets with opening balance and as-of date before any transactions make sense. Credit cards need optional limit + statement close day + **payment grace period** (not a fixed due day-of-month). Forms must match the Phase A field chrome so later screens can reuse the same patterns. Accounts are managed under **Settings → Masters**, not a bottom tab.

## Solution

Full create/edit/list for account buckets; opening balance + as-of required; credit card opening = amount currently owed (positive outstanding). Display signed amount only (no “owed” word); green/soft red; optional **emoji** icon. Current balance = opening when no transactions.

Card-only optional fields with live helpers (§9.2b): billing cycle day → **statement period** text; payment grace days → **due example** (calendar-safe). Date and amount fields honor profile **display formats** (storage remains ISO + minor units). Form layout and chrome per **§28.4–28.5**.

**As shipped (post-03 polish / 03b):** type is user-managed via **03b**; manage list lives at **Settings → Masters → Accounts**; **DateField** uses library calendar sheet.

## User Stories

1. As a user, I want to add a bank account with opening balance and date, so that my starting point is clear.
2. As a user, I want to add a credit card with outstanding amount, so that card balances follow the product sign rules.
3. As a user, I want cash and wallet accounts, so that I can track all personal buckets.
4. As a user, I want to edit account name and opening fields, so that I can fix mistakes.
5. As a user, I want balances in my currency with 2 decimals and clear colors, so that I can scan quickly.
6. As a user, I want an optional emoji icon, so that lists are easier to recognize.
7. As a card user, I want credit limit, billing cycle day, and payment grace period, so that statement helpers make sense.
8. As a card user, I want a live statement period and due-date example on the form, so that I understand the cycle without a calendar app.
9. As a user, I want date and amount fields in my preferred display formats, so that entry matches how I read money and dates.
10. As a user, I want Cancel/Save (and Delete on edit) chrome consistent with the design system, so that later forms feel the same.
11. As a user, I want to manage accounts from Settings Masters, so that the tab bar stays Home · Settings only.

## Implementation Decisions (product)

- **Library-first (§5.8 / §19.1 / §28.0):** prefer maintained packages for calendar, drag reorder (manage list), validation (Zod), date math (**date-fns** in domain only). Compare candidates and pick the best Expo/Android/theme fit — do not hand-roll calendar or drag engines.
- **DateField (§28.4):** typed entry + **library calendar sheet** — shipped pick: **`react-native-ui-datepicker`**. Toolbar: **Cancel** · title **Select date** · **Today**. **Today** jumps grid month only (does not save). **Tap a day** commits + closes (no Done). Today-cell outline; selected day solid primary. ISO storage; optional weekday in-field (` · Mon`). No separate weekday line under the field.
- Types: initially four fixed codes; **03b** replaces with user-managed `account_types` (name key + blank on delete).
- Opening: `opening_balance_minor` + `opening_as_of_date` required (date storage **ISO only**).
- Card convention §9.3: positive = outstanding owed; UI never says “owed”.
- Display: currency symbol from profile; amount grouping via `amount_display_format`; + green / − soft red.
- Optional card: `credit_limit_minor`; `billing_cycle_day` 1–31; **`payment_due_day` = grace days 1–45** (column name retained; value is **not** day-of-month).
- Live helpers (domain only — no extra DB columns): statement period from cycle day; payment due example from cycle day + grace days (`domain/dates`).
- Icon: free-text **one grapheme** emoji + clear ×; side-well chrome like date (**no** suggestion chips).
- Form sections §28: Basics → Opening / Outstanding → As-of date → Card details (optional) → Icon; no redundant “Opening” section title.
- Field chrome §28.4–28.5: `FieldLabel` with helper in brackets; side-well Date/Icon (**3px primary accent on well RIGHT**); footer **Cancel** yellow (`warning`) · **Delete** red (`danger`, edit only + confirm) · **Save** green (`success`); equal-width pills; transparent footer.
- **Navigation:** manage list = **Settings → Masters → Accounts** (`/settings/accounts`). Tab bar **Home · Settings** only — never an Accounts tab (§12.10 / §28.2).
- Display prefs: **read** from profile for form/list; **Settings to change prefs** is ticket **08** (defaults from seed are enough here).
- Nuclear cloud/local wipe polish → ticket **13**. Account delete on edit (two warnings + cascade) may land here or complete in **13** — product rules §9.4.
- **Save honesty:** success only after SQLite write OK; visible error on failure.
- UI calls storage + domain; no inline balance invention beyond opening when zero txs.
- **Amount calculator (§9.2c / §28.6):** shared `AmountField` will open a calc screen (not system keyboard). **Primary ship in ticket 05** so one component covers account opening/outstanding/credit limit **and** transaction amount. Until then, temporary decimal-pad entry is acceptable for 03 demos.

## Testing Decisions (product)

- Store/retrieve opening as minor units; card outstanding convention; grace days range 1–45.
- Pure tests: statement period text; grace due example across month lengths.
- Phone: create bank and card; helpers update when cycle/grace change; reopen persistence; DateField day-tap + Today jump.

## What to build (demoable)

User can manage accounts under Settings Masters, see current balances from opening (no txs yet), enter card statement fields with live helpers, and use shared form chrome (library DateField + button variants).

## Acceptance criteria

- [x] CRUD for account buckets (list + form)
- [x] Opening balance + as-of date required (ISO storage)
- [x] Card: positive number = outstanding owed (§9.3); no “owed” label
- [x] Display: currency + amount format prefs; + green / − soft red
- [x] Current balance = opening when no transactions
- [x] Optional emoji icon on account
- [x] Optional card fields: credit limit, billing cycle day, **payment grace period** (stored in `payment_due_day` as days 1–45)
- [x] Live helpers: statement period + payment due example when inputs valid
- [x] Form chrome per §28.4–28.5 (labels, side-wells, Cancel yellow / Save green / Delete red on edit)
- [x] **DateField** library calendar UX per §28.4 (Select date · Today jump · day-tap commit)
- [x] Manage list under **Settings → Masters → Accounts** (not a bottom tab)
- [x] Domain seams: `domain/money`, `domain/dates`; storage accounts/profile
- [x] Save success only after SQLite confirms write
- [ ] **Follow-up (with 05):** amount fields use calculator entry (§9.2c) — green tick / red cross; + − × ÷; signed results

## Out of Scope

Transactions, transfers, period stats on home, **Settings UI to edit display prefs** (08), Online cloud writes (11), charts / statement visualization Phase C. **Amount calculator UX** owned by shared component work in **05**.  
**User-managed account types + SelectField + list order** → ticket **03b** (PRD §9.1 / §12.9 / §12.10).

## Further Notes

Account delete cascade rules are product-complete in §9.4; full nuclear polish / Settings danger-zone tiles in **13** if not complete here.

---

# Agent implementation guide (architecture — read first)

This ticket owns **real product data for accounts** and the **shared form field chrome** later tickets should reuse. Follow these rules so the codebase stays maintainable (PRD §6.3, deep modules, clean code). Canonical product rules still live in `PRD/PRD.md` **v4.13**.

## Baseline already in the repo (tickets 01–02 + shell polish)

| Area | Location | Notes |
|------|----------|--------|
| App shell, mode onboarding, theme tokens | `app/`, `ui/theme/tokens.ts` | Dark theme; floating tab bar Home·Settings |
| Mode persist + DB bootstrap | `storage/mode/`, `storage/local/` | `initializeLocalDatabase(mode)` seeds profile |
| Money minor units + amount format | `domain/money` | **Only** place for display ↔ paise conversion |
| Dates ISO + statement/grace | `domain/dates` | Statement period + payment grace pure helpers (**date-fns**) |
| Schema §27 | `storage/local/` | `accounts` + profile display prefs — do not reinvent columns |
| UI primitives | `ui/components/` | Prefer StyleSheet + tokens (NativeWind is partial; Expo Go reliability first) |

**Do not** re-scaffold Expo or re-create the schema from scratch.

## Hard seams (where code must live)

| Seam | Responsibility for this ticket | Must **not** do |
|------|--------------------------------|-----------------|
| `domain/money` | Convert form amounts ↔ `*_minor`; format display with prefs | Touch SQLite; know account types |
| `domain/dates` | ISO ↔ display format; statement period; payment grace due examples | Store locale strings in DB |
| `storage/local` (accounts) | Insert/update/list/get accounts for `user_id`; map rows | Compute display colors; own form state |
| `storage/mode` / profile | Provide `userId` + currency + display prefs from `user_profile` | Account CRUD |
| `ui/*` | List + form screens; validation messages; colors from tokens | Invent balance math; write SQL; convert floats ad hoc |

### Deep modules (preferred shape)

- **Deep storage module:** small interface, e.g.  
  `listAccounts(userId)`, `getAccount(id)`, `createAccount(input)`, `updateAccount(id, input)`  
  Callers should not see raw SQL or column packing.
- **Deep money / dates:** keep using pure helpers; **never** reimplement in screens.
- **Balance for this ticket only:** current balance = `opening_balance_minor` when no transactions.  
  Do **not** invent a full running-balance engine yet (ticket 05).

### Suggested modules (illustrative)

```
storage/local/accounts.ts
domain/money/*          # amount format + minor units
domain/dates/*          # ISO, statement period, payment grace
ui/components/AccountCard.tsx
ui/components/AccountForm.tsx
ui/components/FieldLabel.tsx | TextField | AmountField | DateField | Button
app/settings/accounts.tsx   # manage list (Masters)
app/accounts/new.tsx | [id]/edit.tsx
```

## Clean / maintainable code (mandatory)

1. **Libraries first (§5.8 / §19.1)** — Zod for form/input validation; `date-fns` for domain date math; **library calendar** for DateField (not a custom month grid); drag list via a reorder library if manage list reorders. When several packages fit, pick the best Expo/Android/theme match.
2. **KISS / YAGNI** — No cloud adapter, no sync queue, no multi-currency.
3. **UI ≠ domain ≠ storage** — Screens call modules; no minor-unit math in JSX.
4. **One file, one job** — Extract AccountForm and field components; avoid 500+ line screens.
5. **Save honesty** — Success UI only after SQLite write succeeds.
6. **Fail fast** — Validate at submit; grace days 1–45; cycle day 1–31.
7. **Types** — Account type + input types; amounts always integer minor units in storage.
8. **No silent catch** — Don’t swallow DB errors.
9. **Style** — StyleSheet + `ui/theme/tokens`; money colors from tokens; button fill on **inner pill View** (Android-safe borders).
10. **Icons** — Account: emoji; vector icons for chrome (calendar). Avoid fragile SVG stacks unless proven on Expo Go.

## Data / identity rules

- Scope all account rows by **`user_id`** from seeded `user_profile`.
- After seed, **profile** is source of truth for currency and display formats.
- IDs: UUID text via existing `newId()`.
- Timestamps: ISO UTC strings (`created_at` / `updated_at`).
- Dates on accounts: **YYYY-MM-DD** only in DB.

## Testing (highest value seams)

1. Form display string → minor units → display (amount format).
2. Create account → list contains same opening minor units.
3. Card opening stored as positive outstanding.
4. Grace days stored 1–45; non-card card fields null.
5. Statement period + grace due example pure tests (month-end cases).
6. Update name / opening → re-read matches.
7. Current balance when no txs = opening.

Phone + Expo Go smoke: create bank + card; DateField; helpers; kill/reopen; edit; colors; manage via Settings.

## Explicit anti-patterns for this ticket

- Treating `payment_due_day` as day-of-month  
- Floating-point ledger storage  
- Balance calculated ad hoc in list rows  
- Direct SQL inside screen components  
- Supabase / TanStack Query for accounts (ticket 11)  
- Full home period stats (ticket 08)  
- Transaction-aware balance (ticket 05)  
- Silent `catch {}` on save  
- Hand-rolled calendar month grid when a library fits  
- Accounts as a bottom tab  

## Done when

Acceptance criteria above are met, tests at seams are green, phone smoke works, and form chrome is reusable for later tickets.

**Handoff phrase for new chat:**  
“Implement ticket 03 per `.scratch/phase-a/issues/03-accounts-end-to-end.md` including the Agent implementation guide; PRD v4.13 wins on product rules.”
