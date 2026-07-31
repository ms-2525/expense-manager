# 08 — Home period + stats + search + currency/FY + display format settings

**PRD:** A7 · §§9.2a, 11, 12.10, 17–18, 28.3, **28.13**; settings from `user_profile`  
**Blocked by:** 05 — Transactions + running balances + transfers  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.13**  
**Note:** This ticket establishes the **Settings hub shell** other tickets attach tiles to (04 Masters, 03b Account types, 06 Scope, 13 PIN/danger). If 04/03b ship first, they must still use drill-in tiles — then 08 consolidates root groups.  
**Clean-code (from audit — do in this ticket, not a separate prefactor):** split Home into data hook vs period control vs summary widgets vs account list (today’s Home screen is a god file). Persist period + real stats into that structure; do not grow one mega-screen.

## Problem Statement

Users need a home dashboard: current balances, period income/expense/transfer stats, search, and settings for currency, financial year, and **how dates and amounts look** (without rewriting stored ledger data). Settings must stay **clean** — not a long page of every option expanded.

## Solution

Home per §11 + §28.3: account cards with current balances and period I/E/T amounts + counts; period **dropdown** (day/week/month/FY year/custom ≤360 days); remember period; search.

**Settings IA (§12.10 / §28.13) — this ticket owns the root shell for profile prefs:**

- Root Settings = **groups + tiles** only (title + current value summary + chevron).  
- **Do not** show full date-format or amount-format radio lists on the root (replace current temporary expanded UI).  
- Tap tile → **detail screen** where the user picks the option.

Editable fields on `user_profile` (each behind its own tile or a small Display group of tiles):

- Currency symbol  
- FY start month (default April)  
- **`date_display_format`** (e.g. `DD-MM-YYYY`, `DD-MMM-YYYY`, `YYYY-MM-DD`, `MM-DD-YYYY`)  
- **`amount_display_format`** (`indian` | `western` | `integer`)  

Changing display prefs updates **labels and inputs only** — never rewrites ISO dates or minor units (§9.2a). Home money/date surfaces honor the same prefs.

Leave room / group placeholders for Masters, Account types, Security, Danger zone tiles added by **04 / 03b / 06 / 13** — same hub pattern.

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
11. As a user, I want to choose date and amount display formats, so that the whole app matches how I read money and dates.
12. As a user, I want Settings to show clean groups and tiles, so that I only see full options after I open a setting.

## Implementation Decisions

- **Library-first (§5.8 / §19.1):** period math via **`date-fns`** inside domain (no Day.js parallel, no hand-rolled civil calendars). Prefer existing list/search components; do not invent a second Home design system.
- Period options and rules §11.3; store last choice on `user_profile`.
- Card stats §11.1–11.2; balances **current**, not period-end.
- Colors §28; no owed label. Tab bar remains **Home · Settings** only (§28.2).
- Search §11.4 — filters recent / navigates to ledger results as implemented.
- Settings values: `currency_symbol`, `fy_start_month` (default 4), **`date_display_format`**, **`amount_display_format`**.
- **Settings UX:** §12.10 / §28.7 — groups → tiles → drill-in. Root shows summary (e.g. Date format → `DD-MM-YYYY`); detail screen holds radios/examples and save. Consolidates tiles already added by **03/03b/04**.
- Prefs already seeded in ticket **02** and consumed by **03/05**; this ticket makes them **user-editable** under the clean IA.
- Changing prefs must **not** migrate or rewrite transaction/account stored values.
- Optional recent list if capacity allows.
- Stats from domain queries over transactions; no denormalized stats tables required.
- Prefer existing domain formatters (`domain/money`, `domain/dates`) — no parallel format logic in Home screens.
- Stack routes preferred for detail screens (e.g. `app/settings/date-format.tsx`) so Masters tiles from **04** can join the same hub.

## Testing Decisions

- Period filters; custom max 360; per-account I/E/T amounts and counts.
- Display pref change: same underlying minor/ISO values, different formatted strings.
- Prefer pure period math tests with fixed clocks where needed (date-fns only).

## What to build (demoable)

Home dashboard + period memory + search + **clean Settings hub** (groups/tiles) with drill-in currency/FY/date/amount format screens.

## Acceptance criteria

- [ ] Period options: day, week (Mon start), month, year (FY from settings), custom ≤360 days
- [ ] Control is a **dropdown**
- [ ] Remember last period; first launch = current month
- [ ] Per-account I/E/T amounts + txn counts for selected period
- [ ] Account cards show **current** balance; + green / − soft red; no “owed”
- [ ] Home search present
- [ ] Settings **root** uses groups + tiles with summary values — **no** expanded format option lists on root (§12.10 / §28.13)
- [ ] Currency symbol + FY start month editable **inside** their tiles and applied
- [ ] `date_display_format` + `amount_display_format` editable **on detail screens**; applied app-wide without rewriting storage
- [ ] English UI consistency with shell theme
- [ ] Period math via domain + **date-fns** (library-first; no parallel calendar stack)
- [ ] Home is not one god file: data load, period control, summary widgets, and account list are separable modules/hooks

## Out of Scope

Charts (Phase C), net-worth formula, budgets, Online-only banners (11), changing account card grace-period semantics.  
Master CRUD tiles (04), account types tile (03b), scope tile (06), PIN/delete tiles (13) — same IA when those tickets land (Accounts/Account types may already exist).

## Further Notes

Excel backup reminder can be a light Settings/Home note here or in 09/13. Canonical: **PRD v4.13**.
