# 02 — Local database + money helpers (minor units)

**PRD:** A1 · §§6.2–6.3, 9.2–9.3, 9.2a–b, 27 (full schema)  
**Blocked by:** 01 — App shell + Offline/Online first choice + dark theme  
**Status:** implemented (awaiting phone smoke)  
**Canonical:** **PRD v4.13**

## Problem Statement

Later features need a structured place for money data and safe amount math. Floating-point money and ad-hoc tables cause silent corruption. Profile must carry display preferences without rewriting ledger storage.

## Solution

Create Phase A tables in SQLite per **§27**, with integer **minor units** (paise) helpers and domain seams so UI never owns ledger math. Seed profile defaults (including **date/amount display formats**), global master scopes, and system Others categories. Card column `payment_due_day` means **grace days** (1–45), not day-of-month.

### Schema evolution (post-v4.7 product locks)

PRD now lists **13 tables** (includes **`account_types`**). At ship time this ticket created the **baseline ledger schema** (profile, device_session, accounts, masters, txs, recurring, …). Later product locks require migrations owned by later tickets — do **not** treat “ticket 02 done” as “zero remaining §27 work”:

| Delta | Owner ticket | Notes |
|-------|--------------|--------|
| Table **`account_types`** + `accounts.type` free-text/null | **03b** | Option C; replace fixed enum |
| **`sort_order`** on categories, subcategories, payment_modes, tags, payees | **04** | §12.9 list order |
| **`sort_order`** on account_types | **03b** | §12.9 |
| `accounts.sort_order` | Partial in baseline; manage UI in **03b**/polish | §12.9 |

## User Stories

1. As a developer, I want the Phase A schema on device, so that every later ticket uses the same columns.
2. As a user of Offline mode (later), I want money stored precisely, so that balances stay trustworthy.
3. As a developer, I want convert helpers (display ↔ minor units), so that forms and Excel share one rule.
4. As a system, I want seed Others + default profile fields (currency, FY, display prefs, freemium counters), so that first real use is not empty of critical system rows.
5. As a future Online user, I want the same logical schema as cloud, so that ticket 11 can mirror without redesign.
6. As a developer, I want account `icon` and card statement columns defined correctly, so that accounts E2E does not invent schema.

## Implementation Decisions

- **§27** is canonical for column names; full inventory is **13 tables** after 03b lands `account_types`.
- **Library-first (§5.8 / §19.1):** expo-sqlite for persistence; money math stays pure domain (or a decimal-safe helper) — never invent a second storage stack or float ledger path.
- Money: **INTEGER minor units only** for ledger amounts; never IEEE float as storage type.
- Running balance: **not stored** as source of truth; computed by `domain/money` later.
- Profile seed includes: ₹ / INR, `fy_start_month=4`, home period month, freemium counters, `next_display_txn_seq=1`, **`date_display_format` default `DD-MM-YYYY`**, **`amount_display_format` default `indian`**.
- Display prefs are **UI only** — changing them never rewrites stored dates or minor units (§9.2a). Settings edit UX is **08** under clean Settings IA (§12.10).
- Accounts: `billing_cycle_day` 1–31 (statement close); **`payment_due_day` = payment grace period days after close (1–45)**; `icon` optional **emoji** text; non-card types null card-only columns.
- Seed: `master_scope_settings` all **global**; system **Others** income + expense (`is_system`); subcategories are **category-specific** (`category_id` required when that table is used — §12.7).
- Mode from ticket **01** must land in `user_profile.data_mode` if not already.
- Module seams: `domain/money` (later: calculator eval in **05**), start of `domain/dates` (ISO conventions), `storage/local`; no Supabase writes required yet.
- Soft delete: not used Phase A.

## Testing Decisions

- Test **external behavior** of helpers: e.g. 10.50 → 1050 → "10.50"; signed negative expense; reject float path for storage.
- Schema create: baseline tables exist with expected columns (including profile display prefs and account card/grace columns).
- Highest seam: `domain/money` pure functions.

## What to build (demoable)

Schema exists; money helpers tested green; seeds applied (incl. display prefs); clear module boundaries; card grace semantics documented in schema.

## Acceptance criteria

- [x] Phase A baseline tables from **§27** created in SQLite (ready for data), including icon / display-pref columns where specified
- [x] Money helpers: display decimals ↔ minor units; no float ledger math
- [x] Seed: user_profile defaults including `date_display_format` + `amount_display_format`, five master scopes = global, system Others (income + expense)
- [x] `data_mode` consistent with onboarding choice
- [x] Schema encodes card `payment_due_day` as grace days (1–45), not day-of-month
- [x] Automated tests for conversion + schema create
- [x] Domain/storage seams started per §6.3 (money ≠ UI)
- [ ] **Follow-up (03b):** `account_types` table per §27.3b
- [ ] **Follow-up (04):** `sort_order` on master tables per §12.9

## Out of Scope

CRUD UIs, statement-period live helpers (ticket **03**), Settings UI to change display prefs (ticket **08**), Supabase live project wiring (ticket **11**), Excel, freemium enforcement UI, amount calculator UI (**05**).

## Further Notes

Cloud Postgres types differ slightly (uuid/timestamptz) but **column names stay identical** (§27.17). Ticket **11** must mirror **full** §27 including `account_types` + all `sort_order` columns after 03b/04. Canonical: **PRD v4.13**.
