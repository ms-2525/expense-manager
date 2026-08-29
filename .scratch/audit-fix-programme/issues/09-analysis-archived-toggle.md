# 09 — Analysis archived control + honesty

**What to build:** Analysis gets **Hide archived accounts** (same idea as Search). Default **off** = include archived history. The control covers the **whole Analysis tab**: hub totals, gallery, matrix, calendar, drill lists, Accounts report, account chip. Off drops the **money and the rows together** so the cards add up. Archived pots use the existing grey pill. **Budget is unchanged** (always includes archived). Custom range does not show a fake “vs prior”. Cashback list can Load next past 40. Calendar month follows the profile financial year after load.

**Blocked by:** None — Q2 / Q2b–Q2d already recorded. Do not re-ask.

**Status:** done

**Plan:** Task 7  
**Findings:** M5-04, M5-01, M5-03, M5-07. Optional: M5-06 unused ranking helpers if unused.

---

## Agent contract

**Gold:** Search `hideArchivedAccounts` (default **false**). `listAccountsIncludingArchived`. Grey pill: `ledgerAccountPillIsArchived`. Cashback pager: `ANALYSIS_SHEET_PAGE_SIZE` + Load next (same as Analysis drill sheet). Hub `buildTopChanges` already guards &lt;2 periods — hub UI must match.

**Do not:** mix `listAccounts` (live only) with unfiltered `listAnalysisLines`. Do not add a Budget toggle (Q2d A). Do not add a new SQLite column unless a prefs row already exists — **session-only** on `useAnalysis` like Budget category chips. Do not put Transfers on the gallery (Q6). Do not add another FY-quarter helper.

---

## Files (this ticket only)

- `ui/analysis/useAnalysis.ts` — session flag; include → `listAccountsIncludingArchived` + unfiltered lines; hide → filter archived lines **and** omit those pots from chip/report
- Analysis chrome: Search-family **Hide archived accounts** control (do not invent a third switch kit)
- Accounts report + account chip: grey pill when included
- Hub Top categories: hide “vs prior” when window has &lt; 2 periods (custom / 1-period)
- Cashback list: no silent `.slice(0, 40)`; totals/by-rate stay on the full set
- Cash-flow calendar: after profile FY loads, resync `calYear` / `calMonth` from the newest period (do not leave April-FY `initialState`)
- Optional: delete unused `buildTopCategoryRankings` / `buildTopChanges` **only if** UI unused (hub uses `hubCategoryRowsFromMatrix`)
- IMPLEMENTATION + ledger (Q2 toggle rule). Tracker: M5-04, M5-01, M5-03, M5-07

---

## Acceptance criteria

- [x] Default: archived history in All-accounts **and** archived pots listed (grey pill); cards add up
- [x] Hide archived on: those lines **and** those pots gone together (no mix)
- [x] Budget bars still include archived spend; no Budget control
- [x] Custom / 1-period: no fake “vs prior +₹”
- [x] Cashback list pages with Load next; totals still full-set
- [x] Calendar month correct after FY profile load (April FY seed not stuck)
- [x] Tests: include vs hide; Budget tests unchanged. Typecheck

## Validation audit — Logic

- [x] One flag for the whole tab (Q2c A)
  - Module session `sessionHideArchivedAccounts` in `useAnalysis.ts` (default **false** = include). Every Analysis route that calls `useAnalysis` reads it; focus resyncs so hub/report stay in step.
  - `listAccountsIncludingArchived` + full `listAnalysisLines`. Hide uses `partitionAccountsByArchived` + `filterAnalysisLinesHiddenArchived` (primary **or** transfer counterparty). Returned `data.accounts` / `data.lines` are that filtered set, so hub, gallery, matrix, calendar, drills, Accounts report, and the account chip share one filter.
  - Selecting an archived pot then turning Hide on resets to **All accounts**.
- [x] No `listAccounts` live list feeding a report that still sums archived lines
  - `useAnalysis` no longer calls `listAccounts`. Tests: `filterAnalysisLinesHiddenArchived` include vs hide; pots + lines drop together.
- [x] No schema bump
  - Session flag only. No new SQLite column. Budget / `features/budget` untouched.

## Validation audit — UI

- [x] Control copy/chrome matches Search Hide archived
  - Shared `HideArchivedAccountsToggle`: title **Hide archived accounts**, hint **History includes them unless this is on**, existing `Toggle`. Search filter sheet and Analysis chrome (`AnalysisScopeChrome`) both use it.
- [x] Grey pill is the existing archived pill, not a new badge
  - Accounts report name uses `moneyFlow.transfer.soft` / `border` + `colors.textMuted` (same as ledger `accountPillArchived`). Account picker `rowAccent` uses those tokens via `buildAccountSelectOptions`. No new SelectField badge tone.
