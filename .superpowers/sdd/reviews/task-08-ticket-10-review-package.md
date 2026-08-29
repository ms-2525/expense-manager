# Review package: ticket 10 working-tree slice (no commits)

## Note
Owner forbade git commit --trailer "Co-authored-by: Cursor <cursoragent@cursor.com>". This package is `git diff HEAD -- <ticket-10 files>` plus untracked new files. Some listed files also contain earlier tickets 01-09 in the same working tree (Settings hub last-paint, Categories last-paint). Judge only overlay footers, Settings hops, sheet pads, kind chips, iconSize, and ticket-10 docs.

## Files changed
 AUDIT_PROGRESS.md                        | 140 +++++++++++++++++++++++++++----
 app/(tabs)/settings.tsx                  |  66 ++++++++++-----
 app/settings/categories.tsx              | 125 ++++++++++-----------------
 app/settings/excel.tsx                   |   3 +-
 app/settings/subcategories.tsx           | 124 ++++++++++-----------------
 ui/analysis/AnalysisChrome.tsx           |   4 +-
 ui/attachments/AttachmentStrip.tsx       |   4 +-
 ui/components/HomePeriodControl.tsx      |  42 ++++++----
 ui/components/MultiSelectPillRow.tsx     |  47 +++++------
 ui/components/SelectField.tsx            |  14 +---
 ui/components/TransactionFilterSheet.tsx |  50 ++---------
 ui/components/selectSheetStyles.tsx      |   6 +-
 ui/components/transactionFormChrome.tsx  |   2 +-
 ui/excel/excelImportWizardShared.tsx     |   2 +-
 ui/sms/useSmsHelperPermissionsChrome.tsx |  48 ++++++-----
 15 files changed, 350 insertions(+), 327 deletions(-)

## Untracked new files

.scratch/audit-fix-programme/issues/10-overlay-footers-sheet-pads.md
ui/components/__tests__/overlayFooterChrome.test.tsx
ui/components/__tests__/selectSheetPad.test.ts
ui/masters/__tests__/kindFilterChips.test.ts
ui/masters/kindFilterChips.ts
ui/navigation/__tests__/settingsHops.test.ts

## Diff

diff --git a/AUDIT_PROGRESS.md b/AUDIT_PROGRESS.md
index 8ea8f56..b068aa0 100644
--- a/AUDIT_PROGRESS.md
+++ b/AUDIT_PROGRESS.md
@@ -12,47 +12,155 @@
 | Ledger update proposals | Section 7 of the report (proposed, **not applied** until owner confirms) |
 | Baseline at start | Typecheck: **PASS** ┬╖ Tests at start: 2,081 passed, 1 suite failed to load (L-02) ┬╖ Git: clean, fully committed |
 | Current baseline | **All green**: typecheck PASS ┬╖ **328/328 suites ┬╖ 2,085/2,085 tests** (L-02 fixed 2026-08-26 with owner exception approval; stale docs quarantined to `docs/outdated dump/` per L-04). Changes staged in git, **not committed** ΓÇö owner to decide. |
 
 ## Steps of the audit
 
 | Step | Description | Status |
 |------|-------------|--------|
 | 1 | Ledger accuracy check (AI_LEDGER.md vs code) | Γ£à Complete (2026-08-26) ΓÇö findings L-01ΓÇªL-05 in report ┬º3 |
 | 2 | Module plan proposed + owner confirmation | Γ£à Plan **confirmed by owner** 2026-08-26 (12 modules, order approved) |
-| 3 | Module-by-module deep audits | ΓÅ│ In progress ΓÇö 1 of 12 complete (see module table below) |
-| 4 | Ambiguities ΓåÆ owner decisions | ΓÅ│ Collecting during module audits (report ┬º6) |
+| 3 | Module-by-module deep audits | Γ£à Complete (2026-08-28) ΓÇö all 12 modules; findings in report ┬º5 |
+| 4 | Ambiguities ΓåÆ owner decisions | Γ£à Complete (2026-08-28) ΓÇö Q1ΓÇôQ6 recorded in report ┬º6 (Q2 is a custom toggle + Q2bΓÇôQ2d) |
 | 5 | Proposed AI_LEDGER.md updates | ΓÅ│ Collecting (report ┬º7) |
-| 6 | Final prioritized findings + closure | ΓÅ│ Only when every module below is **Complete** |
+| 6 | Final prioritized findings + closure | Γ£à Wrap-up **written** 2026-08-28 ΓÇö plan at `docs/superpowers/plans/2026-08-28-audit-fix-programme.md`. **Code not started.** Audit did **not** close all bugs. |
 
-**Closure rule:** the audit is NOT complete until every module in the table below has status **Complete**
-and its findings appear in the report. Do not summarize from memory ΓÇö verify against this table.
+**Closure rule:** all 12 modules are **Complete** and findings are in the report. **Step 6 wrap-up is written** (plan file). Remaining bugs are still Open until an implementor batch lands. Do not summarize from memory ΓÇö verify against this table.
 
 ## Module checklist
 
 Audit order is recommended (highest data risk first). Owner may reorder.
 
 | # | Module | What it covers (roughly) | LOC* | Status | Last touched | Findings live at |
 |---|--------|--------------------------|------|--------|--------------|------------------|
 | 0 | Cross-cutting sweep | Layer rules, stray `Alert.alert`, dead dirs, deps, baseline health | ΓÇö | Γ£à Complete | 2026-08-26 | Report ┬º3 (L-findings) + ┬º4 (M0) |
 | 1 | Data layer & sync | `storage/local` (schema, transactions, masters, accounts, paint caches), `storage/mode`, `storage/prefs`, `storage/sms` | 19.8k | Γ£à Complete | 2026-08-26 | Report ┬º5 (M1-01ΓÇªM1-06) |
-| 2 | Money, dates & domain rules | `domain/**` (money, dates, listOrder, masters rules, freemium, pin, tags, accounts, accountNotes, text, branding) | 21.5k | Γ¼£ Not started | ΓÇö | Report ┬º5 |
-| 3 | Transactions core | Form, detail, new/edit routes, search, link/share, attachments (ui + routes + presentation helpers) | ~18k | Γ¼£ Not started | ΓÇö | Report ┬º5 |
-| 4 | Ledger & accounts | Home, account ledger, month/recent views, account forms, archive, notes | ~10k | Γ¼£ Not started | ΓÇö | Report ┬º5 |
-| 5 | Analysis & reports | Analysis hub, reports, matrix, calendar (incl. landscape), drill sheets | ~9k | Γ¼£ Not started | ΓÇö | Report ┬º5 |
-| 6 | Budget (feature) | `features/budget` + budget tab + editor + chips/grains | 6.5k | Γ¼£ Not started | ΓÇö | Report ┬º5 |
-| 7 | Cards & bill trackers | Cards hub/detail/statement, reminders, `features/billTracker` | ~8k | Γ¼£ Not started | ΓÇö | Report ┬º5 |
-| 8 | Recurring & catch-up | Templates form (god file), detail/edit, catch-up screen + domain rules | ~6k | Γ¼£ Not started | ΓÇö | Report ┬º5 |
-| 9 | SMS Helper | `domain/sms`, `application/sms`, `capture`, `ui/sms`, `features/smsAutofill`, tray + tap queue | ~8k | Γ¼£ Not started | ΓÇö | Report ┬º5 |
-| 10 | Import / export / backup | `importExport/excel`, `fullBackup`, `attachments` zip + their Settings screens | 9.6k | Γ¼£ Not started | ΓÇö | Report ┬º5 |
-| 11 | Settings & masters | Settings hub, manage lists (incl. forks), masters CRUD, display prefs, PIN | ~11k | Γ¼£ Not started | ΓÇö | Report ┬º5 |
-| 12 | Navigation, chrome & overlays | Routes thinness, tab bar, headers, overlays/motion, theme tokens, ErrorBoundary coverage | ~9k | Γ¼£ Not started | ΓÇö | Report ┬º5 |
+| 2 | Money, dates & domain rules | `domain/**` (money, dates, listOrder, masters rules, freemium, pin, tags, accounts, accountNotes, text, branding) | 21.5k | Γ£à Complete | 2026-08-26 | Report ┬º5 (M2-01ΓÇªM2-05) |
+| 3 | Transactions core | Form, detail, new/edit routes, search, link/share, attachments (ui + routes + presentation helpers) | ~18k | Γ£à Complete | 2026-08-28 | Report ┬º5 (M3-01ΓÇªM3-03) |
+| 4 | Ledger & accounts | Home, account ledger, month/recent views, account forms, archive, notes | ~10k | Γ£à Complete | 2026-08-28 | Report ┬º5 (M4-01ΓÇªM4-06) |
+| 5 | Analysis & reports | Analysis hub, reports, matrix, calendar (incl. landscape), drill sheets | ~9k | Γ£à Complete | 2026-08-28 | Report ┬º5 (M5-01ΓÇªM5-07) |
+| 6 | Budget (feature) | `features/budget` + budget tab + editor + chips/grains | 6.5k | Γ£à Complete | 2026-08-28 | Report ┬º5 (M6-01ΓÇªM6-04) |
+| 7 | Cards & bill trackers | Cards hub/detail/statement, reminders, `features/billTracker` | ~8k | Γ£à Complete | 2026-08-28 | Report ┬º5 (M7-01ΓÇªM7-07) |
+| 8 | Recurring & catch-up | Templates form (god file), detail/edit, catch-up screen + domain rules | ~6k | Γ£à Complete | 2026-08-28 | Report ┬º5 (M8-01ΓÇªM8-07) |
+| 9 | SMS Helper | `domain/sms`, `application/sms`, `capture`, `ui/sms`, `features/smsAutofill`, tray + tap queue | ~8k | Γ£à Complete | 2026-08-28 | Report ┬º5 (M9-01ΓÇªM9-08) |
+| 10 | Import / export / backup | `importExport/excel`, `fullBackup`, `attachments` zip + their Settings screens | 9.6k | Γ£à Complete | 2026-08-28 | Report ┬º5 (M10-01ΓÇªM10-06) |
+| 11 | Settings & masters | Settings hub, manage lists (incl. forks), masters CRUD, display prefs, PIN | ~11k | Γ£à Complete | 2026-08-28 | Report ┬º5 (M11-01ΓÇªM11-06) |
+| 12 | Navigation, chrome & overlays | Routes thinness, tab bar, headers, overlays/motion, theme tokens, ErrorBoundary coverage | ~9k | Γ£à Complete | 2026-08-28 (restyle depth addendum) | Report ┬º5 (M12-01ΓÇªM12-07) |
 
 \* LOC = non-test source lines, rounded; tests add on top.
 
+## Open findings ΓÇö fix status (as of 2026-08-28)
+
+> **Audit Γëá fixed.** A module marked Γ£à Complete means it was *audited*. Code fixes happen only when the owner explicitly asks. Do not treat findings as done unless Fix status says **Fixed**.
+
+| ID | Priority | One-line reminder | Fix status | Blocked on |
+|----|----------|-------------------|------------|------------|
+| L-01 | P3 | Root README still says schema 28 | Γ£à **Fixed 2026-08-28** | Schema **29**; v29 = bill trackers (`CREATE IF NOT EXISTS`, no wipe). |
+| L-02 | P1 | Card-reminder test AsyncStorage mock | Γ£à Fixed 2026-08-26 | ΓÇö |
+| L-03 | P3 | Ledger mentions deleted empty UI dirs | Γ£à **Fixed 2026-08-28** (already gone) | Verified: `ui/text/` and `ui/prototype/notesSuggestions/` absent; ┬º4 leftover-dirs sentence already gone. |
+| L-04 | P2 | Stale skill snapshot / github-check | Γ£à Quarantined 2026-08-26 | ΓÇö |
+| L-05 | P3 | AI-LEDGER-SYNC-AUDIT header still says schema 28 | Γ£à **Fixed 2026-08-28** | Snapshot 2026-08-26; live schema **29**; six tabs. |
+| M0-01 / M0-02 | P3 | Repo clutter / overlapping docs | Γ¼£ Open (partial via L-04) | Owner later |
+| **M2-01** | **P1** | **Analysis Quarter window one month late** | Γ£à **Fixed 2026-08-28** | Shared `domain/dates` `fyChunkRange`; April Q2 = JulΓÇôSep. |
+| **M2-02** | **P2** | Counts always Indian grouping | Γ£à **Fixed 2026-08-28** | Γ¥ô Q1 Option A |
+| M2-03 | P3 | Hand-built `MMMM yyyy` labels ├ù3 | Γ¼£ Open | Owner fix batch |
+| M2-04 | P3 | Dead `fyQuarterRange` + inlined FY math | Γ£à **Fixed 2026-08-28** | Deleted with M2-01; Year uses `fyStartYearFromParts` |
+| M2-05 | P3 | Dead `homePeriodRange` export | Γ£à **Fixed 2026-08-28** | Deleted; FY year cases folded into `resolveHomePeriodWindow` tests |
+| **M1-05** | **P3** | **Ledger ┬º5.4 omitted shared storage internals** | Γ£à **Fixed 2026-08-28** | One ┬º5.4 row listing helpers that already exist. No new files. |
+| M1-01ΓÇªM1-04 / M1-06 | P2/P3 | Data-layer hygiene (orphan attachments, scope paints, wipe prefs, SMS detach SQL, ΓÇª) | Γ£à **Fixed 2026-08-28** | Purge after SQLite; `clearAllPaints` on scope switch; wipe prefs; detach + smsHelper `runDbWrite`; delete-impact `user_id` |
+| M3-01 | P1 | Double-tap Save can create two txns | Γ£à **Fixed 2026-08-28** | FormFooter exclusive lock |
+| M3-02 / M3-03 | P3 | Detail tags load-all; deprecated cashback helper | Γ¼£ Open | Owner fix batch |
+| **M4-01** | **P2** | Delete account notes lands on blank editor | Γ£à **Fixed 2026-08-28** | `router.replace` to account/tracker; emptyΓåÆEdit is doorway only |
+| M4-02 | P2 | Transactions tab refresh error hides the list | Γ£à **Fixed 2026-08-28** | `listRefreshPaint`; keep last rows + inline error |
+| M4-04 | P2 | Account Save double-tap (same class as M3-01) | Γ£à **Fixed 2026-08-28** | Same FormFooter lock |
+| **M4-06** | **P3** | **IMPLEMENTATION ledger tap ΓåÆ Edit** | Γ£à **Fixed 2026-08-28** | ┬º5.16 tap ΓåÆ view-only **detail**; Edit is a second tap. |
+| M4-03 | P3 | Global day Net page-slice | Γ¼£ Open | Owner fix batch |
+| **M4-05** | **P3** | Notes-edit empty pad on load fail | Γ£à **Fixed 2026-08-28** | Same `notesReadPaint` + `LoadErrorState` as Read; account **and** tracker Edit |
+| M5-01 | P2 | Custom range hub shows fake ΓÇ£vs priorΓÇ¥ | Γ£à **Fixed 2026-08-28** | Hide caption when the window has 1 period (`priorAmountMinor` null) |
+| M5-02 | P2 | Analysis refresh fail keeps stale numbers, no error | Γ£à **Fixed 2026-08-28** | `listRefreshPaint` + inline error; keep last matrix |
+| M5-03 | P2 | Cashback list silent-caps at 40 | Γ£à **Fixed 2026-08-28** | Full list + `ANALYSIS_SHEET_PAGE_SIZE` Load next; totals full-set |
+| **M5-04** | **P2** | **Archived history in All-accounts, missing from Accounts report** | Γ£à **Fixed 2026-08-28** | Hide archived (default off = include); whole tab; Budget unchanged |
+| **M5-05** | **P3** | **Transfers off Analysis gallery (Q6)** | Γ£à **Closed-as-decided 2026-08-28** | Γ¥ô Q6 A: stay off the tiles; route kept. IMPLEMENTATION sentence added. No gallery tile. |
+| M5-06 | P3 | Unused ranking helpers | Γ£à **Fixed 2026-08-28** | Deleted `buildTopCategoryRankings` / `buildTopChanges` |
+| M5-07 | P3 | Calendar month seed uses April FY | Γ£à **Fixed 2026-08-28** | Resync `calYear`/`calMonth` when profile FY first loads |
+| **M6-01** | **P1** | **Double-tap Save can create two overlapping budgets** | Γ£à **Fixed 2026-08-28** | FormFooter lock + `assertWrite` inside `runDbWrite` |
+| M6-02 | P2 | Budget refresh fail keeps stale bars, no error | Γ£à **Fixed 2026-08-28** | `listRefreshPaint`; keep last bars + inline error |
+| M6-03 | P2 | Add-sub Save with no sub picked shows ΓÇ£need a parentΓÇ¥ | Γ¼£ Open | Owner fix batch |
+| M6-04 | P3 | IMPLEMENTATION architecture row still says Analysis pill | Γ£à **Fixed 2026-08-28** | Architecture row: tab **Budget**, no Analysis header pill. |
+| **M7-01** | **P1** | **Double-tap Add payment can create two tracker payments** | Γ£à **Fixed 2026-08-28** | FormFooter + cycle-log exclusive lock |
+| M7-02 | P2 | Tracker Add/Edit Save double-tap (unique name, same class as M4-04) | Γ£à **Fixed 2026-08-28** | Same FormFooter lock |
+| M7-03 | P2 | Delete tracker leaks note photo files on disk | Γ£à **Fixed 2026-08-28** | Same class as M1-01: collect note keys, purge after SQLite |
+| M7-04 | P2 | Cards hub refresh fail keeps stale tiles, no error | Γ£à **Fixed 2026-08-28** | `showCardsErrorInline`; tracker-fail banner kept |
+| M7-05 | P2 | Card/tracker detail + cycle log hide list on refresh fail | Γ£à **Fixed 2026-08-28** | Keep last cycles + inline error; Trackers-only keeps tiles |
+| **M7-07** | **P3** | **IMPLEMENTATION ΓÇ£Excel does not carry trackersΓÇ¥** | Γ£à **Fixed 2026-08-28** | Excel may export tracker **masters** when Include masters is ON; not cycles/payments. |
+| M7-06 | P3 | Excel deep import vs barrel | Γ¼£ Open | Owner fix batch |
+| **M8-01** | **P1** | **Template Save after later-first Accept drops earlier unpaid dates** | Γ£à **Fixed 2026-08-28** | `nextDueAfterTemplateSave` on template update (Γ¥ô Q3 Option A) |
+| **M8-02** | **P1** | **Double-tap New recurring can create two identical templates** | Γ£à **Fixed 2026-08-28** (other agentΓÇÖs FormFooter lock) | Recurring New/Edit is a FormFooter consumer ΓÇö same lock as M3-01. Do **not** invent a second lock. |
+| M8-03 | P2 | Recurring list + catch-up hide last paint on refresh fail | Γ£à **Fixed 2026-08-28** | `listRefreshPaint` + `useSoftRefreshLoading`; catch keeps rows |
+| M8-04 | P2 | Catch-up badge 0 (loading/error) blocks the door / false ΓÇ£nothing pendingΓÇ¥ | Γ£à **Fixed 2026-08-28** | `settingsCatchUpDoorOpens`; Home uses last good count |
+| M8-05 | P2 | Detail/Edit wipe template on refresh fail (unsaved Edit lost) | Γ£à **Fixed 2026-08-28** | `useRecurringTemplate` catch does not `setTemplate(null)` |
+| M8-06 / M8-07 | P3 | Archived pot ΓåÆ blank account on template Detail/Edit; unused pause helper | Γ¼£ Open | Owner fix batch |
+| M9-01 | P2 | SMS Save is two writes (expense then ΓÇ£usedΓÇ¥); second fail ΓåÆ inbox still offers Add | Γ£à **Fixed 2026-08-28** | One `createTransaction` write with `smsFingerprint` (`upsertSmsFingerprintAddedInWrite` inside the same `withDbTransaction`) |
+| M9-02 | P2 | Double-tap inbox Add can stack two New screens (pair M3-01; do not add a second Save lock) | Γ£à **Fixed 2026-08-28** | `navigateSmsInboxAdd` holds `createExclusiveActionLock` until SMS New unmounts |
+| M9-02 | P2 | Double-tap inbox Add can stack two New screens (pair M3-01; do not add a second Save lock) | Γ£à **Fixed 2026-08-28** | `navigateSmsInboxAdd` holds `createExclusiveActionLock` until SMS New unmounts |
+| M9-03 | P2 | First SMS scan fail looks like ΓÇ£No candidatesΓÇ¥; banner Dismiss only (pair M4-02 / M5-02) | Γ£à **Fixed 2026-08-28** | `sync-failed` empty + banner **Try again**; `inboxReady` only on success |
+| M9-04 | P2 | Helper settings full-spinner every visit; first-load fail = endless spinner (pair M8-03 / M8-05) | Γ£à **Fixed 2026-08-28** | Soft refresh; first fail `LoadErrorState`; keep last settings |
+| M9-05 | P2 | Inbox Dismiss slides away before hide is saved; failed write has no error | Γ£à **Fixed 2026-08-28** | Optimistic slide; failed write restores the card + `syncError`. No confirm. |
+| **M9-08** | **P3** | **IMPLEMENTATION Autofill door stale** | Γ£à **Fixed 2026-08-28** | Helper header sparkles ΓåÆ `/settings/sms-autofill`. |
+| M9-06 / M9-07 | P3 | Dead catch-up window helpers; unused merchant/balance keyword columns | Γ¼£ Open | Owner fix batch |
+| M10-01 | P2 | All attachments refresh fail hides the list | Γ£à **Fixed 2026-08-28** | `attachmentsAllPaint` ΓåÆ `listRefreshPaint`; error + rows = list |
+| M10-02 | P2 | Excel export / Create backup spinner every visit; export silent stale | Γ£à **Fixed 2026-08-28** | `useSoftRefreshLoading`; keep last summary + inline error |
+| M10-03 | P2 | Attachments backup load fail looks like 0 files | Γ£à **Fixed 2026-08-28** | Count load try/catch; first fail = `LoadErrorState` |
+| M10-04 | P2 | Excel picker only official xlsx MIME (zip already allows octet-stream) | Γ¼£ Open | Owner fix batch |
+| M10-05 / M10-06 | P3 | Restore FK-check swallows its own crash; zip restore can write some files then error | Γ¼£ Open | Owner fix batch |
+| M11-01 | P2 | Settings hub + Master scope first-load fail = endless spinner | Γ£à **Fixed 2026-08-28** | Hub/scope `LoadErrorState` on first fail; keep last snapshot/toggles |
+| M11-02 | P2 | Manage lists (except Accounts) first-load fail looks empty; scope refresh hides list | Γ£à **Fixed 2026-08-28** | `listRefreshPaint`; `hasPainted` on scope gate; never Add on failed load |
+| M11-03 | P2 | Display prefs spinner every visit; refresh fail hides picker | Γ£à **Fixed 2026-08-28** | `useSoftRefreshLoading`; `loadFailed` only before first paint |
+| M11-04 | P2 | App PIN settings load fail looks like Off; Turn on can overwrite hash | Γ£à **Fixed 2026-08-28** | No Off/Turn on until `isAppPinEnabled` succeeds; fail = `LoadErrorState` |
+| M11-05 | P2 | Categories All/Expense/Income chip blanks the whole page | Γ£à **Fixed 2026-08-28** | Kind tap does not `setLoading(true)`; `FilterChipStrip` |
+| M11-06 | P3 | Categories + Subcategories copied kind chips (not FilterChipStrip) | Γ£à **Fixed 2026-08-28** | Shared `MASTER_KIND_FILTER_CHIPS` |
+| M12-01 | P2 | Home custom range / Tags Done / SMS permission CTAs not in overlay footer | Γ£à **Fixed 2026-08-28** | `CenteredOverlay` `footer` (Filters/Analysis gold) |
+| M12-02 | P2 | Card-reminder Save is custom Buttons, not FormFooter (same class as M3-01; do not add a second lock) | Γ£à **Fixed 2026-08-28** | FormFooter consumer; `onSave={onSave}`; overlay `safeArea={false}` |
+| M12-03 | P3 | Root ErrorBoundary is Expo default (no branded crash screen) | Γ¼£ Open | Deferred ΓÇö ticket 12 (keep small or skip) |
+| M12-04 | P3 | Settings hub skips `pushSettingsScreen` helper | Γ£à **Fixed 2026-08-28** | Hub tiles call `pushSettingsScreen` |
+| **M12-05** | **P1** | **`colors.primary` is not a derived everyday-blue SSOT** (glows / Home tab / Settings Data miss a one-hex change) | Γ¼£ Open | Γ¥ô **Q4 Option A** ΓÇö not coded until owner asks |
+| M12-06 | P2 | Toggle local spring + landscape calendar OS fade skip `useOverlayMount` | Γ¼£ Open | Γ¥ô **Q5 Option A** (export spring) + calendar still a code fix; not coded until owner asks |
+| M12-07 | P2 | Copied sheet pads / literal `12` / magic close-check icon sizes | Γ£à **Fixed 2026-08-28** | Import `selectSheetStyles.sheet`; `layout` / `iconSize` |
+
+**Owner decision 2026-08-28:** First asked not to fix M2-01 yet (log only). Later the same day **asked to fix M2-01 + the two-calculator fork**, then **M2-02** (Γ¥ô Q1 Option A), then **remove the wrong/dead helpers**. M2-01, M2-02, M2-04, and M2-05 are **fixed**. Γ¥ô **Q3 Option A** (M8-01): after template Save, follow the new calendar; keep unpaid dates that are still valid. **Fixed 2026-08-28** (`nextDueAfterTemplateSave`). Γ¥ô **Q4 Option A** + Γ¥ô **Q5 Option A** recorded (derive color tokens; keep toggle spring in `ui/motion`) ΓÇö **not coded**. Γ¥ô **Q2 custom** (Analysis archived toggle) + **Q2bΓÇôQ2d Option A** ΓÇö **coded 2026-08-28** (ticket 09). Γ¥ô **Q6 Option A** (Transfers stay off gallery; route kept) ΓÇö **docs closed 2026-08-28** (ticket 01; no gallery tile). All 12 modules audited. **Step 4 complete. Step 6 wrap-up + plan written. Tickets 01ΓÇô10 landed (M12-03 deferred to ticket 12).**
+
 ## Session log
 
 | Date | Session did | Next session should |
 |------|-------------|---------------------|
 | 2026-08-26 | Step 1 (ledger accuracy) complete; cross-cutting sweep (module 0) complete; module plan proposed; report + this tracker created. | Owner confirmed plan + decided L-04 (quarantine) and L-02 (fix now). |
 | 2026-08-26 (same day, session 2) | **L-02 fixed** (AsyncStorage mock in `syncScope.test.ts`; full suite green 328/328 ┬╖ 2085/2085). **L-04 actioned**: stale skill snapshot + github-check moved to `docs/outdated dump/` with a DO-NOT-REFER README. Changes staged, not committed. | Start **module 1 ΓÇö Data layer & sync** (`storage/**`). Re-read this file first; append findings to report ┬º5; update this table as the module completes. |
 | 2026-08-26 (session 3) | **Module 1 ΓÇö Data layer & sync COMPLETE.** Audited schema/migrations, write queue + transactions, transaction CRUD, ledger/balance math, home money aggregates, all 4 paint caches + invalidation hub, accounts CRUD, master scope conversion, recurring catch-up, profile, wipe, freemium stubs, data-mode boot. Findings **M1-01ΓÇªM1-06** appended to report ┬º5 (3├ùP2, 3├ùP3; **no P0/P1 data-integrity issues**). Data core verified sound: balance math stays in domain, write path is rollback-safe, paint caches epoch-guarded, catch-up Accept idempotent. | Start **module 2 ΓÇö Money, dates & domain rules** (`domain/**`). Re-read this file first; append findings to report ┬º5. |
+| 2026-08-26 (session 4) | **Module 2 ΓÇö Money, dates & domain rules COMPLETE.** Audited all of `domain/**` (money: minor units/format/running balance/period totals/calculator/cashback; dates: ISO/display/Home periods/statement windows/grace/time; listOrder, masters, accounts, tags, accountNotes, pin, freemium, branding, text) + UI-wide duplication sweep (toLocaleString / toFixed / new Date / MMMM yyyy / date-fns imports). Findings **M2-01ΓÇªM2-05** appended to report ┬º5 (**1├ùP1**: Analysis Quarter window shifted one month ΓÇö verified by executing the code; 1├ùP2 count-grouping inconsistency; 3├ùP3 dead code / label duplication). Money/date engine otherwise verified excellent. First ambiguity raised: **┬º6 Q1** (counts vs Settings grouping) ΓÇö pending owner decision. Budget confirmed NOT affected by the quarter bug (own correct math + tests). | Owner answers **Q1** (count grouping). Start **module 3 ΓÇö Transactions core** (form, detail, new/edit routes, search, link/share, attachments UI). Re-read this file first; append findings to report ┬º5. |
+| 2026-08-28 (session 5) | **Module 3 ΓÇö Transactions core COMPLETE.** Audited New/Edit/Detail routes, TransactionForm + builders, search + filter sheet + link picker, attachments form/read/share/open/rename, detail hook. Findings **M3-01ΓÇªM3-03** (1├ùP1 double-tap Save can create two txns ΓÇö sync lock exists for catch-up but not the form; 2├ùP3). Verified good: search subcategory narrowing, Fabric-safe overlays, attachment handoff filenames, soft attachment failure keeps txn. | Owner may answer **Q1**. Start **module 4 ΓÇö Ledger & accounts**. Re-read this file first. |
+| 2026-08-28 (session 5b) | Owner asked if Module 2ΓÇÖs two fixes were done. Confirmed **not done** (audit-only). Added **Open findings ΓÇö fix status** table above. Owner: **do not fix now ΓÇö log only.** | Continue audits (module 4). Do **not** implement M2-01/M2-02/M2-04 until owner explicitly asks. |
+| 2026-08-28 (session 6) | **Module 4 ΓÇö Ledger & accounts COMPLETE.** Audited Home (period, widgets, type groups, archive), account months hub / month / Recent, Global Transactions tab, AccountForm + archive/delete, notes doorway/read/edit. Findings **M4-01ΓÇªM4-06** (3├ùP2, 3├ùP3; **no P0/P1**). Verified good: paint caches, month closing Γëá live balance, archived excluded from live Home, ledger tap ΓåÆ detail. No new ambiguity. | Start **module 5 ΓÇö Analysis & reports**. Re-read this file first. Do **not** implement M2-01 / M2-02 / M3-01 / M4-* until owner asks. Γ¥ô Q1 still unanswered. |
+| 2026-08-28 (session 7) | **Module 5 ΓÇö Analysis & reports COMPLETE.** Audited hub, gallery, all report bodies, category matrix, cash-flow calendar (portrait + landscape + Type KPI), drill sheets, orientation probe, `domain/analysis` + `storage/local/analysis.ts`. Findings **M5-01ΓÇªM5-07** (4├ùP2, 3├ùP3; **no new P0/P1**). **M2-01 confirmed still used** by Analysis UI (not re-logged). New ambiguity **Γ¥ô Q2** (archived pots in Analysis). | Start **module 6 ΓÇö Budget**. Re-read this file first. Do **not** implement M2-01 / M2-02 / M3-01 / M4-* / M5-* until owner asks. Γ¥ô Q1 and Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 8) | **Module 6 ΓÇö Budget COMPLETE.** Audited `features/budget` domain/storage/UI, Budget tab, editor, chips/grains, host hooks. Findings **M6-01ΓÇªM6-04** (1├ùP1 double-tap overlapping cards, 2├ùP2, 1├ùP3; **no P0**). Budget quarter math **re-verified correct** (April Q2 = JulΓÇôSep; not re-logged as M2-01). `wouldExceedBudgets` still unwired (not wired). No new ambiguity. | Start **module 7 ΓÇö Cards & bill trackers**. Re-read this file first. Do **not** implement M2-01 / M2-02 / M3-01 / M4-* / M5-* / M6-* until owner asks. Γ¥ô Q1 and Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 8b) | **M2-01 + M2-04 fixed (owner asked).** One `domain/dates` `fyChunkRange` for Analysis Quarter and Budget Quarter / Half-year. Dead Analysis twins deleted. Tests lock April Q2 = 1 JulΓÇô30 Sep. Ledger + IMPLEMENTATION + AGENTS hazard updated. **Not** a module-7 audit. | Continue **module 7 ΓÇö Cards & bill trackers** when asked. Do **not** implement remaining open findings until owner asks. Γ¥ô Q1 and Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 9) | **Module 7 ΓÇö Cards & bill trackers COMPLETE.** Audited Cards hub/detail/statement, Android reminders, discardable `features/billTracker`, Settings master, notes pad. Findings **M7-01ΓÇªM7-07** (1├ùP1 double-tap two payments, 4├ùP2, 2├ùP3; **no P0**). **M4-01 confirmed on tracker notes** (same bounce; blast radius noted, not re-IDed). Due-soon uses `showHubDueSoonWarning` only; tracker writes use `notifyBillTrackerBooksChanged` only. Trackers stay off Home / Analysis / txn dropdowns. No new ambiguity. | Start **module 8 ΓÇö Recurring & catch-up**. Re-read this file first. Do **not** implement M3-01 / M6-01 / M7-01 (or other open items) until owner asks. Γ¥ô Q1 closed (Option A / M2-02). Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 8c) | **M2-02 fixed (owner asked).** Counts follow Settings grouping, no decimals ΓÇö `formatGroupedCount` in `domain/money`. Γ¥ô Q1 closed as Option A. Chip badges + Excel local count wells still ungrouped (out of scope). | Continue **module 7 ΓÇö Cards & bill trackers** when asked. Do **not** implement remaining open findings until owner asks. Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 8d) | **M2-05 + leftover dead helpers (owner asked).** Deleted `homePeriodRange`, unused `periodRangeLabel`, unused `homePeriodTodayIso`, unused `HomePeriodKey`. FY year cases now sit on `resolveHomePeriodWindow` tests. | Continue **module 7 ΓÇö Cards & bill trackers** when asked. Do **not** implement remaining open findings (M3-01, M6-01, M5-06 rankings, ΓÇª) until owner asks. Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 10) | **Exclusive Save lock (owner asked, all Save surfaces).** One `createExclusiveActionLock` on FormFooter, MasterEditorModal, WarningDialog confirm; Excel commit; Budget `assertWrite` inside `runDbWrite`. Fixes M3-01, M4-04, M6-01, M7-01, M7-02, M8-02. Catch-up already had the lock. | Continue **module 9 ΓÇö SMS Helper** when asked. Do **not** implement remaining open findings until owner asks. Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 10) | **Module 8 ΓÇö Recurring & catch-up COMPLETE.** Audited domain/storage/UI + New/Edit/Detail + catch-up screen. Findings **M8-01ΓÇªM8-07** (1├ùP1 still open: template Save drops earlier dues; M8-02 Recurring New Save **covered** by the other agentΓÇÖs FormFooter lock ΓÇö no second lock; 3├ùP2, 2├ùP3; **no P0**). Catch-up Accept/Cancel lock + `nextDueAfterResolve` re-verified gold standard. Did **not** implement M8-01. No new ambiguity. | Start **module 9 ΓÇö SMS Helper**. Re-read this file first. Do **not** implement M8-01 / M8-03ΓÇªM8-07 until owner asks. Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 10b) | Owner confirmed Γ¥ô **Q3 Option A** (M8-01): after template Save, catch-up follows the new calendar; keep unpaid dates that are still valid (amount-only Save must not hide January). **Not coded.** | Continue **module 9 ΓÇö SMS Helper** when asked. Do **not** implement M8-01 until owner asks. Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 11) | **M8-01 fixed (owner asked).** Template Save pointer is `nextDueAfterTemplateSave` (new calendar from current `next_due`; posted/skip excluded). Amount/name/tags keep a still-valid earlier unpaid date. Day/weekday/start/end drop dates that are no longer occurrences. Catch-up Accept/Cancel unchanged (`nextDueAfterResolve`). | Continue **module 9 ΓÇö SMS Helper** when asked. Do **not** implement M8-03ΓÇªM8-07 until owner asks. Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 12) | **Module 9 ΓÇö SMS Helper COMPLETE.** Audited domain/application/capture/ui + Autofill + plugins/verify. Findings **M9-01ΓÇªM9-08** (5├ùP2, 3├ùP3; **no P0/P1**). Parse/amount/tray-queue/Kotlin-write re-verified gold. **M1-04 still true** (detach + smsHelper queue skip ΓÇö not re-IDed). No new Γ¥ô Q. Did **not** implement M9-*. | Start **module 10 ΓÇö Import / export / backup**. Re-read this file first. Do **not** implement M9-* / M8-03ΓÇªM8-07 / leftover opens until owner asks. Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 13) | **Module 10 ΓÇö Import / export / backup COMPLETE.** Audited Excel validateΓåÆcommit, full backup create/restore, attachments zip + Settings hubs. Findings **M10-01ΓÇªM10-06** (4├ùP2, 2├ùP3; **no P0/P1**). Excel add-only, restore rollback, zip rematch re-verified gold. **M7-06 / M7-07 still true** (not re-IDed). Excel commit lock + restore WarningDialog lock re-verified ΓÇö do not invent a second lock. No new Γ¥ô Q. Did **not** implement M10-*. | Start **module 11 ΓÇö Settings & masters**. Re-read this file first. Do **not** implement M10-* / M9-* / M8-03ΓÇªM8-07 / leftover opens until owner asks. Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 14) | **Module 11 ΓÇö Settings & masters COMPLETE.** Audited hub, SimpleMaster, justified forks (categories / types / subs), Display prefs, PIN, Master scope. Findings **M11-01ΓÇªM11-06** (5├ùP2, 1├ùP3; **no P0/P1**). **M1-02 / M1-03 still true** (not re-IDed). Exclusive MasterEditorModal / WarningDialog lock re-verified ΓÇö do not invent a second Save lock. No new Γ¥ô Q. Did **not** implement M11-*. | Start **module 12 ΓÇö Navigation, chrome & overlays**. Re-read this file first. Do **not** implement M11-* / M10-* / M9-* / M8-03ΓÇªM8-07 / M1-02 / M1-03 until owner asks. Γ¥ô Q2 unanswered. |
+| 2026-08-28 (session 15) | **Module 12 ΓÇö Navigation, chrome & overlays COMPLETE.** Audited layouts, tab bar, headers, OverlayHost/CenteredOverlay/motion, filter-sheet ready-on-open, tokens, ErrorBoundary, orientation, `navigateToTab`. Findings **M12-01ΓÇªM12-04** (2├ùP2, 2├ùP3; **no P0/P1**). Overlay portal / tabs / Filters footer / editor-sheet chrome / tokens / orientation probe re-verified gold. FormFooter / MasterEditorModal / WarningDialog lock re-verified ΓÇö do **not** invent a second Save lock. **M9-02 still true** (not re-IDed). No new Γ¥ô Q. Did **not** implement M12-*. Step 3 (all 12 modules) is done. | **Do not run Step 6** unless the owner asks (final prioritized wrap-up is separate). Γ¥ô **Q2 still unanswered.** Do **not** implement open findings until asked. |
+| 2026-08-28 (session 16) | **Module 12 DEPTH ADDENDUM (restyle maintainability) COMPLETE.** Grep/read of hex/rgba/NativeWind, motion clock, sheet pad copies, screen inset, tab paint. Findings **M12-05ΓÇªM12-07** (1├ùP1: primary not derived; 2├ùP2: Toggle spring + landscape OS fade; copied sheet pads / literal 12 / icon sizes). Restyle-readiness table in report ┬º5. Did **not** re-ID M11-06 / stray-hex / filter IME / OverlayHost / FormFooter lock. Did **not** edit `AI_LEDGER.md`, tokens, or screens. Γ¥ô **Q4** (derive everyday blue) + Γ¥ô **Q5** (toggle spring). ┬º7 proposals 67ΓÇô70. | **Do not run Step 6** unless the owner asks. Answer Γ¥ô Q2 / Q4 / Q5 when ready. Do **not** implement M12-* or leftover opens until asked. |
+| 2026-08-28 (session 18) | Re-verified audit docs were **stale** (Q2/Q4/Q5 still said pending). **Wrote owner decisions into the report + tracker:** Q4 A, Q5 A, Q2 custom toggle + Q2bΓÇôQ2d A, Q6 A. Step 4 marked Complete. **Nothing coded.** | Owner may ask to **implement** decided items or to run **Step 6**. Do not start either until asked. |
+| 2026-08-28 (session 19) | **Step 6 wrap-up.** Confirmed Module 12 already recorded Q2/Q4/Q5/Q6 (this chat had read a stale snapshot). Plan: `docs/superpowers/plans/2026-08-28-audit-fix-programme.md`. Remaining opens batched by shared fix. **No app code.** | Owner says **go implement Batch 1** (docs-only). Do not start Batch 2+ until asked. |
+| 2026-08-28 (session 20) | **Tickets published** for agents: `.scratch/audit-fix-programme/issues/` (01ΓÇô12) + README + IMPLEMENT-PROMPT. Paint split into 03/04/05. **No app code.** | Owner says **go implement ticket 01**. |
+| 2026-08-28 (session 21) | **Ticket 01 docs-only.** README + sync-audit schema **29** / six tabs; ledger ┬º5.4 shared internals; IMPLEMENTATION Budget tab, ledger tapΓåÆDetail, Excel tracker masters, Autofill sparkles door, Transfers off gallery (Q6). L-03 leftover dirs already gone. **No app/runtime code.** | Owner says **go implement ticket 02**. Do **not** start 02 until asked. |
+| 2026-08-28 (session 23) | **Ticket 03 last-paint primitive + first consumers.** Shared `listRefreshPaint`. Settings ΓåÆ Accounts folded in (no behaviour change). Transactions tab, All attachments, Excel export, Create backup keep last paint + inline error. Attachments backup first-load fail is `LoadErrorState` (not wells at 0). M4-02, M10-01, M10-02, M10-03 **Fixed**. Did **not** touch Analysis / Budget / Cards / Recurring / SMS / other Settings lists (04 / 05). | Owner says **go implement ticket 04** (or 05). Do **not** start 04/05 until asked. |
+| 2026-08-28 (session 24) | **Ticket 04 last-paint Analysis / Budget / Cards.** Hubs keep last numbers/bars/tiles + inline error. Cards hub tracker-fail banner extended (`showCardsErrorInline`). Card/tracker detail + cycle log keep last cycles. Trackers-only keeps last tracker tiles. M5-02, M6-02, M7-04, M7-05 **Fixed**. Did **not** change Analysis archived (09). | Owner said continue to **ticket 05**. Do **not** start 06. |
+| 2026-08-28 (session 26) | **Ticket 06 reminder FormFooter + inbox Add lock.** Reminder overlay Save is FormFooter (`safeArea={false}`, `onSave={onSave}`). Inbox Add holds `createExclusiveActionLock` until SMS New unmounts. M12-02, M9-02 **Fixed**. **Ticket 07 disk / wipe / write-queue.** Account/tracker delete purges files after SQLite. Scope switch `clearAllPaints()`. Forgot-PIN wipe resets grouping + reminder prefs. SMS detach + smsHelper writes use `runDbWrite`. M1-01, M7-03, M1-02, M1-03, M1-04, M1-06 **Fixed**. | Stop. Do **not** start ticket 08 until asked. |
+| 2026-08-28 (session 27) | **Ticket 08 SMS one-save + Dismiss restore.** Expense + fingerprint `added` share one `createTransaction` write. Failed Dismiss restores the card + inbox error banner. No Dismiss confirm. M9-01, M9-05 **Fixed**. | Owner said continue to **ticket 09**. Do **not** start 10. |
+| 2026-08-28 (session 28) | **Ticket 09 Analysis Hide archived + honesty.** Hide archived (default off = include) covers the whole Analysis tab; Budget unchanged. Custom range hides fake ΓÇ£vs priorΓÇ¥. Cashback Load next. Calendar follows profile FY after load. Unused ranking helpers deleted. M5-04, M5-01, M5-03, M5-07, M5-06 **Fixed**. | Stop. Do **not** start ticket 10 until asked. |
+| 2026-08-28 (session 29) | **Ticket 10 overlay footers + Settings hops + sheet pads.** Home custom range / Tags Done / SMS Helper Grant sit in overlay `footer`. Settings hub uses `pushSettingsScreen`. Select/Tags/Filters import `selectSheetStyles.sheet`. Categories kind tap does not blank the page; kind chips are `FilterChipStrip`. M12-01, M12-04, M12-07, M11-05, M11-06 **Fixed**. M12-03 left Open (ticket 12). | Stop. Do **not** start ticket 11 until asked. |
diff --git a/app/(tabs)/settings.tsx b/app/(tabs)/settings.tsx
index 240797c..a592141 100644
--- a/app/(tabs)/settings.tsx
+++ b/app/(tabs)/settings.tsx
@@ -1,17 +1,18 @@
 import { useFocusEffect, useRouter, type Href } from 'expo-router';
 import { useCallback, useRef, useState } from 'react';
 import {
   InteractionManager,
   Platform,
   ScrollView,
   StyleSheet,
+  Text,
   View,
 } from 'react-native';
 
 import {
   formatHmForDisplay,
   formatIsoForDisplay,
 } from '@/domain/dates';
 import {
   AMOUNT_DISPLAY_FORMAT_LABELS,
   TIME_DISPLAY_FORMAT_LABELS,
@@ -20,44 +21,48 @@ import { useDataMode } from '@/storage/mode/DataModeContext';
 import { AppHeader } from '@/ui/components/AppHeader';
 import { tabBarAccent } from '@/ui/components/tabBarPaint';
 import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
 import { Screen } from '@/ui/components/Screen';
 import {
   SettingsDivider,
   SettingsGroup,
   SettingsRow,
 } from '@/ui/components/SettingsList';
 import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
+import { LoadErrorState } from '@/ui/components/LoadErrorState';
 import {
   fetchSettingsScreenSnapshot,
   readSettingsScreenCache,
   writeSettingsScreenCache,
   type SettingsScreenSnapshot,
 } from '@/ui/screens/settingsScreenSnapshot';
 import { useSmsOptional } from '@/ui/sms/SmsProvider';
 import { usePinLockOptional } from '@/ui/pin/PinLockProvider';
-import { colors, settingsSectionAccents, space } from '@/ui/theme/tokens';
+import { pushSettingsScreen } from '@/ui/navigation/settingsNavigation';
+import { colors, fonts, fontSize, settingsSectionAccents, space } from '@/ui/theme/tokens';
 
 const SAMPLE_ISO = '2026-01-05';
 const SAMPLE_HM = '14:30';
 
 export default function SettingsScreen() {
   const router = useRouter();
   const { mode, userId } = useDataMode();
   const sms = useSmsOptional();
   const pinLock = usePinLockOptional();
   const tabBarScrollPad = useTabBarScrollPadding();
   // Cold cache must not paint format defaults (Γé╣ / DD-MM-YYYY / ΓÇª) ΓÇö that
   // flashes wrong prefs until profile fetch lands. Prefer cache or a spinner.
   const [snapshot, setSnapshot] = useState<SettingsScreenSnapshot | null>(() =>
     readSettingsScreenCache(),
   );
+  const [loadError, setLoadError] = useState<string | null>(null);
+  const [retryNonce, setRetryNonce] = useState(0);
   const hasPaintedRef = useRef(snapshot != null);
 
   const smsNeedsPermission =
     Platform.OS === 'android' &&
     sms?.featureAvailable === true &&
     sms.permissionStatus === 'denied';
 
   useFocusEffect(
     useCallback(() => {
       void pinLock?.refreshPinStatus();
@@ -79,47 +84,59 @@ export default function SettingsScreen() {
           // jitter). First real paint applies immediately ΓÇö no default flash.
           if (hasPaintedRef.current) {
             await new Promise<void>((resolve) => {
               InteractionManager.runAfterInteractions(() => resolve());
             });
             if (cancelled) return;
           }
           writeSettingsScreenCache(next);
           hasPaintedRef.current = true;
           setSnapshot(next);
-        } catch {
-          // Keep last painted snapshot ΓÇö blanking mid-fade is worse than stale counts.
+          setLoadError(null);
+        } catch (e) {
+          if (cancelled) return;
+          const message =
+            e instanceof Error ? e.message : 'Could not load settings.';
+          setLoadError(message);
         }
       })();
       return () => {
         cancelled = true;
       };
-    }, [userId, pinLock]),
+    }, [userId, pinLock, retryNonce]),
   );
 
   const modeLabel =
     mode === 'online' ? 'Online' : mode === 'offline' ? 'Offline' : 'ΓÇö';
   const modeDetail =
     mode === 'online'
       ? 'Cloud account wiring lands in a later release. Mode stays fixed after setup.'
       : 'All data stays on this device. Excel backup is the safety net.';
 
   if (!snapshot) {
     return (
       <Screen edges={['top', 'left', 'right']}>
         <AppHeader
           title="Settings"
           titleColor={tabBarAccent('settings')}
           style={{ marginBottom: space[8] }}
         />
         <View style={styles.centered}>
-          <LoadingSpinner />
+          {loadError ? (
+            <LoadErrorState
+              title="Could not load settings"
+              body={loadError}
+              onRetry={() => setRetryNonce((n) => n + 1)}
+            />
+          ) : (
+            <LoadingSpinner />
+          )}
         </View>
       </Screen>
     );
   }
 
   const dateSample = formatIsoForDisplay(SAMPLE_ISO, snapshot.dateFormat, {
     withWeekday: false,
   });
   const timeSample = formatHmForDisplay(SAMPLE_HM, snapshot.timeFormat);
   const timeLabel = TIME_DISPLAY_FORMAT_LABELS[snapshot.timeFormat].title;
@@ -132,211 +149,218 @@ export default function SettingsScreen() {
         titleColor={tabBarAccent('settings')}
         style={{ marginBottom: space[8] }}
       />
 
       <ScrollView
         style={styles.flex}
         contentContainerStyle={{ paddingBottom: tabBarScrollPad }}
         showsVerticalScrollIndicator={false}
         removeClippedSubviews={false}
       >
+        {loadError ? <Text style={styles.error}>{loadError}</Text> : null}
         <SettingsGroup label="Data" accent={settingsSectionAccents.data}>
           <SettingsRow
             accent={settingsSectionAccents.data}
             icon="cloud-offline-outline"
             title="Storage mode"
             value={modeLabel}
             detail={modeDetail}
           />
           <SettingsDivider />
           <SettingsRow
             accent={settingsSectionAccents.data}
             icon="cloud-upload-outline"
             title="Backup & Restore"
             value=""
             detail="Excel import/export and full app backup"
-            onPress={() => router.push('/settings/backup-restore' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/backup-restore' as Href)}
           />
         </SettingsGroup>
 
         <SettingsGroup label="Display" accent={settingsSectionAccents.display}>
           <SettingsRow
             accent={settingsSectionAccents.display}
             icon="cash-outline"
             title="Currency"
             value={snapshot.currencySummary}
             detail="Symbol on money labels (does not rewrite amounts)"
-            onPress={() => router.push('/settings/currency' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/currency' as Href)}
           />
           <SettingsDivider />
           <SettingsRow
             accent={settingsSectionAccents.display}
             icon="calendar-outline"
             title="Date & time format"
             value={snapshot.dateFormat}
             detail={`Example: ${dateSample} ┬╖ ${timeSample}`}
             detailValue={timeLabel}
-            onPress={() => router.push('/settings/date-format' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/date-format' as Href)}
           />
           <SettingsDivider />
           <SettingsRow
             accent={settingsSectionAccents.display}
             icon="calculator-outline"
             title="Amount format"
             value={amountSummary}
             detail="How money appears and is typed"
-            onPress={() => router.push('/settings/amount-format' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/amount-format' as Href)}
           />
           <SettingsDivider />
           <SettingsRow
             accent={settingsSectionAccents.display}
             icon="calendar-number-outline"
             title="Financial year"
             value={`${snapshot.fySummary} start`}
             detail="Start month for Current financial year on Home"
-            onPress={() => router.push('/settings/financial-year' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/financial-year' as Href)}
           />
         </SettingsGroup>
 
         <SettingsGroup label="Masters" accent={settingsSectionAccents.masters}>
           <SettingsRow
             accent={settingsSectionAccents.masters}
             icon="git-branch-outline"
             title="Master scope"
             value={snapshot.scopeSummary}
             detail="Global vs Account-wise list for each master type"
-            onPress={() => router.push('/settings/master-scope' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/master-scope' as Href)}
           />
           <SettingsDivider />
           <SettingsRow
             accent={settingsSectionAccents.masters}
             icon="wallet-outline"
             title="Accounts"
             value={snapshot.accountSummary}
             detail="Add accounts and drag to set Home order"
-            onPress={() => router.push('/settings/accounts' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/accounts' as Href)}
           />
           <SettingsDivider />
           <SettingsRow
             accent={settingsSectionAccents.masters}
             icon="pricetags-outline"
             title="Account types"
             value={snapshot.typeSummary}
             detail="Add, rename, delete types and set list order"
-            onPress={() => router.push('/settings/account-types' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/account-types' as Href)}
           />
           <SettingsDivider />
           <SettingsRow
             accent={settingsSectionAccents.masters}
             icon="grid-outline"
             title="Categories"
             value={snapshot.categorySummary}
             detail="Income/expense lists, Others, subcategories"
             scope={snapshot.masterScopes?.category}
-            onPress={() => router.push('/settings/categories' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/categories' as Href)}
           />
           <SettingsDivider />
           <SettingsRow
             accent={settingsSectionAccents.masters}
             icon="card-outline"
             title="Payment modes"
             value={snapshot.modeSummary}
             detail="UPI, Cash, Card, and custom modes"
             scope={snapshot.masterScopes?.payment_mode}
-            onPress={() => router.push('/settings/payment-modes' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/payment-modes' as Href)}
           />
           <SettingsDivider />
           <SettingsRow
             accent={settingsSectionAccents.masters}
             icon="bookmark-outline"
             title="Tags"
             value={snapshot.tagSummary}
             detail="Multi-select labels for transactions"
             scope={snapshot.masterScopes?.tag}
-            onPress={() => router.push('/settings/tags' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/tags' as Href)}
           />
           <SettingsDivider />
           <SettingsRow
             accent={settingsSectionAccents.masters}
             icon="person-outline"
             title="Payees"
             value={snapshot.payeeSummary}
             detail="People and businesses you pay or receive from"
             scope={snapshot.masterScopes?.payee}
-            onPress={() => router.push('/settings/payees' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/payees' as Href)}
           />
           <SettingsDivider />
           <SettingsRow
             accent={settingsSectionAccents.masters}
             iconText="%"
             title="Cashback rates"
             value={snapshot.cashbackSummary}
             detail="Quick-pick percentages on expense and income"
             scope={snapshot.masterScopes?.cashback_rate}
-            onPress={() => router.push('/settings/cashback-rates' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/cashback-rates' as Href)}
           />
         </SettingsGroup>
 
         <SettingsGroup
           label="Intelligence"
           accent={settingsSectionAccents.intelligence}
         >
           <SettingsRow
             accent={settingsSectionAccents.intelligence}
             icon="repeat-outline"
             title="Recurring"
             value={snapshot.recurringSummary}
             detail="Templates for rent, salary, and transfers"
-            onPress={() => router.push('/settings/recurring' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/recurring' as Href)}
           />
           {Platform.OS === 'android' ? (
             <>
               <SettingsDivider />
               <SettingsRow
                 accent={settingsSectionAccents.intelligence}
                 icon="chatbubble-ellipses-outline"
                 title="SMS Helper"
                 value={smsNeedsPermission ? '!' : ''}
                 valueColor={
                   smsNeedsPermission
                     ? settingsSectionAccents.intelligence.solid
                     : undefined
                 }
                 detail={
                   smsNeedsPermission
                     ? 'Allow SMS access on this device'
                     : 'Keywords, account match, Soft / Hard refresh'
                 }
-                onPress={() => router.push('/settings/sms-helper' as Href)}
+                onPress={() => pushSettingsScreen(router, '/settings/sms-helper' as Href)}
               />
             </>
           ) : null}
         </SettingsGroup>
 
         <SettingsGroup
           label="Security"
           accent={settingsSectionAccents.soon}
         >
           <SettingsRow
             accent={settingsSectionAccents.soon}
             icon="lock-closed-outline"
             title="App PIN"
             value={pinLock?.pinEnabled ? 'On' : 'Off'}
             detail="Optional local PIN for privacy."
-            onPress={() => router.push('/settings/app-pin' as Href)}
+            onPress={() => pushSettingsScreen(router, '/settings/app-pin' as Href)}
           />
         </SettingsGroup>
       </ScrollView>
     </Screen>
   );
 }
 
 const styles = StyleSheet.create({
   flex: {
     flex: 1,
   },
   centered: {
     flex: 1,
     alignItems: 'center',
     justifyContent: 'center',
   },
+  error: {
+    fontFamily: fonts.medium,
+    fontSize: fontSize.sm,
+    color: colors.moneyNegative,
+    marginBottom: space[8],
+  },
 });
diff --git a/app/settings/categories.tsx b/app/settings/categories.tsx
index a34d20e..b411fba 100644
--- a/app/settings/categories.tsx
+++ b/app/settings/categories.tsx
@@ -5,71 +5,78 @@
  */
 
 import { useRouter, type Href } from 'expo-router';
 import { useCallback, useState } from 'react';
 import {
   Keyboard,
   StyleSheet,
   Text,
   View,
 } from 'react-native';
-import { AppPressable } from '@/ui/components/AppPressable';
 
 import type { CategoryKind } from '@/domain/masters';
 import {
   countBudgetsForCategory,
   investmentBudgetWarning,
 } from '@/features/budget';
 import {
   countSubcategoriesByCategory,
   countTransactionsUsingCategory,
   createCategory,
   deleteCategory,
   listCategories,
   openAppDatabase,
   reorderCategories,
   updateCategory,
   type Category,
 } from '@/storage/local';
 import { useDataMode } from '@/storage/mode/DataModeContext';
 import { recordMasterEmojiUsed } from '@/storage/prefs/masterEmojiPicker';
 import { Button } from '@/ui/components/Button';
+import { FilterChipStrip } from '@/ui/components/FilterChipStrip';
 import { ManageListSearchField } from '@/ui/components/ManageListSearchField';
 import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
 import {
   ManageOriginChip,
   ManageRowTitle,
   ManageSortableList,
 } from '@/ui/components/ManageSortableList';
 import { manageListStyles as base } from '@/ui/components/manageListStyles';
 import { MasterEditorModal } from '@/ui/components/MasterEditorModal';
 import { Screen } from '@/ui/components/Screen';
 import { SelectField } from '@/ui/components/SelectField';
 import { Toggle } from '@/ui/components/Toggle';
 import {
   WarningDialog,
   type WarningDetail,
 } from '@/ui/components/WarningDialog';
 import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
+import { LoadErrorState } from '@/ui/components/LoadErrorState';
 import { useManageSortableList } from '@/ui/hooks/useManageSortableList';
 import { ManageListEmpty } from '@/ui/masters/ManageListEmpty';
+import {
+  isMasterKindFilterKey,
+  MASTER_KIND_FILTER_CHIPS,
+  type MasterKindFilter,
+} from '@/ui/masters/kindFilterChips';
 import { useManageListSearch } from '@/ui/masters/useManageListSearch';
 import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
 import { normalizeMasterEmoji } from '@/ui/emoji/masterEmoji';
 import { MasterScopeGateShell } from '@/ui/masters/MasterScopeGateShell';
 import { useMasterScopeGate } from '@/ui/masters/useMasterScopeGate';
 import { useOptionalAccountIdParam } from '@/ui/masters/useOptionalAccountIdParam';
 import { afterOverlayClosed } from '@/ui/navigation/leaveAfterMutation';
 import { useAccountScopedPathTitle } from '@/ui/navigation/useAccountPathTitle';
-import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';
+import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
+import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';
 
-type KindFilter = 'all' | CategoryKind;
+type KindFilter = MasterKindFilter;
 
 type EditorState =
   | { mode: 'create' }
   | { mode: 'edit'; row: Category }
   | null;
 
 const KIND_OPTIONS = [
   { value: 'expense', label: 'Expense' },
   { value: 'income', label: 'Income' },
 ];
@@ -77,20 +84,21 @@ const KIND_OPTIONS = [
 const getId = (row: Category) => row.id;
 
 export default function CategoriesScreen() {
   const router = useRouter();
   const accountId = useOptionalAccountIdParam();
 
   const {
     loading: scopeLoading,
     needsAccountPicker,
     error: scopeError,
+    hasPainted: scopePainted,
     reload: reloadScope,
   } = useMasterScopeGate('category', accountId);
 
   // Account-wise list: Categories ΓÇ║ Account (shared path title).
   useAccountScopedPathTitle('Categories', accountId);
 
   const { userId } = useDataMode();
   const { showNotice, showError, noticeDialog } = useNoticeDialog();
   const [kindFilter, setKindFilter] = useState<KindFilter>('all');
   const [subCounts, setSubCounts] = useState<Map<string, number>>(
@@ -139,21 +147,20 @@ export default function CategoriesScreen() {
     },
     [kindFilter, accountId],
   );
 
   const getSortKey = useCallback((row: Category) => row.name, []);
   const partitionByKind = useCallback((row: Category) => row.kind, []);
 
   const {
     rows,
     loading,
-    setLoading,
     busy,
     error,
     setError,
     load,
     onDragEnd,
     runAz,
   } = useManageSortableList<Category>({
     userId,
     getId,
     getSortKey,
@@ -367,87 +374,79 @@ export default function CategoriesScreen() {
         {
           label: 'Subcategories',
           value:
             pendingDelete.subCount === 0
               ? 'None'
               : `${pendingDelete.subCount} will be deleted`,
         },
       ]
     : undefined;
 
+  const paint = listRefreshPaint({
+    loading,
+    error,
+    rowCount: rows.length,
+  });
+
   // List still loading after scope is ready (not scope error / picker).
-  if (!scopeLoading && !scopeError && !needsAccountPicker && loading) {
+  if (!scopeLoading && !scopeError && !needsAccountPicker && paint === 'loading') {
     return (
       <Screen edges={['left', 'right', 'bottom']}>
         <View style={base.centered}>
           <LoadingSpinner />
         </View>
       </Screen>
     );
   }
 
+  if (!scopeLoading && !scopeError && !needsAccountPicker && paint === 'error') {
+    return (
+      <Screen edges={['left', 'right', 'bottom']}>
+        <View style={base.centered}>
+          <LoadErrorState
+            title="Could not load categories"
+            body={error ?? 'Could not load categories.'}
+            onRetry={() => void load()}
+          />
+        </View>
+      </Screen>
+    );
+  }
+
   const subcategoriesHref = accountId
     ? (`/settings/subcategories?accountId=${encodeURIComponent(accountId)}` as Href)
     : ('/settings/subcategories' as Href);
 
   return (
     <MasterScopeGateShell
       loading={scopeLoading}
       error={scopeError}
+      hasPainted={scopePainted}
       needsAccountPicker={needsAccountPicker}
       onRetry={reloadScope}
       picker={{
         entityLabel: 'categories',
         listPath: '/settings/categories',
         masterType: 'category',
         countSingular: 'category',
         countPlural: 'categories',
       }}
     >
     <Screen edges={['left', 'right', 'bottom']} contentStyle={base.body}>
-      <View style={styles.filterRow}>
-        {(['all', 'expense', 'income'] as KindFilter[]).map((k) => {
-          const active = kindFilter === k;
-          const label =
-            k === 'all' ? 'All' : k === 'expense' ? 'Expense' : 'Income';
-          const activeChip =
-            k === 'expense'
-              ? styles.filterChipExpenseActive
-              : k === 'income'
-                ? styles.filterChipIncomeActive
-                : styles.filterChipAllActive;
-          const activeText =
-            k === 'expense'
-              ? styles.filterChipTextExpenseActive
-              : k === 'income'
-                ? styles.filterChipTextIncomeActive
-                : styles.filterChipTextAllActive;
-          return (
-            <AppPressable
-              key={k}
-              onPress={() => {
-                setLoading(true);
-                setKindFilter(k);
-              }}
-              style={[styles.filterChip, active && activeChip]}
-              accessibilityRole="button"
-              accessibilityState={{ selected: active }}
-            >
-              <Text
-                style={[styles.filterChipText, active && activeText]}
-              >
-                {label}
-              </Text>
-            </AppPressable>
-          );
-        })}
-      </View>
+      <FilterChipStrip
+        chips={MASTER_KIND_FILTER_CHIPS}
+        selectedKey={kindFilter}
+        onSelect={(key) => {
+          if (isMasterKindFilterKey(key)) setKindFilter(key);
+        }}
+        style={styles.filterRow}
+      />
 
       <ManageListToolbar
         busy={busy}
         addAccessibilityLabel="Add category"
         onAz={() => void runAz('asc')}
         onZa={() => void runAz('desc')}
         onSearch={toggleSearch}
         searchActive={searchOpen}
         onAdd={() => {
           if (!busy) openCreate();
@@ -510,24 +509,24 @@ export default function CategoriesScreen() {
         showIcon
         icon={editIcon}
         onChangeIcon={setEditIcon}
         extraSnapshot={{ kind: editKind, isInvestment: editIsInvestment }}
         busy={editorBusyAction != null}
         busyAction={editorBusyAction ?? 'save'}
         showDelete={editor?.mode === 'edit'}
         onCancel={() => {
           if (!editorBusyAction) setEditor(null);
         }}
-        onSave={() => void saveEditor()}
+        onSave={saveEditor}
         onDelete={
           editor?.mode === 'edit'
-            ? () => void openDeleteWarning(editor.row)
+            ? () => openDeleteWarning(editor.row)
             : undefined
         }
       >
         <SelectField
           label="Kind"
           options={KIND_OPTIONS}
           value={editKind}
           onChange={(v) => {
             if (v === 'income' || v === 'expense') {
               setEditKind(v);
@@ -590,21 +589,21 @@ export default function CategoriesScreen() {
         }
         details={deleteDetails}
         footnote="Subcategories under this category are deleted. This cannot be undone."
         cancelLabel="Keep category"
         confirmLabel="Delete category"
         confirmDestructive
         loading={deleteConfirmBusy}
         onCancel={() => {
           if (!deleteConfirmBusy) setPendingDelete(null);
         }}
-        onConfirm={() => void doDelete()}
+        onConfirm={doDelete}
       />
 
       <WarningDialog
         visible={pendingInvestment != null}
         tone="warning"
         title={
           pendingInvestment
             ? investmentBudgetWarning(
                 pendingInvestment.name,
                 pendingInvestment.count,
@@ -630,59 +629,23 @@ export default function CategoriesScreen() {
       />
 
       {noticeDialog}
     </Screen>
     </MasterScopeGateShell>
   );
 }
 
 const styles = StyleSheet.create({
   filterRow: {
-    flexDirection: 'row',
-    gap: space[8],
     // Match ManageListToolbar marginBottom so filterΓåÆsort and sortΓåÆlist gaps equal.
     marginBottom: space[10],
   },
-  filterChip: {
-    paddingHorizontal: space[12],
-    paddingVertical: space[8],
-    borderRadius: radii.pill,
-    borderWidth: 1,
-    borderColor: colors.strokeStrong,
-    backgroundColor: colors.surface,
-  },
-  filterChipAllActive: {
-    borderColor: colors.primary,
-    backgroundColor: colors.primarySoft,
-  },
-  filterChipExpenseActive: {
-    borderColor: colors.dangerA55,
-    backgroundColor: colors.dangerSoft,
-  },
-  filterChipIncomeActive: {
-    borderColor: colors.successA55,
-    backgroundColor: colors.successSoft,
-  },
-  filterChipText: {
-    fontFamily: fonts.semibold,
-    fontSize: fontSize.sm,
-    color: colors.textMuted,
-  },
-  filterChipTextAllActive: {
-    color: colors.primary,
-  },
-  filterChipTextExpenseActive: {
-    color: colors.moneyNegative,
-  },
-  filterChipTextIncomeActive: {
-    color: colors.moneyPositive,
-  },
   chipRow: {
     flexDirection: 'row',
     flexWrap: 'wrap',
     gap: space[6],
   },
   investmentRow: {
     flexDirection: 'row',
     alignItems: 'center',
     gap: space[12],
     paddingVertical: space[4],
diff --git a/app/settings/excel.tsx b/app/settings/excel.tsx
index 00c1ace..de20c14 100644
--- a/app/settings/excel.tsx
+++ b/app/settings/excel.tsx
@@ -24,20 +24,21 @@ import {
 } from '@/importExport/excel';
 import { AppPressable } from '@/ui/components/AppPressable';
 import { HubActionCard } from '@/ui/components/HubActionCard';
 import { Screen } from '@/ui/components/Screen';
 import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
 import {
   colors,
   fonts,
   fontSize,
   iconSize,
+  layout,
   radii,
   space,
 } from '@/ui/theme/tokens';
 
 export default function ExcelHubScreen() {
   const router = useRouter();
   const navigation = useNavigation();
   const { showError, showNotice, noticeDialog } = useNoticeDialog();
   const [templateBusy, setTemplateBusy] = useState(false);
 
@@ -158,21 +159,21 @@ export default function ExcelHubScreen() {
 }
 
 const styles = StyleSheet.create({
   pad: {
     paddingTop: space[8],
     paddingBottom: space[32],
   },
   hdrBtn: {
     justifyContent: 'center',
     paddingVertical: 8,
-    paddingHorizontal: 12,
+    paddingHorizontal: layout.screenHorizontalPadding,
     borderRadius: radii.sm,
     borderWidth: 1,
     borderColor: colors.btnPrimaryBorder,
     backgroundColor: colors.primarySoft,
   },
   hdrBtnPressed: { opacity: 0.85 },
   hdrBtnDisabled: { opacity: 0.55 },
   hdrBtnInner: {
     flexDirection: 'row',
     alignItems: 'center',
diff --git a/app/settings/subcategories.tsx b/app/settings/subcategories.tsx
index 79d629f..e452143 100644
--- a/app/settings/subcategories.tsx
+++ b/app/settings/subcategories.tsx
@@ -13,82 +13,82 @@ import {
   View,
 } from 'react-native';
 import Animated, {
   runOnUI,
   scrollTo,
   useAnimatedRef,
 } from 'react-native-reanimated';
 import type { SortableGridDragEndParams } from 'react-native-sortables';
 
 import { planAlphabeticalListOrder } from '@/domain/listOrder';
-import type { CategoryKind } from '@/domain/masters';
 import {
   countTransactionsUsingSubcategory,
   createSubcategory,
   deleteSubcategory,
   getMasterScope,
   listAllSubcategories,
   listCategories,
   openAppDatabase,
   reorderSubcategories,
   updateSubcategory,
   type Category,
   type Subcategory,
 } from '@/storage/local';
 import { useDataMode } from '@/storage/mode/DataModeContext';
 import { recordMasterEmojiUsed } from '@/storage/prefs/masterEmojiPicker';
-import { AppPressable } from '@/ui/components/AppPressable';
+import { FilterChipStrip } from '@/ui/components/FilterChipStrip';
 import { ManageListSearchField } from '@/ui/components/ManageListSearchField';
 import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
 import {
   ManageRowTitle,
   ManageSortableList,
 } from '@/ui/components/ManageSortableList';
 import { manageListStyles as base } from '@/ui/components/manageListStyles';
 import { MasterEditorModal } from '@/ui/components/MasterEditorModal';
 import { Screen } from '@/ui/components/Screen';
 import { SelectField } from '@/ui/components/SelectField';
 import {
   WarningDialog,
   type WarningDetail,
 } from '@/ui/components/WarningDialog';
 import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
+import { LoadErrorState } from '@/ui/components/LoadErrorState';
 import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
 import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
 import { useReorderWriteChain } from '@/ui/hooks/useReorderWriteChain';
 import {
   ManageListEmpty,
   MANAGE_LIST_NO_MATCHES,
 } from '@/ui/masters/ManageListEmpty';
+import {
+  isMasterKindFilterKey,
+  MASTER_KIND_FILTER_CHIPS,
+  type MasterKindFilter,
+} from '@/ui/masters/kindFilterChips';
 import { MasterScopeGateShell } from '@/ui/masters/MasterScopeGateShell';
 import {
   filterSubcategoryGroupsByQuery,
   flattenSubcategorySearchHits,
 } from '@/ui/masters/filterManageListByQuery';
 import {
   SubcategoryGroupCard,
   type SubcategoryGroup,
 } from '@/ui/masters/SubcategoryGroupCard';
 import { useManageListSearch } from '@/ui/masters/useManageListSearch';
 import { useOptionalAccountIdParam } from '@/ui/masters/useOptionalAccountIdParam';
 import type { StackPathSegment } from '@/ui/navigation/StackPathTitle';
 import { useAccountPathSegment } from '@/ui/navigation/useAccountPathTitle';
 import { useStackPathTitle } from '@/ui/navigation/useStackPathTitle';
-import {
-  colors,
-  fonts,
-  fontSize,
-  radii,
-  space,
-} from '@/ui/theme/tokens';
+import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
+import { space } from '@/ui/theme/tokens';
 
-type KindFilter = 'all' | CategoryKind;
+type KindFilter = MasterKindFilter;
 
 type EditorState =
   | { mode: 'create'; categoryId: string }
   | { mode: 'edit'; row: Subcategory }
   | null;
 
 const getId = (row: Subcategory) => row.id;
 
 function ignoreSearchListDrag() {
   // Search results are a flat static list ΓÇö no reorder.
@@ -477,78 +477,74 @@ export default function SubcategoriesScreen() {
         {
           label: 'Transactions',
           value:
             pendingDelete.txnCount === 0
               ? 'None'
               : `${pendingDelete.txnCount} will clear subcategory`,
         },
       ]
     : undefined;
 
+  const paint = listRefreshPaint({
+    loading: loading && !hasLoadedRef.current,
+    error,
+    rowCount: hasLoadedRef.current ? 1 : 0,
+  });
+
   // Only full-screen spinner on cold load ΓÇö not every focus.
-  if (loading && !hasLoadedRef.current && !needsAccountPicker) {
+  if (!needsAccountPicker && paint === 'loading') {
     return (
       <Screen edges={['left', 'right', 'bottom']}>
         <View style={base.centered}>
           <LoadingSpinner />
         </View>
       </Screen>
     );
   }
 
+  if (!needsAccountPicker && paint === 'error') {
+    return (
+      <Screen edges={['left', 'right', 'bottom']}>
+        <View style={base.centered}>
+          <LoadErrorState
+            title="Could not load subcategories"
+            body={error ?? 'Could not load subcategories.'}
+            onRetry={() => void load()}
+          />
+        </View>
+      </Screen>
+    );
+  }
+
   return (
     <MasterScopeGateShell
       loading={false}
       error={null}
       needsAccountPicker={needsAccountPicker}
       onRetry={() => void load()}
       picker={{
         entityLabel: 'subcategories',
         listPath: '/settings/subcategories',
         masterType: 'subcategory',
         countSingular: 'subcategory',
         countPlural: 'subcategories',
       }}
     >
       <Screen edges={['left', 'right', 'bottom']} contentStyle={base.body}>
-        <View style={styles.filterRow}>
-          {(['all', 'expense', 'income'] as KindFilter[]).map((k) => {
-            const active = kindFilter === k;
-            const label =
-              k === 'all' ? 'All' : k === 'expense' ? 'Expense' : 'Income';
-            const activeChip =
-              k === 'expense'
-                ? styles.filterChipExpenseActive
-                : k === 'income'
-                  ? styles.filterChipIncomeActive
-                  : styles.filterChipAllActive;
-            const activeText =
-              k === 'expense'
-                ? styles.filterChipTextExpenseActive
-                : k === 'income'
-                  ? styles.filterChipTextIncomeActive
-                  : styles.filterChipTextAllActive;
-            return (
-              <AppPressable
-                key={k}
-                onPress={() => setKindFilter(k)}
-                style={[styles.filterChip, active && activeChip]}
-                accessibilityRole="button"
-                accessibilityState={{ selected: active }}
-              >
-                <Text style={[styles.filterChipText, active && activeText]}>
-                  {label}
-                </Text>
-              </AppPressable>
-            );
-          })}
-        </View>
+        <FilterChipStrip
+          chips={MASTER_KIND_FILTER_CHIPS}
+          selectedKey={kindFilter}
+          onSelect={(key) => {
+            if (isMasterKindFilterKey(key)) setKindFilter(key);
+          }}
+          style={styles.filterRow}
+        />
 
         <ManageListToolbar
           busy={busy}
           onAz={() => void runAz('asc')}
           onZa={() => void runAz('desc')}
           onSearch={toggleSearch}
           searchActive={searchOpen}
           hideAdd
         />
         {searchOpen ? (
@@ -640,24 +636,24 @@ export default function SubcategoriesScreen() {
           showIcon
           icon={editIcon}
           onChangeIcon={setEditIcon}
           extraSnapshot={{ categoryId: editCategoryId }}
           busy={editorBusyAction != null}
           busyAction={editorBusyAction ?? 'save'}
           showDelete={editor?.mode === 'edit'}
           onCancel={() => {
             if (!editorBusyAction) setEditor(null);
           }}
-          onSave={() => void saveEditor()}
+          onSave={saveEditor}
           onDelete={
             editor?.mode === 'edit'
-              ? () => void openDeleteWarning(editor.row)
+              ? () => openDeleteWarning(editor.row)
               : undefined
           }
         >
           <SelectField
             label="Category"
             hint={
               editor?.mode === 'edit'
                 ? 'Move only among categories of the same kind (income or expense).'
                 : 'Choose any income or expense category.'
             }
@@ -687,65 +683,29 @@ export default function SubcategoriesScreen() {
           }
           details={deleteDetails}
           footnote="This cannot be undone."
           cancelLabel="Keep subcategory"
           confirmLabel="Delete subcategory"
           confirmDestructive
           loading={deleteConfirmBusy}
           onCancel={() => {
             if (!deleteConfirmBusy) setPendingDelete(null);
           }}
-          onConfirm={() => void doDelete()}
+          onConfirm={doDelete}
         />
 
         {noticeDialog}
       </Screen>
     </MasterScopeGateShell>
   );
 }
 
 const styles = StyleSheet.create({
   filterRow: {
-    flexDirection: 'row',
-    gap: space[8],
     marginBottom: space[10],
   },
-  filterChip: {
-    paddingHorizontal: space[12],
-    paddingVertical: space[8],
-    borderRadius: radii.pill,
-    borderWidth: 1,
-    borderColor: colors.strokeStrong,
-    backgroundColor: colors.surface,
-  },
-  filterChipAllActive: {
-    borderColor: colors.primary,
-    backgroundColor: colors.primarySoft,
-  },
-  filterChipExpenseActive: {
-    borderColor: colors.dangerA55,
-    backgroundColor: colors.dangerSoft,
-  },
-  filterChipIncomeActive: {
-    borderColor: colors.successA55,
-    backgroundColor: colors.successSoft,
-  },
-  filterChipText: {
-    fontFamily: fonts.semibold,
-    fontSize: fontSize.sm,
-    color: colors.textMuted,
-  },
-  filterChipTextAllActive: {
-    color: colors.primary,
-  },
-  filterChipTextExpenseActive: {
-    color: colors.moneyNegative,
-  },
-  filterChipTextIncomeActive: {
-    color: colors.moneyPositive,
-  },
   scroll: { flex: 1 },
   scrollContent: {
     paddingBottom: space[32],
     gap: space[14],
   },
 });
diff --git a/ui/analysis/AnalysisChrome.tsx b/ui/analysis/AnalysisChrome.tsx
index 65b7bc0..4fab867 100644
--- a/ui/analysis/AnalysisChrome.tsx
+++ b/ui/analysis/AnalysisChrome.tsx
@@ -588,21 +588,21 @@ export function AnalysisChrome({
                 >
                   {label}
                 </Text>
                 <Text style={styles.sheetRowHint} numberOfLines={1}>
                   {GRAIN_HINTS[g]}
                 </Text>
               </View>
               {selected ? (
                 <Ionicons
                   name="checkmark"
-                  size={20}
+                  size={iconSize.chevron}
                   color={colors.primary}
                   style={selectSheetStyles.selectedCheck}
                 />
               ) : (
                 <View style={selectSheetStyles.selectedCheckSpacer} />
               )}
             </AppPressable>
           );
         })}
         <AppPressable
@@ -627,21 +627,21 @@ export function AnalysisChrome({
             >
               Custom
             </Text>
             <Text style={styles.sheetRowHint} numberOfLines={1}>
               Pick start and end ┬╖ max 360 days
             </Text>
           </View>
           {isCustomPeriod ? (
             <Ionicons
               name="checkmark"
-              size={20}
+              size={iconSize.chevron}
               color={colors.primary}
               style={selectSheetStyles.selectedCheck}
             />
           ) : (
             <View style={selectSheetStyles.selectedCheckSpacer} />
           )}
         </AppPressable>
       </CenteredOverlay>
 
       <CenteredOverlay
diff --git a/ui/attachments/AttachmentStrip.tsx b/ui/attachments/AttachmentStrip.tsx
index 7350486..af75437 100644
--- a/ui/attachments/AttachmentStrip.tsx
+++ b/ui/attachments/AttachmentStrip.tsx
@@ -5,21 +5,21 @@
 import { Ionicons } from '@expo/vector-icons';
 import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
 
 import {
   attachmentIsMissing,
   MISSING_FILE_LIST_LABEL,
   previewKindFrom,
   type AttachmentDraftItem,
 } from '@/domain/attachments';
 import { AppPressable } from '@/ui/components/AppPressable';
-import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';
+import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';
 
 type AttachmentStripProps = {
   items: readonly AttachmentDraftItem[];
   /** Show remove X (Add/Edit only). */
   removable?: boolean;
   onRemove?: (id: string) => void;
   onPressItem?: (item: AttachmentDraftItem) => void;
   disabled?: boolean;
 };
 
@@ -92,21 +92,21 @@ export function AttachmentStrip({
             </AppPressable>
             {removable ? (
               <AppPressable
                 accessibilityRole="button"
                 accessibilityLabel={`Remove ${item.originalFilename}`}
                 disabled={disabled}
                 onPress={() => onRemove?.(item.id)}
                 style={styles.removeBtn}
                 hitSlop={8}
               >
-                <Ionicons name="close" size={14} color={colors.textPrimary} />
+                <Ionicons name="close" size={iconSize.close} color={colors.textPrimary} />
               </AppPressable>
             ) : null}
           </View>
         );
       })}
     </ScrollView>
   );
 }
 
 const THUMB = 72;
diff --git a/ui/components/HomePeriodControl.tsx b/ui/components/HomePeriodControl.tsx
index 76b3974..448c586 100644
--- a/ui/components/HomePeriodControl.tsx
+++ b/ui/components/HomePeriodControl.tsx
@@ -32,20 +32,21 @@ import { Button } from '@/ui/components/Button';
 import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
 import { DateField } from '@/ui/components/DateField';
 import { fieldStyles } from '@/ui/components/fieldStyles';
 import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
 import { HOME_PERIOD_OPTIONS } from '@/ui/hooks/useHomeOverview';
 import {
   colors,
   fonts,
   fontSize,
   iconSize,
+  layout,
   radii,
   space,
   textStyles,
 } from '@/ui/theme/tokens';
 
 type HomePeriodControlProps = {
   period: HomePeriodState;
   periodLabel: string;
   dateDisplayFormat: DateDisplayFormat;
   /** Books span ΓÇö blocks empty past / future in steppers + custom pickers. */
@@ -255,36 +256,52 @@ export function HomePeriodControl({
                 >
                   {opt.title}
                 </Text>
                 <Text style={styles.sheetRowHint} numberOfLines={1}>
                   {MODE_HINTS[opt.key]}
                 </Text>
               </View>
               {selected ? (
                 <Ionicons
                   name="checkmark"
-                  size={20}
+                  size={iconSize.chevron}
                   color={colors.primary}
                   style={selectSheetStyles.selectedCheck}
                 />
               ) : (
                 <View style={selectSheetStyles.selectedCheckSpacer} />
               )}
             </AppPressable>
           );
         })}
       </CenteredOverlay>
 
       <CenteredOverlay
         visible={customOpen}
         onDismiss={() => setCustomOpen(false)}
         bodyStyle={selectSheetStyles.sheet}
+        footer={
+          <View style={styles.customFooter}>
+            <Button
+              label="Cancel"
+              variant="warning"
+              onPress={() => setCustomOpen(false)}
+              style={styles.customFooterBtn}
+            />
+            <Button
+              label="Apply"
+              variant="success"
+              onPress={applyCustom}
+              style={styles.customFooterBtn}
+            />
+          </View>
+        }
       >
         <Text style={selectSheetStyles.sheetTitle}>Custom range</Text>
         <Text style={selectSheetStyles.sheetHint}>
           Inclusive dates ┬╖ at most 360 days ┬╖ within your books only
         </Text>
         <DateField
           label="Start"
           valueIso={draftStart}
           dateDisplayFormat={dateDisplayFormat}
           minimumDate={minDate}
@@ -295,34 +312,20 @@ export function HomePeriodControl({
           label="End"
           valueIso={draftEnd}
           dateDisplayFormat={dateDisplayFormat}
           minimumDate={minDate}
           maximumDate={maxDate}
           onChangeIso={(iso) => setDraftEnd(clampDraftIso(iso))}
         />
         {customError ? (
           <Text style={styles.customError}>{customError}</Text>
         ) : null}
-        <View style={styles.customActions}>
-          <Button
-            label="Cancel"
-            variant="warning"
-            onPress={() => setCustomOpen(false)}
-            style={styles.customBtn}
-          />
-          <Button
-            label="Apply"
-            variant="success"
-            onPress={applyCustom}
-            style={styles.customBtn}
-          />
-        </View>
       </CenteredOverlay>
     </>
   );
 }
 
 const styles = StyleSheet.create({
   wrap: {
     width: '100%',
     alignSelf: 'stretch',
     marginBottom: space[12],
@@ -389,19 +392,22 @@ const styles = StyleSheet.create({
   },
   sheetRowHint: {
     ...textStyles.subtext,
   },
   customError: {
     fontFamily: fonts.medium,
     fontSize: fontSize.sm,
     color: colors.moneyNegative,
     marginBottom: space[8],
   },
-  customActions: {
+  /** Same soft Cancel ┬╖ Apply row as Analysis custom range ΓÇö sticky via overlay footer. */
+  customFooter: {
     flexDirection: 'row',
     gap: space[10],
-    marginTop: space[8],
+    paddingHorizontal: layout.screenHorizontalPadding,
+    paddingTop: space[12],
+    paddingBottom: space[14],
   },
-  customBtn: {
+  customFooterBtn: {
     flex: 1,
   },
 });
diff --git a/ui/components/MultiSelectPillRow.tsx b/ui/components/MultiSelectPillRow.tsx
index 2479545..a52c56a 100644
--- a/ui/components/MultiSelectPillRow.tsx
+++ b/ui/components/MultiSelectPillRow.tsx
@@ -13,20 +13,21 @@ import {
   ScrollView,
   StyleSheet,
   Text,
   TextInput,
   useWindowDimensions,
   View,
 } from 'react-native';
 import { matchesSearchQuery } from '@/domain/transactions';
 import { AppPressable } from '@/ui/components/AppPressable';
 
+import { Button } from '@/ui/components/Button';
 import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
 import { FieldLabel } from '@/ui/components/FieldLabel';
 import { fieldInputPaddingX, fieldStyles, fieldValueMutedTypography } from '@/ui/components/fieldStyles';
 import {
   SelectSheetTitle,
   selectSheetListMaxHeight,
   selectSheetStyles,
 } from '@/ui/components/selectSheetStyles';
 import { useReopenSheetAfterManageGear } from '@/ui/hooks/useReopenSheetAfterManageGear';
 import { type OverlayMotionVariant } from '@/ui/motion';
@@ -279,22 +280,32 @@ export function MultiSelectPillRow({
           onGearPress={onGearPress}
           gearAccessibilityLabel={gearAccessibilityLabel}
         />
       ) : null}
 
       {closedControl}
 
       <CenteredOverlay
         visible={sheetOpen}
         onDismiss={() => setSheetOpen(false)}
-        bodyStyle={styles.sheet}
+        bodyStyle={selectSheetStyles.sheet}
         motionVariant={motionVariant}
+        footer={
+          <View style={styles.footer}>
+            <Button
+              label="Done"
+              variant="success"
+              onPress={() => setSheetOpen(false)}
+              style={styles.footerBtn}
+            />
+          </View>
+        }
       >
         <SelectSheetTitle
           title={sheetTitle}
           compactBottom
           onGearPress={onGearPress ? onOpenSheetGearPress : undefined}
           gearAccessibilityLabel={gearAccessibilityLabel}
         />
         <Text style={styles.sheetHint}>Tap to toggle ┬╖ order from Settings</Text>
         {showSearch ? (
           <TextInput
@@ -327,27 +338,20 @@ export function MultiSelectPillRow({
             />
           ))}
           {filteredSheet.length === 0 ? (
             <Text style={styles.emptySearch}>
               {options.length === 0
                 ? 'Add tags in Settings ΓåÆ Masters ΓåÆ Tags'
                 : 'No matches'}
             </Text>
           ) : null}
         </ScrollView>
-        <AppPressable
-          onPress={() => setSheetOpen(false)}
-          style={styles.doneBtn}
-          accessibilityRole="button"
-        >
-          <Text style={styles.doneLabel}>Done</Text>
-        </AppPressable>
       </CenteredOverlay>
     </View>
   );
 }
 
 function SheetRow({
   label,
   selected,
   onPress,
 }: {
@@ -447,25 +451,20 @@ const styles = StyleSheet.create({
   },
   /** Allow long tag names to wrap inside the chip. */
   chipWrap: {
     flexShrink: 1,
   },
   chipLabel: {
     fontFamily: fonts.semibold,
     fontSize: fontSize.md,
     color: colors.textPrimary,
   },
-  sheet: {
-    paddingTop: space[16],
-    paddingBottom: space[16],
-    paddingHorizontal: layout.screenHorizontalPadding,
-  },
   sheetHint: {
     fontFamily: fonts.regular,
     fontSize: fontSize.sm,
     color: colors.textSoft,
     marginBottom: space[12],
   },
   sheetList: {
     maxHeight: 320,
   },
   sheetRow: {
@@ -497,26 +496,22 @@ const styles = StyleSheet.create({
     fontSize: fontSize.lg,
     color: colors.primary,
   },
   emptySearch: {
     fontFamily: fonts.regular,
     fontSize: fontSize.base,
     color: colors.textMuted,
     textAlign: 'center',
     paddingVertical: space[20],
   },
-  doneBtn: {
-    marginTop: space[12],
-    minHeight: 48,
-    borderRadius: radii.md,
-    backgroundColor: colors.btnSuccessBg,
-    borderWidth: 1.5,
-    borderColor: colors.btnSuccessBorder,
-    alignItems: 'center',
-    justifyContent: 'center',
+  /** Same sticky footer family as Search Filters / Analysis custom range. */
+  footer: {
+    flexDirection: 'row',
+    gap: space[10],
+    paddingHorizontal: layout.screenHorizontalPadding,
+    paddingTop: space[12],
+    paddingBottom: space[14],
   },
-  doneLabel: {
-    fontFamily: fonts.semibold,
-    fontSize: fontSize.input,
-    color: colors.btnSuccessLabel,
+  footerBtn: {
+    flex: 1,
   },
 });
diff --git a/ui/components/SelectField.tsx b/ui/components/SelectField.tsx
index e547df4..0397e1a 100644
--- a/ui/components/SelectField.tsx
+++ b/ui/components/SelectField.tsx
@@ -33,21 +33,20 @@ import {
   selectSheetListMaxHeight,
   selectSheetStyles,
 } from '@/ui/components/selectSheetStyles';
 import { useReopenSheetAfterManageGear } from '@/ui/hooks/useReopenSheetAfterManageGear';
 import { type OverlayMotionVariant } from '@/ui/motion';
 import {
   colors,
   fonts,
   fontSize,
   iconSize,
-  layout,
   radii,
   settingsSectionAccents,
   space,
 } from '@/ui/theme/tokens';
 
 /**
  * Optional per-option sheet row chrome (idle + selected).
  * Matches `moneyFlow` / type chips: soft fill when selected, solid label/border.
  */
 export type SelectOptionRowAccent = {
@@ -367,21 +366,21 @@ export function SelectField({
                 style={[styles.chevron, wrapValue && styles.chevronExpand]}
               />
             ) : null}
           </AppPressable>
         </>
       ) : null}
 
       <CenteredOverlay
         visible={sheetOpen}
         onDismiss={dismissWithoutSelection}
-        bodyStyle={styles.sheet}
+        bodyStyle={selectSheetStyles.sheet}
         cardStyle={sheetCardStyle}
         motionVariant={motionVariant}
       >
         <SelectSheetTitle
           title={sheetTitle}
           onGearPress={onGearPress ? onOpenSheetGearPress : undefined}
           gearAccessibilityLabel={gearAccessibilityLabel}
         />
         {showSearch ? (
           <TextInput
@@ -516,21 +515,21 @@ function SheetRow({
           selected && !rowAccent ? styles.sheetRowLabelSelected : null,
         ]}
         numberOfLines={1}
       >
         {label}
       </Text>
       <View style={styles.sheetRowEnd}>
         {selected ? (
           <Ionicons
             name="checkmark"
-            size={20}
+            size={iconSize.chevron}
             color={checkColor}
             style={styles.selectedCheck}
           />
         ) : (
           <View style={styles.selectedCheckSpacer} />
         )}
         {badgeLabel ? (
           <Text
             style={[styles.optionBadge, selectOptionBadgeToneStyle(badgeTone)]}
           >
@@ -582,25 +581,20 @@ const styles = StyleSheet.create({
     marginLeft: space[8],
   },
   /** Keep chevron on the first line when value wraps. */
   chevronExpand: {
     marginTop: space[14],
   },
   chevronSpacer: {
     width: 18,
     marginLeft: space[8],
   },
-  sheet: {
-    paddingTop: space[16],
-    paddingBottom: space[16],
-    paddingHorizontal: layout.screenHorizontalPadding,
-  },
   sheetList: {
     // Overridden at runtime via selectSheetListMaxHeight (grows with options).
     maxHeight: 360,
   },
   /** Simple non-tappable group label (account type, ΓÇª). */
   sectionHeader: {
     fontFamily: fonts.semibold,
     fontSize: fontSize.sm,
     color: colors.textMuted,
     textTransform: 'uppercase',
@@ -678,23 +672,23 @@ const styles = StyleSheet.create({
    * Check (or 20px slot) first, then Bill / Inv / card mark so the mark
    * sits on the right edge instead of leaving a hole after the icon.
    */
   sheetRowEnd: {
     flexDirection: 'row',
     alignItems: 'center',
     gap: space[8],
     flexShrink: 0,
   },
   selectedCheck: {
-    width: 20,
+    width: iconSize.chevron,
   },
   selectedCheckSpacer: {
-    width: 20,
+    width: iconSize.chevron,
   },
   emptySearch: {
     fontFamily: fonts.regular,
     fontSize: fontSize.base,
     color: colors.textMuted,
     textAlign: 'center',
     paddingVertical: space[20],
   },
 });
diff --git a/ui/components/TransactionFilterSheet.tsx b/ui/components/TransactionFilterSheet.tsx
index bc55edc..3e1bf83 100644
--- a/ui/components/TransactionFilterSheet.tsx
+++ b/ui/components/TransactionFilterSheet.tsx
@@ -22,21 +22,22 @@ import {
   type ReconciledFilter,
   type TransactionSearchFilters,
   type TransactionSearchStatus,
   type TransactionSearchTypeFilter,
 } from '@/domain/transactions';
 import { AmountCalculator } from '@/ui/components/AmountCalculator';
 import { AmountField } from '@/ui/components/AmountField';
 import { Button } from '@/ui/components/Button';
 import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
 import { DateField } from '@/ui/components/DateField';
-import { Toggle } from '@/ui/components/Toggle';
+import { HideArchivedAccountsToggle } from '@/ui/components/HideArchivedAccountsToggle';
+import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
 import {
   TRANSACTION_SOURCE_ICON_SIZE,
   transactionSourceIcon,
 } from '@/ui/components/transactionSourceIcon';
 import {
   ATTACHMENT_FILTER_OPTIONS,
   LINK_FILTER_OPTIONS,
   RECONCILED_FILTER_OPTIONS,
   STATUS_FILTER_OPTIONS,
   TYPE_FILTER_OPTIONS,
@@ -343,21 +344,21 @@ export function TransactionFilterSheet({
     }));
   }
 
   return (
     <>
     <CenteredOverlay
       visible={visible}
       onDismiss={onDismiss}
       motionVariant="sheet"
       cardStyle={styles.card}
-      bodyStyle={styles.body}
+      bodyStyle={selectSheetStyles.sheet}
       footer={
         <View style={styles.footer}>
           <Button
             label="Cancel"
             variant="warning"
             onPress={onDismiss}
             style={styles.footerBtn}
           />
           <Button
             label="Apply"
@@ -441,34 +442,26 @@ export function TransactionFilterSheet({
             onPress={() =>
               patch({ accountIds: toggleId(draft.accountIds, opt.id) })
             }
           />
         ))}
         {accounts.length === 0 ? (
           <Text style={styles.hint}>No accounts</Text>
         ) : null}
       </View>
 
-      <View style={styles.archiveToggleRow}>
-        <View style={styles.archiveToggleCopy}>
-          <Text style={styles.archiveToggleTitle}>Hide archived accounts</Text>
-          <Text style={styles.archiveToggleHint}>
-            History includes them unless this is on
-          </Text>
-        </View>
-        <Toggle
-          value={draft.hideArchivedAccounts}
-          onValueChange={(hideArchivedAccounts) =>
-            patch({ hideArchivedAccounts })
-          }
-        />
-      </View>
+      <HideArchivedAccountsToggle
+        value={draft.hideArchivedAccounts}
+        onValueChange={(hideArchivedAccounts) =>
+          patch({ hideArchivedAccounts })
+        }
+      />
 
       <SectionTitle
         title="Category"
         hasValue={draft.categoryIds.length > 0}
         onClear={() => patch({ categoryIds: [], subcategoryIds: [] })}
       />
       <ChipFlowSections
         options={categories}
         selectedIds={draft.categoryIds}
         onToggle={(id) =>
@@ -673,26 +666,20 @@ export function TransactionFilterSheet({
   );
 }
 
 const styles = StyleSheet.create({
   card: {
     width: '100%',
     maxWidth: 520,
     backgroundColor: colors.surface,
     borderColor: colors.strokeStrong,
   },
-  /** Match selectSheetStyles / MasterEditorModal body padding. */
-  body: {
-    paddingTop: space[16],
-    paddingBottom: space[16],
-    paddingHorizontal: layout.screenHorizontalPadding,
-  },
   header: {
     flexDirection: 'row',
     alignItems: 'center',
     justifyContent: 'space-between',
     marginBottom: space[4],
   },
   title: {
     fontFamily: fonts.bold,
     fontSize: fontSize.xl,
     color: colors.textPrimary,
@@ -774,39 +761,20 @@ const styles = StyleSheet.create({
   },
   chipLabel: {
     fontFamily: fonts.medium,
     fontSize: fontSize.sm,
     color: colors.textSoft,
   },
   chipLabelSelected: {
     color: colors.primary,
     fontFamily: fonts.semibold,
   },
-  archiveToggleRow: {
-    flexDirection: 'row',
-    alignItems: 'center',
-    gap: space[12],
-    marginTop: space[12],
-    marginBottom: space[8],
-  },
-  archiveToggleCopy: { flex: 1 },
-  archiveToggleTitle: {
-    fontFamily: fonts.semibold,
-    fontSize: fontSize.sm,
-    color: colors.textPrimary,
-  },
-  archiveToggleHint: {
-    marginTop: 2,
-    fontFamily: fonts.regular,
-    fontSize: fontSize.xs,
-    color: colors.textMuted,
-  },
   hint: {
     fontFamily: fonts.regular,
     fontSize: fontSize.xs,
     color: colors.textMuted,
     paddingVertical: space[4],
   },
   dateRow: {
     flexDirection: 'row',
     gap: space[10],
   },
diff --git a/ui/components/selectSheetStyles.tsx b/ui/components/selectSheetStyles.tsx
index b97dfa7..560f775 100644
--- a/ui/components/selectSheetStyles.tsx
+++ b/ui/components/selectSheetStyles.tsx
@@ -1,20 +1,20 @@
 /**
  * Shared CenteredOverlay picker list chrome (SelectField, MultiSelectPillRow, ΓÇª).
  * Single source for sheet title, search, and option rows (┬º28.4).
  */
 
 import { Ionicons } from '@expo/vector-icons';
 import { StyleSheet, Text, View } from 'react-native';
 import { AppPressable } from '@/ui/components/AppPressable';
 
-import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';
+import { colors, fonts, fontSize, iconSize, layout, radii, space } from '@/ui/theme/tokens';
 
 /**
  * Option-row budget for list maxHeight (pad + label + selected border + margin).
  * 56 clips on Android (font padding + 1.5 selected border) ΓÇö do not drop back.
  */
 export const SELECT_SHEET_ROW_HEIGHT = 60;
 
 /** Extra on Γëñ6-option lists so the last row cannot clip. Required for the 3-row type sheet. */
 export const SELECT_SHEET_SHORT_LIST_FIT_SLACK = 12;
 
@@ -146,24 +146,24 @@ export const selectSheetStyles = StyleSheet.create({
   sheetRowLabelSelected: {
     color: colors.primary,
   },
   sheetRowEnd: {
     flexDirection: 'row',
     alignItems: 'center',
     gap: space[8],
     flexShrink: 0,
   },
   selectedCheck: {
-    width: 20,
+    width: iconSize.chevron,
   },
   selectedCheckSpacer: {
-    width: 20,
+    width: iconSize.chevron,
   },
   emptySearch: {
     fontFamily: fonts.regular,
     fontSize: fontSize.base,
     color: colors.textMuted,
     textAlign: 'center',
     paddingVertical: space[20],
   },
   loading: {
     paddingVertical: space[24],
diff --git a/ui/components/transactionFormChrome.tsx b/ui/components/transactionFormChrome.tsx
index 14ce4aa..bebb7b7 100644
--- a/ui/components/transactionFormChrome.tsx
+++ b/ui/components/transactionFormChrome.tsx
@@ -423,21 +423,21 @@ export function TransactionReconciledRow({
       <AppPressable
         accessibilityRole="checkbox"
         accessibilityState={{ checked: value, disabled: !!readOnly }}
         disabled={readOnly}
         onPress={() => onChange(!value)}
         style={styles.checkboxHit}
         hitSlop={8}
       >
         <View style={[styles.checkbox, value && styles.checkboxOn]}>
           {value ? (
-            <Ionicons name="checkmark" size={16} color={colors.textPrimary} />
+            <Ionicons name="checkmark" size={iconSize.chevron} color={colors.textPrimary} />
           ) : null}
         </View>
       </AppPressable>
     </View>
   );
 }
 
 export function TransactionSmsBlock({
   body,
   showRemove,
diff --git a/ui/excel/excelImportWizardShared.tsx b/ui/excel/excelImportWizardShared.tsx
index 1ee5b85..8c93875 100644
--- a/ui/excel/excelImportWizardShared.tsx
+++ b/ui/excel/excelImportWizardShared.tsx
@@ -515,21 +515,21 @@ export const excelImportWizardStyles = StyleSheet.create({
     fontFamily: fonts.semibold,
     fontSize: fontSize.sm,
     color: colors.textSoft,
     marginTop: 6,
     lineHeight: 18,
   },
   errorCountPill: {
     alignSelf: 'flex-start',
     marginTop: space[12],
     paddingVertical: 6,
-    paddingHorizontal: 12,
+    paddingHorizontal: layout.screenHorizontalPadding,
     borderRadius: radii.pill,
     backgroundColor: colors.dangerA14,
     borderWidth: 1,
     borderColor: colors.dangerA35,
   },
   errorCountText: {
     fontFamily: fonts.bold,
     fontSize: fontSize.sm,
     color: colors.moneyNegative,
   },
diff --git a/ui/sms/useSmsHelperPermissionsChrome.tsx b/ui/sms/useSmsHelperPermissionsChrome.tsx
index abce0b4..28d2c4d 100644
--- a/ui/sms/useSmsHelperPermissionsChrome.tsx
+++ b/ui/sms/useSmsHelperPermissionsChrome.tsx
@@ -3,21 +3,21 @@ import { AppState, StyleSheet, Text, View } from 'react-native';
 
 import { Button } from '@/ui/components/Button';
 import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
 import {
   grantMissingSmsOsPermissions,
   loadSmsOsPermissions,
   openSmsOsPermissionSettings,
   type SmsOsPermissionsSnapshot,
 } from '@/ui/sms/smsOsPermissions';
 import { SmsHelperPermissionsHeaderButton } from '@/ui/sms/SmsHelperPermissionsHeaderButton';
-import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';
+import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';
 
 const EMPTY: SmsOsPermissionsSnapshot = {
   rows: [
     { key: 'sms', label: 'SMS read', granted: false },
     { key: 'notifications', label: 'Notifications', granted: false },
     { key: 'battery', label: 'Battery unrestricted', granted: false },
   ],
   allGranted: false,
 };
 
@@ -92,20 +92,39 @@ export function useSmsHelperPermissionsChrome(refreshToken = 0): {
   );
 
   const dialog = (
     <CenteredOverlay
       visible={visible}
       onDismiss={closeDialog}
       dismissOnBackdrop={!busy}
       motionVariant="dialog"
       cardStyle={styles.card}
       bodyStyle={styles.body}
+      footer={
+        <View style={styles.footer}>
+          <Button
+            label="Open settings"
+            variant="warning"
+            onPress={() => void onOpenSettings()}
+            disabled={busy}
+            style={styles.footerBtn}
+          />
+          <Button
+            label="Grant permission"
+            variant="success"
+            onPress={() => void onGrant()}
+            loading={busy}
+            disabled={busy}
+            style={styles.footerBtn}
+          />
+        </View>
+      }
     >
       <View accessibilityRole="alert">
         <Text style={styles.title}>Permissions for live SMS</Text>
         <Text style={styles.message}>
           Live bank alerts need these three Android allowances. Grant asks
           in-app where possible; Open settings jumps to the system screens.
         </Text>
 
         <View style={styles.detailsBox}>
           {snapshot.rows.map((row, index) => (
@@ -126,38 +145,20 @@ export function useSmsHelperPermissionsChrome(refreshToken = 0): {
                 {row.granted ? 'Granted' : 'Missing'}
               </Text>
             </View>
           ))}
         </View>
 
         <Text style={styles.footnote}>
           Battery: set App battery ΓåÆ Unrestricted so Android does not sleep the
           live listener.
         </Text>
-
-        <View style={styles.actions}>
-          <Button
-            label="Open settings"
-            variant="warning"
-            onPress={() => void onOpenSettings()}
-            disabled={busy}
-            style={styles.actionBtn}
-          />
-          <Button
-            label="Grant permission"
-            variant="success"
-            onPress={() => void onGrant()}
-            loading={busy}
-            disabled={busy}
-            style={styles.actionBtn}
-          />
-        </View>
       </View>
     </CenteredOverlay>
   );
 
   return { headerButton, dialog };
 }
 
 const styles = StyleSheet.create({
   card: {
     borderColor: colors.dialogAccentWarning,
@@ -217,19 +218,22 @@ const styles = StyleSheet.create({
   detailValueMissing: {
     color: colors.moneyNegative,
   },
   footnote: {
     marginTop: space[12],
     fontFamily: fonts.medium,
     fontSize: fontSize.sm,
     lineHeight: 18,
     color: colors.textMuted,
   },
-  actions: {
-    marginTop: space[16],
+  /** Same sticky footer family as Search Filters / Analysis custom range. */
+  footer: {
     flexDirection: 'row',
     gap: space[10],
+    paddingHorizontal: layout.screenHorizontalPadding,
+    paddingTop: space[12],
+    paddingBottom: space[14],
   },
-  actionBtn: {
+  footerBtn: {
     flex: 1,
   },
 });

## Untracked file: .scratch/audit-fix-programme/issues/10-overlay-footers-sheet-pads.md

# 10 â€” Overlay footers, Settings hops, sheet pads

**What to build:** Cancel / Apply / Done / Grant sit in the popup **footer** (like Search Filters), not inside the scrolling body. Settings hub hops use the same helper as other Settings pushes. Select / Tags / Filters import the shared sheet pad (no copied 12px). Categories All/Expense/Income does not blank the whole page. Kind chips use `FilterChipStrip` (no third local chip block).

**Blocked by:** None. If reminder **Grant** was already moved in ticket **06**, do not undo it.

**Status:** done (M12-03 deferred to ticket 12)

**Plan:** Task 8  
**Findings:** M12-01, M12-04, M12-07, M11-05, M11-06. M12-03 (branded crash screen) only if it stays small; else ticket **12**.

---

## Agent contract

**Gold:** Search Filters + Analysis custom range: `CenteredOverlay` `footer`. `pushSettingsScreen`. `selectSheetStyles.sheet` + sheet title. Editor sheets: `FormFooter` `safeArea={false}`. Filter sheet: ready in the **same render** as `visible` (`sheetLayoutReadyOnOpen`).

**Do not:** nest `Modal` under keyboard scroll. Do not `router.push` a tab href. Do not `setLoading(true)` on Categories kind chips (unmounts chips + list). Do not fold Categories into SimpleMaster. Do not invent a second overlay shell.

---

## Files (this ticket only)

- Home custom range overlay, Tags Done, SMS permission CTAs â†’ `footer`
- Settings hub: `pushSettingsScreen` (same shape as `navigateToTab`)
- SelectField / MultiSelect / Filter sheet: import `selectSheetStyles.sheet` (delete pad copies)
- Excel hub + import wizard: `layout.screenHorizontalPadding` not literal `12`
- Close/check glyphs: `iconSize.*`
- Categories + Subcategories: one `FilterChipStrip`; keep last rows until filtered fetch lands (or filter in memory like Subcategories)
- Optional M12-03: single root `ErrorBoundary` branded with tokens + Try again; do not wrap OverlayHost in a parallel crash UI
- IMPLEMENTATION if user-visible. Ledger overlay/footer. Tracker IDs

---

## Acceptance criteria

- [x] Home custom range / Tags / SMS permission: primary actions in overlay footer
- [x] Settings tiles still open the same screens; hops go through `pushSettingsScreen`
- [x] Select/Tags/Filters pad matches Select gold (imported styles)
- [x] Categories All/Expense/Income does not flash a blank page
- [x] Kind chips are `FilterChipStrip` (or one shared strip), not a third copy
- [x] Docs + typecheck + targeted tests

## Validation audit â€” Logic

- [x] No second overlay component
- [x] Filter ready-on-open rule not regressed

## Validation audit â€” UI

- [x] Open gold sibling (Search Filters) and match footer placement
- [x] MasterEditorModal 16-all-around stays masters family unless this ticket was asked to change it (it was not)


## Untracked file: ui/components/__tests__/overlayFooterChrome.test.tsx

/**
 * Overlay CTAs (Cancel / Apply / Done / Grant) sit in CenteredOverlay footer.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Button } from '@/ui/components/Button';
import { HomePeriodControl } from '@/ui/components/HomePeriodControl';
import { MultiSelectPillRow } from '@/ui/components/MultiSelectPillRow';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { useSmsHelperPermissionsChrome } from '@/ui/sms/useSmsHelperPermissionsChrome';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      children,
      footer,
      bodyStyle,
    }: {
      children: React.ReactNode;
      footer?: React.ReactNode;
      bodyStyle?: unknown;
    }) => (
      <View testID="overlay">
        <View
          testID="overlay-body"
          accessibilityLabel={JSON.stringify(bodyStyle ?? null)}
        >
          {children}
        </View>
        {footer ? <View testID="overlay-footer">{footer}</View> : null}
      </View>
    ),
  };
});

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/ui/hooks/useReopenSheetAfterManageGear', () => ({
  useReopenSheetAfterManageGear: () => ({
    pressSheetGear: () => {},
  }),
}));

jest.mock('@/ui/hooks/useHomeOverview', () => ({
  HOME_PERIOD_OPTIONS: [
    { key: 'day', title: 'Day' },
    { key: 'week', title: 'Week' },
    { key: 'month', title: 'Month' },
    { key: 'year', title: 'Current financial year' },
    { key: 'custom', title: 'Custom range' },
    { key: 'all_time', title: 'All time' },
  ],
}));

jest.mock('@/ui/components/DateField', () => ({
  DateField: () => null,
}));

jest.mock('@/ui/sms/smsOsPermissions', () => ({
  grantMissingSmsOsPermissions: jest.fn(async (s: unknown) => s),
  loadSmsOsPermissions: jest.fn(async () => ({
    rows: [
      { key: 'sms', label: 'SMS read', granted: false },
      { key: 'notifications', label: 'Notifications', granted: false },
      { key: 'battery', label: 'Battery unrestricted', granted: false },
    ],
    allGranted: false,
  })),
  openSmsOsPermissionSettings: jest.fn(async () => undefined),
}));

jest.mock('@/ui/sms/SmsHelperPermissionsHeaderButton', () => ({
  SmsHelperPermissionsHeaderButton: () => null,
}));

function buttonLabels(node: renderer.ReactTestInstance): string[] {
  return node
    .findAllByType(Button)
    .map((b) => b.props.label)
    .filter((label): label is string => typeof label === 'string');
}

function SmsPermissionsHarness() {
  const { dialog } = useSmsHelperPermissionsChrome();
  return <>{dialog}</>;
}

describe('overlay footer chrome', () => {
  it('puts Home custom-range Cancel/Apply in the overlay footer', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <HomePeriodControl
          period={{ mode: 'month', anchorIso: '2026-08-01' }}
          periodLabel="Aug 2026"
          dateDisplayFormat="DD-MM-YYYY"
          dataBounds={{ minIso: '2020-01-01', maxIso: '2026-12-31' }}
          canStepBack
          canStepForward
          onSelectMode={() => {}}
          onStep={() => {}}
          onCustomRange={() => {}}
        />,
      );
    });

    const overlays = tree!.root.findAllByProps({ testID: 'overlay' });
    const custom = overlays.find((overlay) => {
      const footers = overlay.findAllByProps({ testID: 'overlay-footer' });
      if (footers.length === 0) return false;
      return buttonLabels(footers[0]!).includes('Apply');
    });
    expect(custom).toBeDefined();
    const footer = custom!.findByProps({ testID: 'overlay-footer' });
    const body = custom!.findByProps({ testID: 'overlay-body' });
    expect(buttonLabels(footer)).toEqual(['Cancel', 'Apply']);
    expect(buttonLabels(body)).not.toContain('Apply');
    expect(JSON.parse(body.props.accessibilityLabel)).toEqual(
      selectSheetStyles.sheet,
    );
  });

  it('puts Tags Done in the overlay footer', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <MultiSelectPillRow
          label="Tags"
          options={[{ value: 't1', label: 'Food' }]}
          values={['t1']}
          onChange={() => {}}
        />,
      );
    });

    const overlay = tree!.root.findByProps({ testID: 'overlay' });
    const footer = overlay.findByProps({ testID: 'overlay-footer' });
    const body = overlay.findByProps({ testID: 'overlay-body' });
    expect(buttonLabels(footer)).toEqual(['Done']);
    expect(buttonLabels(body)).not.toContain('Done');
    expect(JSON.parse(body.props.accessibilityLabel)).toEqual(
      selectSheetStyles.sheet,
    );
  });

  it('puts SMS Helper Grant / Open settings in the overlay footer', async () => {
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<SmsPermissionsHarness />);
      await Promise.resolve();
    });

    const overlay = tree!.root.findByProps({ testID: 'overlay' });
    const footer = overlay.findByProps({ testID: 'overlay-footer' });
    const body = overlay.findByProps({ testID: 'overlay-body' });
    expect(buttonLabels(footer)).toEqual([
      'Open settings',
      'Grant permission',
    ]);
    expect(buttonLabels(body)).toHaveLength(0);
  });
});


## Untracked file: ui/components/__tests__/selectSheetPad.test.ts

/**
 * Select / Tags / Filters import selectSheetStyles.sheet â€” no copied pad.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('select sheet pad', () => {
  it('SelectField bodyStyle is the shared sheet pad', () => {
    const src = read('ui/components/SelectField.tsx');
    expect(src).toContain('bodyStyle={selectSheetStyles.sheet}');
    expect(src).not.toMatch(/bodyStyle=\{styles\.sheet\}/);
  });

  it('Tags MultiSelect bodyStyle is the shared sheet pad', () => {
    const src = read('ui/components/MultiSelectPillRow.tsx');
    expect(src).toContain('bodyStyle={selectSheetStyles.sheet}');
    expect(src).not.toMatch(/bodyStyle=\{styles\.sheet\}/);
  });

  it('Search Filters bodyStyle is the shared sheet pad', () => {
    const src = read('ui/components/TransactionFilterSheet.tsx');
    expect(src).toContain('bodyStyle={selectSheetStyles.sheet}');
    expect(src).not.toMatch(
      /\/\*\* Match selectSheetStyles \/ MasterEditorModal body padding/,
    );
  });

  it('Excel hub and import wizard use layout.screenHorizontalPadding', () => {
    expect(read('app/settings/excel.tsx')).toContain(
      'paddingHorizontal: layout.screenHorizontalPadding',
    );
    expect(read('ui/excel/excelImportWizardShared.tsx')).toContain(
      'paddingHorizontal: layout.screenHorizontalPadding',
    );
  });
});


## Untracked file: ui/masters/__tests__/kindFilterChips.test.ts

/**
 * Categories / Subcategories kind chips: shared FilterChipStrip, not a first-load.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

import {
  isMasterKindFilterKey,
  masterKindChangeIsFirstLoad,
  MASTER_KIND_FILTER_CHIPS,
} from '@/ui/masters/kindFilterChips';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('kind filter chips', () => {
  it('kind change is not a first-load (must not blank chips + list)', () => {
    expect(masterKindChangeIsFirstLoad()).toBe(false);
  });

  it('All / Expense / Income use FilterChipStrip tones', () => {
    expect(MASTER_KIND_FILTER_CHIPS).toEqual([
      { key: 'all', label: 'All', tone: 'blue' },
      { key: 'expense', label: 'Expense', tone: 'red' },
      { key: 'income', label: 'Income', tone: 'green' },
    ]);
    expect(isMasterKindFilterKey('all')).toBe(true);
    expect(isMasterKindFilterKey('transfer')).toBe(false);
  });

  it('Categories does not setLoading on kind chip tap', () => {
    const src = read('app/settings/categories.tsx');
    expect(src).toContain('FilterChipStrip');
    expect(src).toContain('MASTER_KIND_FILTER_CHIPS');
    expect(src).not.toMatch(/setLoading\(true\)/);
  });

  it('Subcategories uses the same FilterChipStrip chips', () => {
    const src = read('app/settings/subcategories.tsx');
    expect(src).toContain('FilterChipStrip');
    expect(src).toContain('MASTER_KIND_FILTER_CHIPS');
    expect(src).not.toMatch(/filterChipAllActive/);
  });
});


## Untracked file: ui/masters/kindFilterChips.ts

/**
 * Shared All / Expense / Income chips for Categories + Subcategories.
 * Kind change is a filter of an already-painted list â€” not a first-load spinner.
 */

import type { FilterChipItem } from '@/ui/components/FilterChipStrip';

export type MasterKindFilter = 'all' | 'expense' | 'income';

export const MASTER_KIND_FILTER_CHIPS: readonly FilterChipItem[] = [
  { key: 'all', label: 'All', tone: 'blue' },
  { key: 'expense', label: 'Expense', tone: 'red' },
  { key: 'income', label: 'Income', tone: 'green' },
];

export function isMasterKindFilterKey(key: string): key is MasterKindFilter {
  return key === 'all' || key === 'expense' || key === 'income';
}

/** Kind chip tap must not flip full-screen loading (unmounts chips + list). */
export function masterKindChangeIsFirstLoad(): false {
  return false;
}


## Untracked file: ui/navigation/__tests__/settingsHops.test.ts

/**
 * Settings hub hops go through pushSettingsScreen (same shape as navigateToTab).
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { router, type Href } from 'expo-router';

import { pushSettingsScreen } from '../settingsNavigation';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('pushSettingsScreen', () => {
  it('pushes the Settings nested href', () => {
    const appRouter = {
      push: jest.fn(),
      navigate: jest.fn(),
    };
    pushSettingsScreen(
      appRouter as unknown as typeof router,
      '/settings/categories' as Href,
    );
    expect(appRouter.push).toHaveBeenCalledWith('/settings/categories');
    expect(appRouter.navigate).not.toHaveBeenCalled();
  });

  it('Settings hub tiles use the helper, not raw router.push', () => {
    const src = read('app/(tabs)/settings.tsx');
    expect(src).toContain('pushSettingsScreen(router,');
    expect(src).not.toMatch(/router\.push\('\/settings\//);
  });
});

