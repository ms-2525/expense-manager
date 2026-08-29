> **PROGRAMME CLOSED 2026-08-28.** Tickets 01–12 landed. Tracker has **zero Open** IDs. Do **not** start a new ticket from this plan unless the owner names a regression.

# Audit remaining-opens fix programme

> **For agentic workers:** Implement from **`.scratch/audit-fix-programme/issues/`** (one ticket per session). README + `IMPLEMENT-PROMPT.md` are the paste contract. This plan is the long spec. REQUIRED SUB-SKILL: executing-plans or subagent-driven-development. Owner must say **go implement ticket NN**. Do not start the next ticket unless asked.

**Goal:** Close the remaining **Open** audit findings with small, batched fixes that reuse existing gold (paint gates, FormFooter lock, notes chrome, tokens, overlays). This does **not** claim the audit “closed all bugs.”

**Architecture:** One shared behaviour per batch, applied to every screen that has that bug — not one rewrite per finding ID. Layers stay `domain` / `storage` / `ui` / thin `app`. No second paint cache, no second Save mutex, no second FY-quarter helper, no second overlay shell, no whole-app restyle.

**Tech Stack:** Expo SDK 57 · React Native · TypeScript · expo-sqlite · Zod · date-fns via `domain/dates` · Jest. Tokens in `ui/theme/tokens.ts`. Motion in `ui/motion`.

## Global Constraints

- **Expo SDK 57 only.** Check [Expo SDK 57 docs](https://docs.expo.dev/versions/v57.0.0/) before new RN/Expo APIs.
- Integer **paise** only. ISO `YYYY-MM-DD` in storage. Display through `domain/dates`.
- Dialogs: `WarningDialog` / `useNoticeDialog`. Overlays: `OverlayHost` / `CenteredOverlay` / `selectSheetStyles`. Forms: `FormFooter`.
- `createExclusiveActionLock` already lives on **FormFooter**, `MasterEditorModal`, and `WarningDialog` confirm. **Do not invent a second Save lock.** Card-reminder Save (M12-02) becomes a FormFooter **consumer**. Inbox Add (M9-02) is a **card/navigate** lock on `navigateToAdd`, not a second FormFooter mutex.
- Paint caches: existing home/ledger/cards/global recent + `invalidatePaints*` only.
- Analysis/Budget Quarter stays `fyChunkRange` in `domain/dates`. Do not add another quarter helper.
- **AI_LEDGER.md:** do **not** dump report §7 in one go. Do **not** write not-yet-true behaviour (e.g. “keep last paint on refresh fail”) before that code lands. Each **CODE** batch updates `AI_LEDGER.md` / `docs/IMPLEMENTATION.md` / `AGENTS.md` hazards **in the same change set** as the fix.
- User-visible behaviour → `docs/IMPLEMENTATION.md` in the same batch.
- Tests + `npm run typecheck` per batch. Prefer targeted tests first, then full `npm test` before claiming the batch done.
- Skip every finding whose Fix status is **Fixed**. Do not re-fix M3-01 / M4-04 / M6-01 / M7-01 / M7-02 / M8-01 / M8-02.

## Owner decisions (already recorded — do not re-ask)

Source: `docs/COMPREHENSIVE-AUDIT-REPORT.md` §6 + `AUDIT_PROGRESS.md`. All coded or docs-closed:

| Q | Decision | Finding |
|---|---|---|
| Q1 | Option A — counts follow Settings grouping | M2-02 **Fixed** |
| Q2 | **Custom toggle** (not A/B/C) | M5-04 **Fixed** (ticket 09) |
| Q2b | Option A — default **include** archived (Search: Hide archived off) | M5-04 **Fixed** |
| Q2c | Option A — **whole Analysis tab** (totals + Accounts report + chip + calendar/matrix/lists) | M5-04 **Fixed** |
| Q2d | Option A — **Budget unchanged** (always includes archived) | — (leave-as-is) |
| Q3 | Option A — new calendar; keep still-valid unpaid dates | M8-01 **Fixed** |
| Q4 | Option A — keep role names; **derive** glows / `accentBlue` / `switchGlyphOn` / `primaryA*` / Settings Data from `primary` | M12-05 **Fixed** (ticket 11) |
| Q5 | Option A — keep switch spring; move into `ui/motion` as named exception | M12-06 **Fixed** (ticket 11) |
| Q6 | Option A — Transfers stay **off** the gallery; keep the route | M5-05 **Closed-as-decided** (docs; no gallery tile) |

## Already Fixed — do not touch

L-02, L-04, M2-01, M2-02, M2-04, M2-05, M3-01, M4-04, M6-01, M7-01, M7-02, M8-01, M8-02.

## Parked (later / owner clutter)

| ID | Why parked |
|---|---|
| M0-01 / M0-02 | Repo clutter / overlapping docs. Owner later. L-04 already quarantined the dangerous snapshot. |
| Whole-app restyle | Q4/Q5 are **hygiene** (derive + named spring), not a look change. Do not restyle screens. |

## Shared file map (locked)

| File | Responsibility |
|---|---|
| `ui/accounts/accountsSettingsPaint.ts` | **Gold paint gate:** error + 0 rows → full-screen `LoadErrorState`; error + rows → list + inline error. |
| `ui/hooks/useSoftRefreshLoading.ts` | Spinner only before first successful paint. |
| `ui/components/LoadErrorState.tsx` | Full-screen fail + Try again. |
| `ui/components/FormFooter` (`formFooterStyles.tsx`) | Exclusive Save lock. Pass `onSave={handleSubmit}` not `() => void handleSubmit()`. Overlay: `safeArea={false}` + `selectSheetStyles`. |
| `ui/components/exclusiveActionLock.ts` | One mutex. Inbox Add may call `runExclusiveAction` / `createExclusiveActionLock` on **navigate**, not a new FormFooter. |
| `storage/local/accounts.ts` | `listAccounts` (live) vs `listAccountsIncludingArchived`. |
| `domain/transactions/globalListPresentation.ts` | `ledgerAccountPillIsArchived` — grey archived pill. |
| `ui/components/TransactionFilterSheet.tsx` | Search **Hide archived accounts** chrome sibling for Analysis control. |
| `app/transactions/[id]/edit.tsx` | Delete leave-stack gold: `router.dismiss(2)` so Read cannot bounce. |

---

### Before Checklist (every batch)

* **Intent:** Only the finding IDs listed in that batch.
* **Gold-standard sibling:** named in the batch.
* **Chrome sibling:** named in the batch (`N/A` if docs-only).
* **Reuse:** existing helper / lock / overlay — never a parallel one.
* **Risk:** Low unless the batch says Medium.
* **Verification:** targeted tests + typecheck; user Test plan at the end of this file.

---

### Task 1: Docs-only (true today)

**What to build:** Fix stale docs that already disagree with shipped code. No app behaviour change. Q6 is leave-as-is.

**Blocked by:** None — can start immediately.

**Finding IDs:** L-01, L-05, M1-05, L-03 (verify), M5-05/Q6, plus IMPLEMENTATION sentences that are already false today: M4-06, M6-04, M7-07, M9-08.

**Files:**
- Modify: `README.md` (schema **28** → **29**, v29 = bill trackers).
- Modify: `docs/AI-LEDGER-SYNC-AUDIT.md` (header “schema 28” / `SCHEMA_VERSION = 28` / “five tabs” → snapshot note: inventory dated 2026-08-26; live schema is **29**; six tabs).
- Modify: `AI_LEDGER.md` §5.4 — add one row for helpers that **already exist** (do not invent them):

```markdown
| Shared internals | `sqliteErrors` (`isUniqueConstraintError`, `userFacingErrorMessage`), `denseSortUpdate` (`buildDenseSortOrderUpdate`), `normalizeOptionalText`, `normalizeMasterIcon`, `masterListWhere`, `masterLookups`, `ids` (`newId`/`nowIso`), `paintLoadTiming`. Prefer these over a new copy. |
```

- Modify: `AI_LEDGER.md` §4 only if the leftover-dirs sentence (`ui/text/`, `ui/prototype/notesSuggestions/`) is still there (L-03). Report §7 item 1 claims this is already gone — **verify, skip if gone**.
- Modify: `docs/IMPLEMENTATION.md` — architecture Budget row: no “Analysis pill” (M6-04); ledger tap → **Detail** then Edit (M4-06); Excel may export tracker **masters** when Include masters is ON, not cycles/payments (M7-07); Autofill door is Helper header sparkles → `/settings/sms-autofill` (M9-08).
- Modify: `docs/IMPLEMENTATION.md` Analysis gallery: Transfers stay off the hub tiles; route kept (Q6).
- Modify: `AUDIT_PROGRESS.md` — mark L-01, L-05, M1-05, M4-06, M6-04, M7-07, M9-08, M5-05 as Fixed/closed-as-decided in this batch.
- Do **not** add “keep last paint on refresh fail”, Q2 toggle, or derived `primary` to the ledger yet.

- [ ] **Step 1:** Grep `schema 28` and `SCHEMA_VERSION = 28` in `README.md` and `docs/AI-LEDGER-SYNC-AUDIT.md`. Confirm live `SCHEMA_VERSION` in `storage/local/schema.ts` is 29.
- [ ] **Step 2:** Apply the README + sync-audit + §5.4 row + IMPLEMENTATION sentences above.
- [ ] **Step 3:** `npm run typecheck` (docs-only should be a no-op). No product tests required.
- [ ] **Step 4:** Update tracker Fix status for this batch’s IDs only.

**Do not:** rewrite `docs/COLOR-USAGE-AUDIT.md` except a one-line “stale; hex lives in tokens” if you already have the file open. Optional P3.

---

### Task 2: Notes Delete leave-stack (account + tracker)

**What to build:** After Delete notes, you leave the notes stack and land on the account (or tracker) screen — not a blank editor. Notes **Edit** load-fail looks like Read (`LoadErrorState`), never an empty pad.

**Blocked by:** Task 1 optional (independent). Can start immediately.

**Finding IDs:** M4-01 (account notes **and** tracker notes), M4-05 (same two Edit screens).

**Gold:** `app/transactions/[id]/edit.tsx` delete uses `router.dismiss(2)` so view-only Detail cannot bounce. Notes **index** and **read** both `replace` to Edit when empty — so `router.back()` after Delete **always** bounces. Must **leave the notes stack**.

**Chrome sibling:** Notes Read already uses `notesReadPaint`. Edit must use the same gate.

**Files:**
- Modify: `app/accounts/[id]/notes/edit.tsx` — `handleDelete` leave path.
- Modify: `app/cards/trackers/[trackerId]/notes/edit.tsx` — same.
- Modify: both Edit screens’ load-fail paint (M4-05) — copy `notesReadPaint` from `ui/accounts/notesReadPaint.ts`.
- Test: `ui/accounts/__tests__/notesReadPaint.test.ts` (extend) or a small `notesEditPaint` if Edit needs `hasLoadedOnce`.
- Modify: `docs/IMPLEMENTATION.md` (notes Delete leaves the pad).
- Modify: `AI_LEDGER.md` — Read’s empty→Edit is **doorway only**, not post-delete. Same sentence for tracker notes.
- Modify: `AGENTS.md` hazard if missing.

**Leave-stack (do this, not `back()`):**

```ts
// After successful deleteAccountNoteForAccount / deleteBillTrackerNoteForTracker:
leave.allowLeaveOnce();
leaveAfterMutation(() => {
  router.replace(`/accounts/${id}` as Href);
  // tracker: router.replace(`/cards/trackers/${trackerId}` as Href);
});
```

Do **not** `replace` to `notes/index` — that route also sends empty notes to Edit.

- [ ] **Step 1:** Add/extend a test that `notesReadPaint({ loading: false, error: 'x' })` is `'error'` (already true). Add Edit-screen equivalent: error → not `'ready'` empty pad.
- [ ] **Step 2:** Change both `handleDelete` leave targets as above.
- [ ] **Step 3:** On both Edit screens, if load throws, paint `LoadErrorState` (hide the pad). Copy Read.
- [ ] **Step 4:** IMPLEMENTATION + ledger + tracker. `npm test` targeted + `npm run typecheck`.

---

### Task 3: Last-paint + inline error (shared gate)

**What to build:** If a list/hub has already painted, a failed refresh **keeps those numbers/rows** and shows an inline error + Try again. Full-screen `LoadErrorState` only when there is nothing to show. First visit still spinners, then either content or full-screen error.

**Blocked by:** None (independent of Task 2). Prefer after Task 1 so tracker language is clean.

**Finding IDs (same pattern — one primitive):**

| ID | Symptom today |
|---|---|
| M4-02 | Transactions tab: `error` branch **hides** the list (`app/(tabs)/transactions.tsx` `error ? LoadErrorState`). |
| M5-02 | Analysis: keeps numbers, **no** error. |
| M6-02 | Budget: same silent stale. |
| M7-04 | Cards hub: stale tiles, no error (tracker-fail banner already exists — extend, don’t replace). |
| M7-05 | Card/tracker detail + cycle log hide list. |
| M8-03 | Recurring list + catch-up hide last paint. |
| M8-05 | Template Detail/Edit `setTemplate(null)` on catch — unsaved Edit lost. |
| M9-03 | First SMS scan fail looks like “No candidates”; banner Dismiss only. |
| M9-04 | Helper/Autofill settings full-spinner every visit; throw → endless spinner. |
| M10-01 | All attachments: `attachmentsAllPaint` returns `'error'` even when `rowCount > 0`. |
| M10-02 | Excel export / Create backup spinner every visit / silent stale. |
| M10-03 | Attachments backup fail looks like 0 files. |
| M11-01 | Settings hub + Master scope first-load fail = spinner forever. |
| M11-02 | Manage lists (except Accounts) fail looks empty; scope refresh hides list. |
| M11-03 | Display prefs spinner every visit; refresh fail hides picker. |
| M11-04 | PIN settings fail looks like Off; Turn on can overwrite hash. |

**Gold:** `accountsSettingsPaint` + Settings → Accounts `{error ? <Text style={styles.error}>{error}</Text> : null}` + `useSoftRefreshLoading`. **Do not invent a second cache.**

**Prefactor (keep CI green):** extract the 8-line gate so copies cannot drift.

**Files:**
- Create: `ui/presentation/listRefreshPaint.ts` + `__tests__/listRefreshPaint.test.ts`.
- Modify: `ui/accounts/accountsSettingsPaint.ts` to call it (behaviour unchanged).
- Modify: `ui/attachments/attachmentsAllPaint.ts` — error + rows → `'list'` not `'error'` (M10-01). Update `ui/attachments/__tests__/attachmentsAllPaint.test.ts`.
- Modify: `ui/excel/excelExportPaint.ts` / `ui/backup/fullBackupCreatePaint.ts` if they still full-screen when a summary exists.
- Then each screen in the table: **do not clear last good state in `catch`**. Show inline error when last paint exists.

**Shared helper:**

```ts
export type ListRefreshPaint = 'loading' | 'error' | 'empty' | 'list';

export function listRefreshPaint(input: {
  loading: boolean;
  error: string | null;
  rowCount: number;
}): ListRefreshPaint {
  if (input.loading) return 'loading';
  if (input.error && input.rowCount === 0) return 'error';
  if (input.rowCount === 0) return 'empty';
  return 'list';
}
```

Tests (must fail on today’s Transactions-tab logic):

```ts
it('keeps list when refresh fails and rows exist', () => {
  expect(
    listRefreshPaint({ loading: false, error: 'fail', rowCount: 3 }),
  ).toBe('list');
});

it('full-screen error only when nothing to show', () => {
  expect(
    listRefreshPaint({ loading: false, error: 'fail', rowCount: 0 }),
  ).toBe('error');
});
```

**Catch rule (every listed screen):**

```ts
} catch (e) {
  setError(message);
  // do NOT setRows([]) / setTemplate(null) / setSettings(null)
} finally {
  setLoading(false);
}
```

**M8-05 extra:** `useRecurringTemplate` must not `setTemplate(null)` in `catch`. Edit stays mounted.

**M8-04 (badge):** fold into this batch if the same hook is open — `usePendingCatchUpCount` must not treat `0` as confirmed empty until a load succeeded; on error keep last count. Settings → Recurring header still opens catch-up. **If that hook is a large extra, split to Task 10 — do not balloon this batch.**

**M11-04 extra:** do not paint Off / Turn on until `isAppPinEnabled` succeeds. Load fail = `LoadErrorState`. `setAppPin` without current PIN stays the confirmed-off create path only.

**M9-03 extra:** first scan fail is not empty-inbox copy. `SmsSyncErrorBanner` needs **Try again**, not only Dismiss. Do not treat `inboxReady` as “candidates loaded” if rebuild threw.

- [ ] **Step 1:** Write failing `listRefreshPaint` tests + `attachmentsAllPaint` refresh-with-rows case.
- [ ] **Step 2:** Implement helper; wire Accounts + All-attachments + Excel/Create-backup paints.
- [ ] **Step 3:** Transactions tab: use the gate (copy Accounts inline error `Text`).
- [ ] **Step 4:** Analysis + Budget hubs (inline error; keep last matrix/bars).
- [ ] **Step 5:** Cards hub/detail/cycle log; Recurring list/catch-up/template hook; SMS inbox/settings; Settings hub/scope/manage lists/display prefs/PIN.
- [ ] **Step 6:** Ledger: “refresh fail keeps last paint + inline error; full-screen only when nothing to show.” IMPLEMENTATION per user-visible screen. Tracker: those IDs Fixed. `npm test` + `npm run typecheck`.

**If one session cannot finish Step 5:** stop after a **screen family** (e.g. tabs only) with tests green. Do not leave the helper half-wired. Remaining IDs stay Open.

---

### Task 4: Exclusive-action leftovers (not a second mutex)

**What to build:** Card-reminder Save uses FormFooter (same lock as every other Save). Inbox **Add** cannot stack two New screens.

**Blocked by:** None. Do not wait on Task 3.

**Finding IDs:** M12-02, M9-02.

**Gold:** FormFooter `onSave={onSave}` (the async function). Overlay `safeArea={false}`. `selectSheetStyles.sheet` + sheet title if the card is an editor sheet.

**Anti-gold:** `() => void onSave()`. New `createExclusiveActionLock` only on **inbox navigate**, not a reminder-only mutex.

**Files:**
- Modify: `ui/cards/useCardPaymentReminderChrome.tsx` — replace the two custom footer `Button`s with `FormFooter` (`onCancel={closeDialog}`, `onSave={onSave}`, `saving={busy}`, `safeArea={false}`). Keep permission Grant in `CenteredOverlay` `footer` if it is a CTA (pairs M12-01).
- Modify: `ui/sms/SmsProvider.tsx` `navigateToAdd` — `runExclusiveAction` per fingerprint **or** `router.replace` the same href so a second tap does not `push` another New. Tests: double-call does not push twice.
- Modify: IMPLEMENTATION (reminder overlay Save chrome; inbox Add). Ledger: reminder is a FormFooter consumer; inbox Add is navigate-lock.

```tsx
// Reminder overlay footer — consume FormFooter lock, do not add a local mutex.
footer={
  <FormFooter
    safeArea={false}
    onCancel={closeDialog}
    onSave={onSave}
    saving={busy}
    cancelDisabled={busy}
  />
}
```

- [ ] **Step 1:** Test FormFooter is used / navigateToAdd is idempotent per fingerprint (follow `ui/components/__tests__/formFooter.test.tsx` and any SMS inbox press tests).
- [ ] **Step 2:** Wire FormFooter on reminder; lock or replace on `navigateToAdd`.
- [ ] **Step 3:** Docs + tracker. `npm test` + typecheck.

---

### Task 5: Data-layer hygiene (disk + queue + wipe)

**What to build:** Deleting an account or tracker does not leave orphan photos on disk. Master-scope switch clears fast-paint caches. Forgot-PIN wipe resets the newer preference columns. SMS detach (and the other smsHelper writes) go through the normal write queue.

**Blocked by:** None.

**Finding IDs:** M1-01, M7-03, M1-02, M1-03, M1-04 (+ smsHelper queue skip from Module 9 re-check), M1-06.

**Gold:** Single-transaction delete: collect attachment keys, SQLite delete, then `purgeAttachmentBytesByKeys`. Tracker **note** delete already purges — `deleteBillTracker` must copy that. `clearAllPaints()` after successful `convertMasterScope`. `runDbWrite` for detach.

**Files:**
- Modify: `storage/local/accounts.ts` `deleteAccount` — collect txn attachment keys (same list as txn delete), purge after SQLite succeeds. `getAccountDeleteImpact` filter by `user_id` (M1-06).
- Modify: bill-tracker delete in `features/billTracker` storage — note file keys + `purgeAttachmentBytesByKeys` after SQLite (M7-03).
- Modify: `storage/local/masterScopeConversion.ts` — `clearAllPaints()` on success (M1-02). Do not invent a second cache.
- Modify: `storage/local/wipeLocalData.ts` — reset group-by-type + reminder enabled/time columns; drop duplicate table name in the delete list (M1-03).
- Modify: `application/sms/transactions.ts` `detachSmsFromTransaction` → `storage/local` + `runDbWrite`. Fold fingerprint added/cancelled, watermark, keyword save, Hard-refresh clear-cancelled into the same queue batch (M1-04 blast).
- Tests: account delete purges keys; tracker delete purges note files; conversion calls `clearAllPaints` (mock); wipe SQL includes the three columns.
- Ledger §5.4: `convertMasterScope` is on the paint-invalidation inventory once M1-02 lands.
- IMPLEMENTATION: none unless user-visible copy changes.

- [ ] **Step 1:** Failing tests for purge keys / wipe columns / detach uses `runDbWrite`.
- [ ] **Step 2:** Implement.
- [ ] **Step 3:** Docs + tracker. `npm test` + typecheck.

---

### Task 6: SMS write correctness

**What to build:** Saving an SMS expense cannot leave a posted transaction with the inbox still offering Add. Dismiss that fails to save comes back on the list with an error.

**Blocked by:** Task 4’s navigate lock is independent; this batch is the **write**. Can run after or beside Task 4.

**Finding IDs:** M9-01, M9-05.

**Gold:** one `runDbWrite` / `withDbTransaction` for create txn + mark fingerprint `added`. Dismiss may stay optimistic, but failed `upsertSmsFingerprintCancelled` restores the card and sets `syncError`. No confirm (Hard refresh is undo).

**Files:**
- Modify: `application/sms/transactions.ts` `saveSmsTransaction`.
- Modify: inbox Dismiss handler in `ui/sms` / `SmsProvider`.
- Tests: second-step fail rolls back or never commits the txn alone; dismiss fail restores fingerprint in UI.
- IMPLEMENTATION: SMS Add is one save. Ledger: same.

- [ ] **Step 1:** Failing tests around `saveSmsTransaction` transactionality and dismiss restore.
- [ ] **Step 2:** Implement.
- [ ] **Step 3:** Docs + tracker.

---

### Task 7: Analysis product (archived toggle + honesty)

**What to build:** Analysis gets a **Hide archived accounts** control (default **off** = include), covering the **whole tab**. Cards add up. Custom range does not show a fake “vs prior”. Cashback list pages like other Analysis sheets. Calendar month follows the profile FY after load. Budget is **not** given this control.

**Blocked by:** None for M5-01 / M5-03 / M5-07. M5-04 uses Q2 decisions above.

**Finding IDs:** M5-04, M5-01, M5-03, M5-07. Optional same batch: M5-06 delete unused ranking helpers if nothing imports them.

**Gold:** Search `hideArchivedAccounts` (default false). `listAccountsIncludingArchived`. Grey pill: `ledgerAccountPillIsArchived`. Cashback pager: `ANALYSIS_SHEET_PAGE_SIZE` + Load next. Hub `buildTopChanges` already guards 1-period — hub UI must match.

**Do not:** mix `listAccounts` (live) with unfiltered `listAnalysisLines`. Do not change Budget.

**Files (M5-04):**
- Prefer session-only filter on `useAnalysis` (like Budget category chips) unless a tiny profile pref already exists — **do not** add a new SQLite column unless you find an existing prefs row. Default include = control off.
- When include: accounts list = `listAccountsIncludingArchived`; lines unfiltered; chip + Accounts report show archived with grey pill.
- When hide: filter lines whose account is archived **and** omit those pots from the chip/report.
- Chrome: same label/toggle family as Search **Hide archived accounts** (Analysis hub period bar / filter row — match Search, don’t invent a third switch).

**M5-01:** hide “vs prior” when the window has &lt; 2 periods (custom / 1-period).

**M5-03:** remove silent `.slice(0, 40)` on the cashback **list**; totals stay full-set.

**M5-07:** after profile FY loads, resync `calYear` / `calMonth` from the newest period (do not leave April-FY `initialState`).

- [ ] **Step 1:** Domain/UI tests: include vs hide changes totals **and** account rows together; default include; Budget tests unchanged.
- [ ] **Step 2:** Wire `useAnalysis` + chip/report + grey pill.
- [ ] **Step 3:** vs-prior, cashback pager, calendar FY seed.
- [ ] **Step 4:** IMPLEMENTATION + ledger (Q2 toggle rule). Tracker M5-04/01/03/07. `npm test` + typecheck.

---

### Task 8: Overlay chrome + Settings hops + sheet pads

**What to build:** Cancel / Apply / Done / Grant sit in `CenteredOverlay` `footer`. Settings hub uses `pushSettingsScreen`. Select/Tags/Filters import `selectSheetStyles` (no copied pad). Categories kind chips do not blank the page (M11-05) and prefer `FilterChipStrip` (M11-06).

**Blocked by:** Task 4 if reminder Grant is in the same overlay — otherwise independent.

**Finding IDs:** M12-01, M12-04, M12-07, M11-05, M11-06. M12-03 (branded root ErrorBoundary) is P3 — include here if small, else Task 10.

**Gold:** Search Filters + Analysis custom range footers. `pushSettingsScreen` (`ui/navigation/settingsNavigation.ts`). `selectSheetStyles.sheet`. Categories must not `setLoading(true)` on All/Expense/Income (keep last rows). `FilterChipStrip` — do not copy a third `filterChip*` block. Do not fold Categories into SimpleMaster.

**Files:** Home custom range overlay; Tags Done; SMS permission CTAs; Settings hub `router.push` → `pushSettingsScreen`; `SelectField` / MultiSelect / Filter sheet pad copies; `layout.screenHorizontalPadding` instead of literal `12` in Excel hub + import wizard; `iconSize.*` for close/check; Categories/Subcategories kind chips.

- [ ] **Step 1:** Move CTAs into `footer`; Settings hops helper; import sheet styles; Categories keep list on chip change.
- [ ] **Step 2:** IMPLEMENTATION if user-visible. Ledger overlay/footer note. Tracker.

---

### Task 9: Derive everyday blue + named switch spring (hygiene, not restyle)

**What to build:** Changing `colors.primary` recolors glows, Home tab, switch tick, Settings Data border. The switch still **bounces**, but `SPRING` lives in `ui/motion`. Landscape calendar uses `useOverlayMount` (or documents OS fade as the one native exception) so it does not unmount before exit duration.

**Blocked by:** Q4/Q5 already decided. No visual redesign. Pixel-identical at current hex.

**Finding IDs:** M12-05, M12-06.

**Gold:** role names stay (`accentBlue`, `settingsSectionAccents.data`). Derive:

```ts
// tokens.ts — keep names; one hex. Add a tiny hex→rgba helper in the same file
// if none exists (do not add a color library).
accentBlue: colors.primary,           // after primary is defined — or assign once
switchGlyphOn: colors.primary,
primaryGlow: rgbaFromPrimary(0.35),
// primaryA08…primaryA92 from the same helper
```

If object literal order prevents `colors.primary` self-reference, compute `const PRIMARY = '#1c6cff'` then `export const colors = { primary: PRIMARY, accentBlue: PRIMARY, ... }`.

Same pattern: `moneyPositive` → `successA*` / heatmap RGB; `moneyNegative` → danger ladder. Move AnalysisMatrix hardcoded income/expense RGB onto `moneyFlow`.

**M12-06:** export `{ damping: 28, stiffness: 420 }` from `ui/motion` as `toggleSpring` (named exception; motion language stays fade/push/sheet + this). `Toggle.tsx` imports it. Landscape: `useOverlayMount` from `ui/motion/useOverlayMount.ts` so `visible=false` still waits `overlayExitDuration`. Do not convert the switch to `withTiming`.

**Files:** `ui/theme/tokens.ts`, `ui/analysis/AnalysisMatrix.tsx` (heatmap), `tailwind.config.js` only if you touch it (0 `className` in app — do not treat as theme SSOT). `ui/motion/tokens.ts` or `ui/motion/index.ts` + `Toggle.tsx` + `ui/analysis/AnalysisCalendarLandscape.tsx`. `docs/UI.md` — Home tab / Settings Data follow `accentBlue` which **aliases** `primary`. Ledger §5.1: intended SSOT is **derived**. Mark `docs/COLOR-USAGE-AUDIT.md` stale in a sentence.

- [ ] **Step 1:** Test or a tiny node assert: mutating the primary hex constant would change glow rgba (unit-test the helper).
- [ ] **Step 2:** Derive tokens (no screen restyle). Export spring. Calendar mount.
- [ ] **Step 3:** Docs + tracker. `npm test` + typecheck. **Look at the app:** buttons, Home tab, Settings Data, switch still the same blue/bounce.

---

### Task 10: Remaining P3 + leftover P2 honesty

**What to build:** Small correctness/copy leftovers that did not share a primitive with earlier batches.

**Blocked by:** Task 3 if M8-04 was deferred. Otherwise none.

**Finding IDs:** M2-03, M3-02, M3-03, M4-03, M6-03, M8-04 (if deferred), M8-06, M8-07, M9-06, M9-07, M10-04, M10-05, M10-06, M7-06, M12-03 (if deferred).

| ID | Do this |
|---|---|
| M2-03 | Move `formatYearMonthLabel` to `domain/dates` (it already exists in `ui/accounts/accountLedgerChrome.ts`). Analysis calendar + sheet query + homePeriod must use it — no third `MMMM yyyy`. date-fns stays inside domain. |
| M3-02 | Detail tags: do not load-all if a scoped reader exists; else leave a one-line ledger “known N+1”. |
| M3-03 | Remove or stop calling the deprecated cashback helper. |
| M4-03 | Transactions-tab day **Net** = full calendar day (account Recent D3), not the loaded page slice. |
| M6-03 | Add-sub with parent but no sub: copy “Pick a sub-category”, not “need a parent”. Zod `categoryId` required message like amount. |
| M8-06 | Archived pot on template Detail/Edit: show name + grey pill, not a blank account. `listAccountsIncludingArchived`. |
| M8-07 | Do not wire unused pause helper; delete only if unused and tests agree. |
| M9-06 | Delete unused catch-up window helpers; do not filter inbox with them. |
| M9-07 | Keep unused keyword columns for old backups; do not add Settings chips. |
| M10-04 | Excel picker accepts `application/octet-stream` **and** xlsx (copy zip picker). Still validate the workbook. |
| M10-05 | `assertNoSqliteForeignKeyViolations` fail closed if `PRAGMA foreign_key_check` throws. |
| M10-06 | Zip restore: confirm matched entries exist before writing bytes (or write temp). Partial writes must not look like success. Do not roll back `.embackup`. |
| M7-06 | `loadExportData.ts` imports trackers from `@/features/billTracker` barrel. |
| M12-03 | Root `ErrorBoundary` may use tokens + Try again. One boundary. Do not wrap OverlayHost in a parallel crash UI. |

- [ ] **Step 1:** TDD per item that has a pure helper (M2-03, M4-03, M6-03 copy, M10-05).
- [ ] **Step 2:** Implement remaining.
- [ ] **Step 3:** Docs + tracker. Full `npm test` + typecheck.

---

## What this programme does **not** do

- Re-fix exclusive Save on FormFooter / MasterEditorModal / WarningDialog.
- New design system, new hex on screens, NativeWind `className` in `app/`/`ui/`.
- Dump report §7 into the ledger in one commit.
- Close M0 clutter.
- Put Transfers on the Analysis gallery (Q6 A).
- Change Budget archived behaviour (Q2d A).

## Test plan (non-coder)

Do this on the **dev** app (`WM$G - Dev`) after each batch the implementor claims done.

**Batch 1:** You will not see a change on the phone. Ask the implementor: README and the sync-audit doc say schema **29**.

**Batch 2:** Open account notes → Edit → Delete. You should land on the **account**, not a blank notes page. Same for a bill-tracker note. Turn on airplane-style failure only if you can; otherwise trust tests for load-fail Edit.

**Batch 3:** Open Transactions (with rows) and fail a reload if possible — list stays, error + Try again. Same idea on Analysis, Budget, Cards, Recurring, SMS inbox, Settings lists. First open of an empty list can still show the big error card.

**Batch 4:** Card reminder overlay: Save looks like other form Saves; double-tap does not double-write. SMS inbox: double-tap Add opens **one** New screen.

**Batch 5:** Delete an account that had receipt photos; All attachments should not keep ghosts (files gone). Forgot-PIN wipe: grouping and reminder time reset. (Photos: use a throwaway account.)

**Batch 6:** Add from SMS; if something fails you must not see the expense in the ledger **and** the same SMS still sitting as Add. Dismiss with a forced fail (if test-only) should bring the card back.

**Batch 7:** Archive a bank with old spend. Analysis still shows that history (control off). Accounts report includes the grey archived pot and the cards add up. Turn Hide archived **on**: history and that pot disappear **together**. Budget bars still include it. Custom range: no “vs prior +₹”. Cashback list can Load next past 40.

**Batch 8:** Home custom range / Tags / SMS permission: Cancel/Apply/Grant in the **bottom** of the popup, like Search Filters. Settings tiles still open the same screens.

**Batch 9:** The app should **look the same**. Switch still bounces. Wide calendar still opens/closes. (Colour hygiene is for the next restyle.)

**Batch 10:** Add-sub budget with no sub picked: message says pick a sub, not “need a parent”. Excel file from Files app still imports. Template on an archived pot shows the name.

---

## Paste this into the next chat to start Batch 1

```
Implement Batch 1 only from docs/superpowers/plans/2026-08-28-audit-fix-programme.md (Task 1: Docs-only).

Read first: AUDIT_PROGRESS.md, AGENTS.md, AI_LEDGER.md, that plan file.

Rules:
- Docs only. No app/runtime code. No token/motion restyle.
- Do not dump report §7 into the ledger. M1-05 lists helpers that already exist.
- Do not write “keep last paint on refresh fail”, Q2 toggle, or derived primary into the ledger yet.
- Q6 (Transfers off gallery) is leave-as-is — one IMPLEMENTATION sentence if missing.
- Skills: clean-maintainable-code, executing-plans (or subagent-driven-development).
- After: npm run typecheck, update AUDIT_PROGRESS Fix status for this batch’s IDs, stop and wait.
```

---

## Ticket map

Published (agent-ready): `.scratch/audit-fix-programme/issues/01-…` through `12-…`. Paint is split **03 primitive → 04 hubs / 05 Settings-SMS** so one context window can finish. Details and blocking edges: `.scratch/audit-fix-programme/README.md`.
