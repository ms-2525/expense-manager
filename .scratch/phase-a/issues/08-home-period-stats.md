# 08 — Home period + real stats · Transactions tab · currency / FY · search entry

**PRD:** A7 · §§9.2a, 11, 12.10, 28.2–28.3, 28.13 · profile period + currency/FY  
**Blocked by:** 05 — Transactions + balances + transfers · 05b — ledger row chrome (for Transactions list)  
**Status:** implemented  
**Canonical:** **PRD v4.17** + owner lock from chat (2026-08-01)  
**Sibling (search UX):** **[08a — Transaction search + filters](08a-transaction-search-filter.md)** · prototype `prototype/link-transaction/`  
**Quality bar:** Always apply **`/clean-maintainable-code`** (library-first, KISS/YAGNI, UI thin, domain owns rules, no god files).

**As-built baseline (do not re-ship):** Settings hub groups+tiles; date & time format screen; amount format screen; Home account cards with current balances; period dropdown shell (local state only, stats still zeros); Home search = stub Alert; tab bar **Home · Settings** only.

---

## Problem Statement

Home shows accounts and a period control, but period income/expense/transfer stats are still empty, the period cannot be stepped day-by-day (or week/month/FY), and there is no “all time” view. Users cannot browse a single recent list of transactions across all accounts without opening each account ledger. Currency and financial-year start are still stubs on Settings, even though date/amount display formats already work. Search is a dead-end Alert instead of the shared full-screen search + filter experience already specified.

## Solution

Ship a useful Home + global Transactions surface:

1. **Home period control** = mode **dropdown** plus **`<` · label · `>`** steppers that move the active window for every dated mode. Label shows the concrete window (e.g. day: `< 01 August 2026 >`). Modes include day, week (Mon start), month, **Current financial year**, custom (≤360 days), and **All time** (no date filter). Remember the user’s last mode (and window) on profile. Drive **real** per-account I/E/T amounts + counts from transactions.

2. **Bottom tab bar** becomes **Home · Transactions · Settings**. **Transactions** is a global recent list (all accounts), ledger-style rows (Option E look), not a second Home.

3. **Settings leftovers only:** editable **currency** and **financial year start month**. Do **not** rebuild Settings hub, date format, or amount format (already shipped).

4. **Search entry** on Home (and Transactions where a search affordance exists) opens the shared experience defined in **08a** — do not invent a second search design.

5. **Structure:** Home is modular (data hook, period control, summary widgets, account list). Period math and stats aggregation live in domain (date-fns). Screens stay thin.

---

## User Stories

1. As a user on Home, I want each account card to show its **current** balance, so that I know where I stand now (not period-end).
2. As a user, I want each card to show **income, expense, and transfer** amounts and transaction counts for the **selected period**, so that I understand activity in that window.
3. As a user, I want balance and money colours consistent with the rest of the app (**+ green / − soft red**), so that cards match ledgers and forms.
4. As a user, I do not want “owed” wording on cards, so that credit-card language stays product-consistent.
5. As a user, I want a **period mode dropdown** (not a chip row), so that the Home header stays compact.
6. As a user, I want period modes: **Day**, **Week**, **Month**, **Current financial year**, **Custom range**, and **All time**, so that I can pick the window shape I need.
7. As a user, I want the year mode labelled **“Current financial year”** (not a vague “Financial year” alone), so that it is clear the window follows my FY setting for the active year.
8. As a user on **Day**, I want the centre label to show the **current calendar day by default** (e.g. `01 August 2026` in my display style), so that Home is useful immediately.
9. As a user on any **dated** mode, I want **`<` and `>`** buttons at the ends of the period control, so that I can step one unit backward or forward without reopening the dropdown.
10. As a user on Day, I want `<` / `>` to move one day at a time, so that I can review daily activity.
11. As a user on Week, I want `<` / `>` to move one Monday-start week at a time, so that weekly windows stay consistent.
12. As a user on Month, I want `<` / `>` to move one calendar month at a time, so that monthly stats are easy to scan.
13. As a user on Current financial year, I want `<` / `>` to move one FY window at a time using my **FY start month**, so that years match how I bookkeep.
14. As a user on Custom range, I want to pick start and end dates (span **≤ 360 days**), and I want `<` / `>` to **shift that whole range** by its length, so that custom windows can also step without redrawing from scratch.
15. As a user on **All time**, I want **no date filter** on stats, so that cards reflect full history activity; steppers are **hidden or disabled** because there is no window to move.
16. As a user, I want the centre period label to update when I step or change mode, so that I always know which window stats use.
17. As a user, I want my last period **mode** and **window** remembered after leaving the app, so that I do not re-pick every launch.
18. As a user on first launch (no remembered period), I want the default to be **current month**, so that Home is immediately useful.
19. As a user, I want week windows to start on **Monday**, so that weeks match common business habit.
20. As a user, I want Current financial year windows to use **FY start month** from settings (default April), so that “this year” matches my books.
21. As a user, I want a bottom tab **Transactions** between **Home** and **Settings**, so that I can open a global list without hunting accounts.
22. As a user on the Transactions tab, I want a **recent transactions list across all accounts**, so that I can scan latest activity in one place.
23. As a user on that list, I want rows that feel like the **account ledger (Option E)**, so that scanning is familiar.
24. As a user on a global row, I want to see **which account** the transaction belongs to (or clear transfer context), so that multi-account rows are not ambiguous.
25. As a user, I want tapping a global row to open the transaction (detail/edit as the app already does from ledgers), so that review leads to action.
26. As a user on Home, I want a **search** control that opens the **shared full-screen search + filter** experience, so that I am not stuck on a stub Alert.
27. As a user using search, I want behaviour exactly as **08a** (notes + T-id in the search box; filter sheet for type, dates, accounts, category, subcategory, payee, mode, amount), so that Home and refund-link search stay one product.
28. As a user on the Transactions tab, I want the same search entry pattern when a search control is present, so that finding a txn is consistent.
29. As a user, I want to edit **currency symbol** in Settings, so that money labels match how I talk about money.
30. As a user, I want to edit **financial year start month** in Settings, so that Current financial year and period math follow my FY.
31. As a user, I want currency and FY edits to change **display and period math only**, never rewrite stored ISO dates or minor units.
32. As a user, I do **not** want this ticket to rebuild **date display** or **amount display** settings, because those already work.
33. As a user, I do **not** want this ticket to rebuild the whole Settings hub, because groups + tiles + masters already work.
34. As a developer, I want period range resolution (mode + anchor + FY start → inclusive start/end or “unbounded”) in **domain** with **date-fns**, so that UI does not own calendar math.
35. As a developer, I want per-account period I/E/T aggregation at a **domain or storage seam** with a clear pure contract, so that stats are unit-testable without rendering Home.
36. As a developer, I want Home to stay modular (data load, period control, widgets, account list), so that the screen does not become a god file again.
37. As a developer, I want the Transactions tab to reuse ledger row presentation helpers rather than a third row design, so that lists stay DRY.
38. As a developer, I want search to **host** 08a rather than fork matchers, so that Home and link-picker never drift.
39. As a free/offline user, I want period stats and the global list to work on local SQLite immediately, so that I do not need the cloud.
40. As a user, I want English dark UI consistent with the existing shell, so that new chrome does not feel foreign.

---

## Implementation Decisions

### Product locks (from owner chat — override older ticket text)

- **Tab bar allowlist:** **Home · Transactions · Settings** (replaces “Home · Settings only” for this slice; future **CC Tracker** remains later).
- **Transactions tab:** global **recent** list across **all accounts** (not per-account ledger; not a duplicate Home).
- **Period UI:** dropdown selects **mode**; control shows **`<` · active window label · `>`** for every mode that has a bounded window.
- **FY option label:** **“Current financial year”**.
- **All time:** no date filter on stats; no meaningful step (hide/disable `<>`).
- **Search:** **08a** is canonical; Home (and Transactions search affordance) only **enter** that flow. Prototype: `prototype/link-transaction/`.
- **Settings in this ticket:** **currency** + **FY start month** only.
- **Already done — out of build scope:** Settings hub shell; date & time format detail; amount format detail; master tiles; master scope.

### Period model

- Modes: `day` | `week` | `month` | `year` (UI: Current financial year) | `custom` | `all_time`.
- Week: Monday start.
- Year: FY window from profile `fy_start_month` (default 4).
- Custom: inclusive start/end ISO; max span **360** days; invalid longer ranges rejected with clear user feedback.
- All time: stats query has **no** start/end bound.
- Default first launch: **month** = current calendar month.
- Day default window: **today** when mode is day.
- Stepping:
  - day → ±1 day  
  - week → ±1 week  
  - month → ±1 calendar month  
  - year → ±1 FY window  
  - custom → shift range by its length (same span, new start/end)  
  - all_time → no step  
- Remember on `user_profile`: mode + enough state to restore the window (existing `home_period_type` / custom start-end; extend with an anchor date if needed for day/week/month/year step restore). Prefer smallest schema change that restores mode + window after relaunch.
- Centre label uses profile **date display format** (already shipped) for concrete dates; month/week/FY labels stay human-readable English consistent with shell.

### Stats and balances

- Card **balance** = **current** balance (existing running-balance path), never period-end.
- Period I/E/T amounts + counts: sum/filter transactions that **touch** that account in the resolved window (same product meaning as §11.1–11.2). Transfers counted per account rules already used elsewhere — do not invent a second transfer attribution story.
- No denormalized stats tables required for Phase A.
- Summary widgets (if present) use the same period resolution as cards.

### Transactions tab

- New tab route + tab bar item **between** Home and Settings.
- List: recent transactions **across all accounts**, reverse-chronological (same ordering instincts as ledger Recent).
- Row chrome: reuse **Option E / transaction ledger row** presentation (type rail, signed amount, account/context, notes, pills as appropriate). Add **account identity** on the row because the list is global.
- Pagination / “Load more” if needed for performance — same pragmatism as account Recent.
- Tap → existing transaction detail/edit route.
- Optional header **+** add transaction if it fits existing patterns without bloating the tab; not a substitute for Home.

### Search entry

- Home header search opens **08a** full-screen search (account filter **on** for global context).
- Transactions tab search (if shown) uses the same host with account filter on.
- Refund-link field continues to adopt the same screen under 08a (not a separate popup design).
- This ticket’s acceptance for search is **wiring + host config**, not re-specifying filter chips (those live in 08a).

### Settings leftovers

- **Currency** tile: editable symbol (and display of current value on root tile summary). Applied app-wide for money labels.
- **Financial year** tile: editable start month; moves out of muted “Coming soon”; drives Current financial year + period math.
- Changing either must **not** rewrite transaction/account stored values.
- Date format / amount format: **consume only**; no new screens, no acceptance criteria for re-implementing them.

### Architecture & clean code

- **Library-first:** period math via **date-fns** inside domain dates; no Day.js parallel; no hand-rolled civil calendars.
- **Seams (prefer existing, deepen if needed):**
  1. **`domain/dates` period resolution** — pure: `(mode, anchor/custom bounds, fyStartMonth, today) → { startIso, endIso } | unbounded`. Step pure: `(mode, window, direction) → next window`.
  2. **Period stats aggregation** — pure or storage-facing function: given transactions (or account-scoped rows) + window + account id → `{ income, expense, transfer }` amounts + counts. Highest seam that stays testable without React.
  3. **Home data hook** — loads accounts, balances, stats for current window, profile prefs; screen is layout + wiring only.
  4. **Period control component** — dropdown + steppers + label; no SQL.
  5. **Global recent list** — storage list/query + thin tab screen; row presentation reused from ledger helpers.
  6. **Search host** — navigation into 08a shared screen with host config (account filter visible, etc.).
- Do **not** invent a generic filter framework beyond 08a.
- Do **not** grow Home into one mega-file; keep data / period control / widgets / account list separable.
- Prefer reuse of existing formatters (`domain/money`, `domain/dates`) and ledger row helpers.
- Update **`docs/IMPLEMENTATION.md`** when this ships (PRD §0.1): tab bar, period control, stats, Transactions tab, currency/FY editable, search entry.

### What not to rebuild

- Settings groups/tiles shell, masters, scope, date-format screen, amount-format screen.
- Per-account ledger Option E (already shipped) — reuse, don’t fork.
- Transaction form / refund link storage rules.

---

## Testing Decisions

- **Good tests** assert **external behaviour** of pure period resolution, stepping, custom max-360, all-time unbounded, and stats aggregation (given fixed clocks and fixed txn fixtures). Do **not** test StyleSheet, animation, or React tree structure.
- **Period domain:** day/week/month/FY ranges; Mon-start week; FY across year boundary; custom span validation; step forward/back for each mode; all_time has no bounds; label inputs stable for a fixed “today”.
- **Stats:** per-account I/E/T amounts and counts only include rows in window; all_time includes all; empty window → zeros; transfers attributed consistently with product rules under test fixtures.
- **Profile remember:** saving mode + window and reloading restores the same effective range (storage or profile tests).
- **Prior art:** `domain/dates/__tests__/homePeriod.test.ts`, money running-balance tests, ledger/transaction storage tests, 08a match-brain tests when search is wired.
- **Manual / phone:** step day label like `01 August 2026`; switch to All time and confirm stats change; open Transactions tab multi-account rows; currency/FY edit reflects on Home; search opens 08a flow not Alert.

---

## What to build (demoable)

1. Home with **real** period I/E/T stats, **dropdown + `<>` steppers**, modes including **Current financial year** and **All time**, period memory.  
2. Tab bar **Home · Transactions · Settings** with a **global recent transactions** list.  
3. Settings: **currency** + **FY start** editable.  
4. Home (and Transactions) **search entry** into **08a**.  
5. Modular Home + domain period/stats seams; `docs/IMPLEMENTATION.md` updated.

---

## Acceptance criteria

- [ ] Period modes: day, week (Mon start), month, **Current financial year**, custom ≤360 days, **All time**
- [ ] Control is **dropdown for mode** + **`<` · window label · `>`** for dated modes
- [ ] Day default label is **today**; steppers move the window for day/week/month/FY/custom as specified
- [ ] All time applies **no** date filter; steppers hidden or disabled
- [ ] Last period mode + window remembered; first launch default = **current month**
- [ ] Per-account **I/E/T amounts + counts** for the selected window (not placeholder zeros)
- [ ] Account cards show **current** balance; money colours consistent; **no “owed”**
- [ ] Tab bar: **Home · Transactions · Settings**
- [ ] Transactions tab: **global recent** list, ledger-style rows, account context visible, tap opens transaction
- [ ] Home search opens **08a** shared search + filter (not stub Alert)
- [ ] Currency symbol editable in Settings and applied to money labels
- [ ] FY start month editable in Settings and applied to Current financial year / period math
- [ ] Date display + amount display settings **unchanged** (already shipped — no regression / no rebuild)
- [ ] Period math via domain + **date-fns**; stats aggregation testable without UI
- [ ] Home is not one god file (separable hook / period control / widgets / list)
- [ ] `docs/IMPLEMENTATION.md` updated for shipped behaviour
- [ ] `npm test` and typecheck pass for new domain/storage coverage

---

## Out of Scope

- Rebuilding **date display** or **amount display** settings screens (already shipped).
- Rebuilding Settings hub, masters CRUD, master scope, account types (already shipped).
- Full search/filter chip behaviour redesign (owned by **08a** — this ticket only hosts it).
- Charts, net-worth formula, budgets (later phases).
- Online-only banners / sync (11).
- PIN / danger zone (13).
- Changing per-account ledger Option E semantics (reuse only).
- Excel import/export (09), recurring (10), freemium (12).
- Copying prototype HTML into the app.
- Inventing a second calendar stack or a second global filter framework.

---

## Further Notes

- Older ticket text claimed this issue “owns” the full Settings hub and date/amount format screens — **superseded**: those landed earlier; residual Settings work here is **currency + FY only**.
- PRD tab bar historically said Home · Settings only; **owner lock for this ticket** adds **Transactions** between them. Update PRD/as-built when shipping.
- Schema already has `home_period_type` / custom start-end / `fy_start_month` / currency fields — extend only if step-restore needs an explicit anchor.
- Excel backup reminder can wait for 09/13.
- Keep product rules in PRD as authority for I/E/T definitions if anything conflicts; this ticket is the implementation slice for the owner-locked UX above.
- Quality: **`/clean-maintainable-code`** on every change in this ticket.
