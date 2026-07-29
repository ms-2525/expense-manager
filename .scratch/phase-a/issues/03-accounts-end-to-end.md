# 03 — Accounts end-to-end

**PRD:** A2 · §§9, 18, 27.4, 28 (display colors)  
**Blocked by:** 02 — Local database + money helpers (minor units)  
**Status:** ready-for-agent  

---

## Problem Statement

Users need bank, card, cash, and wallet buckets with opening balance and as-of date before any transactions make sense.

## Solution

Full create/edit/list for four account types; opening balance + as-of required; credit card opening = amount currently owed (positive outstanding). Display signed amount only (no “owed” word); green/soft red; optional icon. Current balance = opening when no transactions.

## User Stories

1. As a user, I want to add a bank account with opening balance and date, so that my starting point is clear.
2. As a user, I want to add a credit card with outstanding amount, so that card balances follow the product sign rules.
3. As a user, I want cash and wallet accounts, so that I can track all personal buckets.
4. As a user, I want to edit account name and opening fields, so that I can fix mistakes.
5. As a user, I want balances in ₹ with 2 decimals and clear colors, so that I can scan quickly.
6. As a user, I want an optional account icon, so that lists are easier to recognize.
7. As a future Phase C user, I want credit limit / billing / due day stored, so that statement viz can use them later.

## Implementation Decisions (product)

- Types: `bank` | `credit_card` | `cash` | `wallet` only.
- Opening: `opening_balance_minor` + `opening_as_of_date` required.
- Card convention §9.3: positive = outstanding owed.
- Display: currency symbol from profile (default ₹); 2 decimals; + green / − soft red; **no “owed” label**.
- Optional: `credit_limit_minor`, `billing_cycle_day`, `payment_due_day`, `icon`, color.
- Nuclear account delete with two warnings → ticket **13** (may offer simple delete later or defer entirely).
- **Save honesty:** success only after SQLite write OK; visible error on failure.
- UI calls storage + domain; no inline balance invention beyond opening when zero txs.

## Testing Decisions (product)

- Store/retrieve opening as minor units; card outstanding convention.
- Phone: create bank and card; verify display and reopen persistence.

## What to build (demoable)

User can manage accounts and see current balances from opening (no txs yet).

## Acceptance criteria

- [ ] CRUD for four account types (list + form)
- [ ] Opening balance + as-of date required
- [ ] Card: positive number = outstanding owed (§9.3)
- [ ] Display: currency symbol + 2 decimals; + green / − soft red; no “owed” label
- [ ] Current balance = opening when no transactions
- [ ] Optional icon on account
- [ ] Optional card fields (limit, billing/due day) storable for Phase C
- [ ] Save success only after SQLite confirms write

## Out of Scope

Transactions, transfers, period stats on home, nuclear multi-warning delete polish (13), Online cloud writes (11).

## Further Notes

Account delete cascade rules are product-complete in §9.4; implement fully in **13** if not done here.

---

# Agent implementation guide (architecture — read first)

This ticket starts **real product data**. Follow these rules so the codebase stays maintainable (PRD §6.3, deep modules, clean code). Canonical product rules still live in `PRD/PRD.md`.

## Baseline already in the repo (tickets 01–02 + shell polish)

| Area | Location | Notes |
|------|----------|--------|
| App shell, mode onboarding, theme tokens | `app/`, `ui/theme/tokens.ts` | Dark theme; floating tab bar |
| Mode persist + DB bootstrap | `storage/mode/`, `storage/local/` | `initializeLocalDatabase(mode)` seeds profile |
| Money minor units | `domain/money` | **Only** place for display ↔ paise conversion |
| Schema §27 | `storage/local/schema.ts` | `accounts` table already exists — do not reinvent columns |
| UI primitives | `ui/components/` (`Screen`, `Button`, `FloatingTabBar`) | Prefer StyleSheet + tokens (NativeWind is partial; Expo Go reliability first) |

**Do not** re-scaffold Expo or re-create the schema from scratch.

## Hard seams (where code must live)

| Seam | Responsibility for this ticket | Must **not** do |
|------|--------------------------------|-----------------|
| `domain/money` | Convert form amounts ↔ `*_minor`; format display with 2 decimals | Touch SQLite; know account types |
| `storage/local` (accounts) | Insert/update/list/get accounts for `user_id`; map rows | Compute display colors; own form state |
| `storage/mode` / profile | Provide `userId` + currency symbol from `user_profile` | Account CRUD |
| `ui/*` | List + form screens; validation messages; colors from tokens | Invent balance math; write SQL; convert floats ad hoc |

### Deep modules (preferred shape)

- **Deep storage module:** small interface, e.g.  
  `listAccounts(userId)`, `getAccount(id)`, `createAccount(input)`, `updateAccount(id, input)`  
  Callers should not see raw SQL or column packing.
- **Deep money (already):** keep using `displayToMinor` / `minorToDisplay` / `assertIntegerMinor`.  
  Deletion test: if UI duplicated conversion, bugs would scatter — **never** reimplement in screens.
- **Balance for this ticket only:** current balance = `opening_balance_minor` when no transactions.  
  Do **not** invent a full running-balance engine yet (ticket 05). A tiny pure helper is OK, e.g.  
  `currentBalanceMinor(account, transactionsCountOrEmpty)` returning opening if empty — still no float.

### Suggested new files (illustrative — names may vary)

```
storage/local/accounts.ts          # CRUD at storage seam
domain/money/formatDisplay.ts      # optional: symbol + color helper if pure
ui/components/AccountCard.tsx      # presentational
app/(tabs)/accounts.tsx            # or list under Home — keep navigation simple
app/accounts/new.tsx               # form routes as needed
app/accounts/[id]/edit.tsx
domain/ or storage/ __tests__/     # tests at seams, not snapshot of every pixel
```

Add a tab or entry point only if needed for demo; Home can link “Accounts” if you want fewer tabs. Prefer **one clear list path** over multiple entry points.

## Clean / maintainable code (mandatory)

1. **Libraries first** — Zod for form/input validation (PRD stack); `date-fns` only if date parsing needs it; no hand-rolled validators for money strings beyond `domain/money`.
2. **KISS / YAGNI** — No generic Repository base class, no cloud adapter, no sync queue, no multi-currency. Offline SQLite only.
3. **UI ≠ domain ≠ storage** — Screens call modules; no `opening_balance_minor` math in JSX.
4. **One file, one job** — Avoid 500+ line form screens; extract field helpers / account form component.
5. **Save honesty** — Success UI only after SQLite write succeeds; on failure: user-visible error, stay on form.
6. **Fail fast** — Validate at submit; reject invalid minor conversion with clear message.
7. **Types** — Account type union + input types shared by storage and UI; amounts in storage always `number` integer minor units.
8. **No silent catch** — Don’t swallow DB errors.
9. **Style** — Prefer **StyleSheet + `ui/theme/tokens`** for layout/colors (shell already does this). Keep Manrope via tokens. Money colors: `colors.moneyPositive` / `colors.moneyNegative`.
10. **Icons** — Prefer `@expo/vector-icons` (Expo Go safe). Avoid adding `react-native-svg` / lucide unless resolution is proven (past Metro `./fabric` failure).

## Data / identity rules

- Scope all account rows by **`user_id`** from the seeded `user_profile` (available via `useDataMode().userId` after bootstrap).
- After seed, **`user_profile` is the source of truth** for currency symbol/code; don’t hardcode `₹` in storage (default only if profile missing).
- Mode flag still also lives in AsyncStorage from ticket 01; do **not** build Offline→online migration here.
- IDs: UUID text via existing `storage/local/ids` (`newId()`).
- Timestamps: ISO UTC strings (`created_at` / `updated_at`).

## Testing (highest value seams)

Automated (prefer Jest pure + storage with care):

1. Form display string → minor units → display (reuse money tests; add account input validation if pure).
2. Create account → list contains it with same opening minor units.
3. Card opening stored as positive outstanding (no sign flip in storage).
4. Update name / opening → re-read matches.
5. Current balance helper when no txs = opening.

Phone + Expo Go smoke:

1. Create bank + card + cash/wallet.  
2. Kill app → reopen → list persists.  
3. Edit opening → display updates; colors for + / −.  
4. Failed write path if easy to trigger (optional).

**Do not** prioritize pixel snapshots of the form.

## Explicit anti-patterns for this ticket

- Floating-point ledger storage or `parseFloat` as source of truth  
- Balance calculated in the list row with ad-hoc arithmetic copies  
- Direct `db.runAsync` inside screen components  
- Supabase / TanStack Query for accounts (ticket 11)  
- Full home period stats (ticket 08)  
- Transaction-aware balance (ticket 05)  
- Over-abstracted “AccountServiceFactory”  
- Silent `catch {}` on save  

## Done when

Acceptance criteria above are met, tests at seams are green, phone smoke works, and new code sits on the seams listed here without growing god files.

**Handoff phrase for new chat:**  
“Implement ticket 03 per `.scratch/phase-a/issues/03-accounts-end-to-end.md` including the Agent implementation guide; PRD wins on product rules.”
