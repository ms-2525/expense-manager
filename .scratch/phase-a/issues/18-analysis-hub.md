# Analysis hub (tab + reports)

**Date:** 2026-08-02  
**Status:** ready-for-agent  
**Phase:** C (Analysis) — pull-forward of reporting hub; not CC statement viz / budgets  
**Prototype:** `prototype/analysis/` (throwaway HTML; layout reference only)  
**PRD glossary:** Transaction, Account, Category, Subcategory, Others, Transfer, Tag, Payee/payer, Payment mode, FY (`fy_start_month`)

---

## Problem Statement

Users can log income, expense, and transfer transactions with categories, subcategories, accounts, tags, payees, and payment modes, but the app has no dedicated place to **reflect** on that history. Home shows period totals per account; it does not answer “where did money go by category over the last months?”, “how does this week compare to last?”, or “what did this one account spend on?”. Users want a reporting hub that visualizes data they already have—without new data entry.

## Solution

Add an **Analysis** tab (between Transactions and Settings) that is a **read-only visualization** of existing transactions. Landing is an Overview with income / expense / transfer summary cards, ranked insights, all accounts, and a gallery of focused reports. The hero report is a **category × subcategory × period matrix** (last 4 periods, newest → oldest) with Expense | Income toggle and roomy tap targets. Global chrome controls period grain (day / week / month / quarter / year), account filter, and list filters. Drill opens a transaction sheet (popup), not a dead end. Transfers never mix into income/expense totals; at **All accounts**, transfer volume shows as zero (portfolio cancel-out); for a **single account**, transfer volume and counts are real.

## User Stories

1. As a user, I want an Analysis tab in the bottom navigator, so that I can open reports without digging through Settings.
2. As a user, I want Analysis to use only transactions I already recorded, so that I do not enter data twice.
3. As a user, I want Overview to show Income, Expense, and Transfer cards for the newest period in the window, so that I see the three money flows at a glance.
4. As a user, I want each of those cards to show amount and transaction count in brackets, so that I know volume as well as money.
5. As a user, I want Transfer to show ₹0 (and count 0) when All accounts is selected, so that portfolio-level double-counting of internal moves does not confuse me.
6. As a user, I want Transfer to show real volume and count when one account is selected, so that I can see money moved in/out of that account.
7. As a user, I want Net (Income − Expense) with transfers excluded, so that cash-flow health is honest.
8. As a user, I want to choose period grain Day, Week, Month, Quarter, or Year, so that I can change the resolution of the last-4 window.
9. As a user, I want exactly the last four periods for the selected grain, newest → oldest, so that comparisons stay consistent and scannable.
10. As a user, I want Week columns to show the calendar date range (from day–to day), so that I know what “this week” means.
11. As a user, I want Quarter columns to show which months they cover, so that FY quarters are readable.
12. As a user, I want Year and Quarter boundaries to follow Settings `fy_start_month`, so that Analysis matches how I already define years on Home.
13. As a user, I want an account filter (All accounts or one account), so that I can scope the whole Analysis shell.
14. As a user, I want type filter chips I+E / Income / Expense / Transfer on Overview, so that ranked lists below match what I care about.
15. As a user, I want that type filter to appear once (not duplicated on Trends), so that chrome stays clear.
16. As a user, I want Top 5 expense or income categories for the newest period, so that I see where money concentrated.
17. As a user, I want Top 5 biggest category changes versus the prior period, so that I spot what shifted.
18. As a user, I want a list of **all** accounts (not only top 5), each with income, expense, transfer amounts and counts for the newest period, so that nothing is hidden.
19. As a user, I want tapping an account card to open the category matrix scoped to that account only, so that I can drill without changing the global filter first.
20. As a user, I want a Reports gallery from Overview, so that I can open focused analyses.
21. As a user, I want a Categories report with a cat × subcat × period matrix, so that I can compare category spend across periods.
22. As a user, I want Expense | Income toggle on the Categories matrix, so that I can switch flow without leaving the report.
23. As a user, I want categories expandable to subcategories, collapsed by default, so that the matrix stays scannable.
24. As a user, I want matrix cells large enough to tap without hitting the wrong cell, so that drill-down is reliable on a phone.
25. As a user, I want empty matrix cells shown as a muted dash, so that zeros do not dominate the grid.
26. As a user, I want a row total across the four visible periods, so that I see category weight in the window.
27. As a user, I want categories sorted by newest-period amount descending, so that the biggest current items appear first.
28. As a user, I want tapping a matrix cell to open a popup sheet of matching transactions, so that I can verify numbers without losing my place.
29. As a user, I want tapping a transaction in that sheet to open transaction detail, so that I can edit or inspect fully.
30. As a user, I want a Trends report that always charts Income, Expense, and Transfer across the four periods, so that I see all three series together.
31. As a user, I want Trends to respect All-accounts transfer = 0, so that behavior matches Overview cards.
32. As a user, I want an Accounts report listing all accounts with the same tap-to-category behavior, so that I can start from accounts intentionally.
33. As a user, I want a Tags report over the window, so that I can see tagged spend/income patterns.
34. As a user, I want a Payees report, so that I can see who I paid or received from most.
35. As a user, I want a Payment modes report, so that I can see UPI vs card vs cash patterns.
36. As a user, I want a Top spends report of the largest transactions in the newest period (by absolute expense amount), so that I can review big hits (same idea as Home’s top spend notion).
37. As a user, I want a Cash-flow calendar that is always a monthly grid (independent of Day/Week/Quarter grain), so that I can browse calendar months.
38. As a user, I want each calendar day to show expense, income, and transfer amounts when present, so that the day is concrete—not a heatmap blob.
39. As a user, I want to step the calendar month forward and back, so that I can change months without leaving the report.
40. As a user, I want tapping a calendar day to open matching transactions in a popup, so that I can drill from the calendar.
41. As a user, I want a Transfers report isolated from income/expense, so that internal moves have their own place.
42. As a user, I want Compare periods where I pick two periods from the current last-4 window, so that comparison is explicit.
43. As a user, I want Compare to show Period 1 amount, Period 2 amount, and net (P1 − P2) for income, expense, transfer, and net I−E, so that side-by-side differences are clear.
44. As a user, I want Compare to also list category spend side-by-side with net, so that I see which categories drove the difference.
45. As a user, I want transfers never included in income or expense category totals, so that category analysis stays clean.
46. As a user, I want transfers to have no category matrix rows, so that product rules (transfer has no category) are respected.
47. As a user, I want Others and missing masters to render safely (e.g. Others / Unknown labels), so that deleted masters do not crash Analysis.
48. As a user, I want empty states when a window has no matching transactions, so that blank screens are explained.
49. As a user, I want load errors with Retry, so that transient DB failures are recoverable like Home.
50. As a user, I want Analysis chrome and money colors to match the existing dark finance UI, so that the tab feels native.
51. As a user, I want session defaults of Month grain, All accounts, and sensible Overview filters, so that first open is useful immediately.
52. As a power user, I want quarter/year labels that reflect FY when Settings say so, so that Indian FY (default April) works.
53. As a user, I want the Analysis tab icon to read as stats/charts, so that I can find it quickly among Home, Transactions, and Settings.
54. As a user, I do not want prototype A/B/C layout switchers in the shipped app, so that Analysis is one clear product IA (Overview + gallery → reports).

## Implementation Decisions

### Product IA
- Tab order: Home · Transactions · **Analysis** · Settings.
- Approach: **Overview dashboard + report gallery** (not a flat 10-tab strip, not one endless scroll). Prototype variants A/B/C were exploration only; ship **Variant A** behavior.
- Analysis is **read-only aggregation** of existing transactions—no new writes except navigation / UI prefs if any.

### Global chrome
- Period grain: Day | Week | Month | Quarter | Year.
- Window: fixed **last 4** buckets, columns **newest → oldest**.
- Account filter: All accounts | single account.
- Year/Quarter bucketing uses profile **`fy_start_month`** (same idea as Home year).
- Column headers include human ranges (week = date span; quarter = month span; etc.).
- Overview type filter chips (once, on Overview body): I+E | Income | Expense | Transfer — shapes ranked lists, not duplicated on Trends.
- Categories (and similar master breakdowns) keep Expense | Income flow toggle where category applies.

### Overview cards
- Always show three summary cards: Income, Expense, Transfer — each `amount (count)` for newest bucket.
- Transfer rule (locked from prototype):
  - All accounts → transfer amount **0** and count **0** (internal moves cancel at portfolio level for this card).
  - Single account → signed/absolute transfer volume and count for that account in the bucket (product should use the same account-delta conventions as ledger period stats).
- Net card: Income − Expense only.
- Sections: Top 5 categories (per type filter), Top 5 changes vs prior bucket, **all** account cards.

### Account → category drill
- Tap account card → category matrix **scoped to that account**.
- Back returns to the surface that opened it (Overview or Accounts report).

### Categories matrix
- Rows: category → expandable subcategory; sort by newest column amount desc.
- Columns: 4 periods + row total; zeros as muted dash.
- Touch: generous cell padding / spacing (prototype lesson).
- Cell tap → bottom sheet of filtered transactions; row tap → existing transaction detail.

### Trends
- Always three series: Income, Expense, Transfer for the four periods.
- No second copy of the Overview type filter.
- Same All-accounts transfer = 0 rule.

### Cash-flow calendar
- Monthly calendar only (not driven by Day/Week/Quarter grain).
- Each day cell shows E / I / T amounts when non-zero.
- Month stepper; day tap → transaction sheet.

### Top spends
- Largest transactions in the newest period (expense magnitude)—keep as a report even if Home also surfaces a similar idea.

### Compare periods
- User selects Period 1 and Period 2 from the current last-4 labels.
- Table: metric → P1, P2, net (P1 − P2) for Income, Expense, Transfer, Net (I−E).
- Secondary table: category expense side-by-side + net.
- Not a free-form arbitrary date-range builder in V1 (periods come from the active grain window).

### Domain seam (primary)
- Prefer **one** new pure analysis seam that accepts flat analysis lines + window config and returns view models (matrix, rankings, calendar day cells, compare rows, trend series).
- Compose existing date bucketing / FY rules and money display helpers; do not put aggregation math in UI.
- Storage: read-only query of transactions (and joins for names/icons) limited to the span covering the four buckets (or calendar month for cash-flow); map to analysis lines.
- Transfers excluded from income/expense category aggregations everywhere.

Prototype-encoded window shape (decision only):

```text
periods[grain] = [ { label, range }, ×4 ]  // index 0 = newest
typeFilter: ie | income | expense | transfer   // Overview lists only
flow: expense | income                         // Categories matrix
compareA/B: index into periods[grain]
transferCard: allAccounts ? 0 : accountTransferTotal
```

### UI
- Match existing AppHeader, FloatingTabBar allowlist, money polarity tokens, sheet patterns, ledger-like transaction rows.
- No schema migration required for V1 if all inputs are already on transactions + masters + profile.

### Explicit non-goals inside implementation
- Do not ship prototype variant switcher.
- Do not mix transfers into category income/expense matrices.

## Testing Decisions

### What good tests look like
- Test **external behavior** of the analysis seam: given lines + config, assert buckets, matrices, rankings, transfer exclusion, All-accounts transfer card = 0, single-account transfer ≠ 0, compare nets, FY quarter/year boundaries.
- Do not test React layout, pixel spacing, or private helpers.
- Prefer pure domain unit tests (same style as existing period-stats and home-period tests).

### Modules under test
- Primary: the analysis aggregation seam (matrix build, last-4 window, rankings top-5, compare P1−P2, calendar day rollup, transfer portfolio rule).
- Reuse/extend coverage on date bucketing if new quarter helpers are added beside existing home-period FY behavior.

### Prior art
- Ledger period totals / counts by type (income, expense, transfer, net).
- Home period window stepping and FY-aware year windows.
- Master/category invariants (transfer has no category; Others rules).

### Manual / device checks (not automated V1)
- Matrix tap targets, sticky label column usability, drill sheet round-trip, tab bar four-item layout, calendar month step.

## Out of Scope

- Budgets and budget-vs-actual.
- Credit-card statement visualization / billed vs unbilled (separate Phase C preview in PRD).
- Net-worth charts, investment accounts, multi-currency analysis.
- Export of reports to Excel/PDF.
- Persisted Analysis preferences across app restarts (V1 session defaults are enough).
- Arbitrary custom date-range compare beyond the two periods chosen from the last-4 window.
- Editing transactions inside Analysis (detail navigation only).
- Online/sync-specific reporting.
- Changing Home’s existing top-spend widget (Analysis Top spends is additive).
- Prototype HTML as production UI.

## Further Notes

- Validated UX exploration lives in the throwaway Analysis HTML prototype (Overview filters, matrix spacing, account→category drill, calendar cells, compare periods, transfer card rules). Treat it as product reference, not code to copy.
- PRD Phase C listed “charts, CC statement visualization, budgets”; this spec is the **general Analysis hub** slice and explicitly excludes CC viz and budgets.
- Tab bar PRD text still mentions older Home·Settings-only allowlists in places; as-built already includes Transactions—Analysis is the next allowlist addition beside that reality.
- Confirm with owner: **single domain analysis seam** as the only new test boundary (storage remains a thin line loader; UI remains presentational).

---

## Acceptance criteria

- [ ] Analysis tab between Transactions and Settings; Overview + gallery IA
- [ ] Last 4 periods by grain; newest → oldest; week/quarter range labels; FY from Settings
- [ ] Overview Income / Expense / Transfer cards with amounts and counts; All-accounts transfer = 0
- [ ] Top 5 categories, Top 5 changes, all accounts; account tap → scoped category matrix
- [ ] Categories matrix Expense|Income, expand subcats, roomy cells, cell → txn sheet
- [ ] Trends always I+E+T; no duplicate type filter
- [ ] Cash-flow monthly calendar with E/I/T per day
- [ ] Top spends = largest txs in newest period
- [ ] Compare = two periods side-by-side + net
- [ ] Transfers never in I/E category totals
- [ ] Domain analysis seam unit-tested for bucketing, matrix, transfer rules, compare
