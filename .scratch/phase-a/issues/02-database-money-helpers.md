# 02 — Local database + money helpers (minor units)

**PRD:** A1 · §§6.2–6.3, 9.2–9.3, 27 (full schema)

## Problem Statement

Later features need a structured place for money data and safe amount math. Floating-point money and ad-hoc tables cause silent corruption.

## Solution

Create all Phase A tables in SQLite per **§27**, with integer **minor units** (paise) helpers and domain seams so UI never owns ledger math. Seed profile defaults, global master scopes, and system Others categories.

## User Stories

1. As a developer, I want the full Phase A schema on device, so that every later ticket uses the same columns.
2. As a user of Offline mode (later), I want money stored precisely, so that balances stay trustworthy.
3. As a developer, I want convert helpers (display ↔ minor units), so that forms and Excel share one rule.
4. As a system, I want seed Others + default profile fields, so that first real use is not empty of critical system rows.
5. As a future Online user, I want the same logical schema as cloud, so that ticket 11 can mirror without redesign.

## Implementation Decisions

- **§27** is canonical: all 12 tables, column types, enums, indexes as specified.
- Money: **INTEGER minor units only** for ledger amounts; never IEEE float as storage type.
- Running balance: **not stored** as source of truth; computed by `domain/money` later.
- Seed: `user_profile` defaults (₹, INR, fy_start_month=4, home period month, freemium counters, next_display_txn_seq=1); `master_scope_settings` all **global**; system **Others** income + expense (`is_system`).
- Mode from ticket **01** must land in `user_profile.data_mode` if not already.
- Module seams: `domain/money`, `storage/local`; no Supabase writes required yet (mirror DDL can be prepared as SQL/docs for **11**).
- Soft delete: not used Phase A.

## Testing Decisions

- Test **external behavior** of helpers: e.g. 10.50 → 1050 → "10.50"; signed negative expense; reject float path for storage.
- Schema create: all tables exist with expected columns (migration smoke).
- Highest seam: `domain/money` pure functions.

## What to build (demoable)

Schema exists; money helpers tested green; seeds applied; clear module boundaries.

**Blocked by:** 01 — App shell + Offline/Online first choice + dark theme

**Status:** implemented (awaiting phone smoke)

## Acceptance criteria

- [x] All Phase A tables from **§27** created in SQLite (ready for data), including icon columns where specified
- [x] Money helpers: display decimals ↔ minor units; no float ledger math
- [x] Seed: user_profile defaults, five master scopes = global, system Others (income + expense)
- [x] `data_mode` consistent with onboarding choice
- [x] Automated tests for conversion + schema create
- [x] Domain/storage seams started per §6.3 (money ≠ UI)

## Out of Scope

CRUD UIs, Supabase live project wiring (ticket 11), Excel, freemium enforcement UI.

## Further Notes

Cloud Postgres types differ slightly (uuid/timestamptz) but **column names stay identical** (§27.17).
