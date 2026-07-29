# 08 — Home period + stats + search + currency/FY settings

**PRD:** A7 · §§11, 17–18, 28.3; settings currency/FY from `user_profile`

## Problem Statement

Users need a home dashboard: current balances, period income/expense/transfer stats, search, and basic settings for currency symbol and financial year start.

## Solution

Home per §11 + §28.3: account cards with current balances and period I/E/T amounts + counts; period **dropdown** (day/week/month/FY year/custom ≤360 days); remember period; search. Settings fields: currency symbol, FY start month (default April).

## User Stories

1. As a user, I want to see all accounts with current balances on Home, so that I know where I stand now.
2. As a user, I want period stats per account (income/expense/transfer + counts), so that I understand activity in a range.
3. As a user, I want a period dropdown (not chips), so that UI stays compact.
4. As a user, I want week starting Monday and year following FY start, so that periods match my habits.
5. As a user, I want custom range max 360 days, so that huge ranges do not break the app.
6. As a user, I want last period choice remembered, so that I do not re-pick every time.
7. As a user, I want first launch to default to current month, so that Home is useful immediately.
8. As a user, I want search on Home, so that I can find payees/remarks/T-ids quickly.
9. As a user, I want no “owed” wording on cards, so that card balances stay consistent with product language.
10. As a user, I want to set currency symbol and FY start month, so that display and year period match my preference.

## Implementation Decisions

- Period options and rules §11.3; store last choice on `user_profile`.
- Card stats §11.1–11.2; balances **current**, not period-end.
- Colors §28; no owed label.
- Search §11.4 — filters recent / navigates to ledger results as implemented.
- Settings: `currency_symbol`, `fy_start_month` (default 4).
- Optional recent list if capacity allows.
- Stats from domain queries over transactions; no denormalized stats tables required.

## Testing Decisions

- Period filters; custom max 360; per-account I/E/T amounts and counts.
- Prefer pure period math tests with fixed clocks where needed (date-fns only).

## What to build (demoable)

Home dashboard + period memory + search + currency/FY settings.

**Blocked by:** 05 — Transactions + running balances + transfers

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Period options: day, week (Mon start), month, year (FY from settings), custom ≤360 days
- [ ] Control is a **dropdown**
- [ ] Remember last period; first launch = current month
- [ ] Per-account I/E/T amounts + txn counts for selected period
- [ ] Account cards show **current** balance; + green / − soft red; no “owed”
- [ ] Home search present
- [ ] Settings: currency symbol + FY start month editable and applied
- [ ] English UI consistency with shell theme

## Out of Scope

Charts (Phase C), net-worth formula, budgets, Online-only banners (11).

## Further Notes

Excel backup reminder can be a light Settings/Home note here or in 09/13.
