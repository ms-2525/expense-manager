# Audit Fix Plan — Offline-First + Maintainability

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a first-install experience that always starts Offline (no mode picker), keep Online/onboarding code for later, then clear remaining P0/P1 audit debt without historical DB migrations.

**Architecture:** A single feature flag gates the Offline/Online onboarding UI. When off, first launch auto-persists `offline` and goes straight to tabs. Onboarding screen + Online option stay in the repo. Later phases fix typecheck, dual `data_mode`, privacy/export, and DRY god-file clones. Schema “migration” work is explicitly out of scope (owner: current DB = V1 / first-install bar).

**Tech Stack:** Expo 57 · Expo Router · TypeScript · expo-sqlite · AsyncStorage mode gate · Jest

## Global Constraints

- Do **not** delete onboarding or Online UI/code — hide/skip only.
- First launch: auto-select **offline**; never show the mode picker while the flag is off.
- **Offline bootstrap scope is narrow:** only mode gate + first-route behaviour (`DataModeContext`, `app/index.tsx`, safety on `app/onboarding.tsx`). Do **not** change Settings screens, Settings copy, or any other feature UI for this task.
- Do **not** implement historical SQLite migrations for mid-dev schema versions.
- Prefer smallest change that satisfies the requirement; match existing patterns.
- After each task: `npm run typecheck` and/or relevant `npm test` as noted.
- Update `docs/IMPLEMENTATION.md` when user-visible behaviour changes (PRD §0.1) — for Task 1, only the first-launch / onboarding note.

---

## File map (Phase A — Offline-only bootstrap)

| File | Role |
|------|------|
| `storage/mode/dataModeFlags.ts` (new) | `SHOW_DATA_MODE_ONBOARDING = false` — flip to `true` when Online ships |
| `storage/mode/DataModeContext.tsx` | If no stored mode and flag off → `saveMode('offline')` during boot |
| `app/index.tsx` | Stop redirecting to `/onboarding` when flag off (mode will already be set or still loading) |
| `app/onboarding.tsx` | Keep UI; if flag off and mode set → Redirect tabs; if flag off and somehow reached → auto-offline then redirect (safety) |
| `docs/IMPLEMENTATION.md` | Note: mode picker hidden; first launch auto-offline |
| Audit canvas | Already tracks this decision |

---

### Task 1: Feature flag + auto-offline bootstrap

**Files:**
- Create: `storage/mode/dataModeFlags.ts`
- Modify: `storage/mode/DataModeContext.tsx`
- Modify: `app/index.tsx`
- Modify: `app/onboarding.tsx` (redirect safety only — do not edit Settings)
- Test: `storage/mode/__tests__/dataMode.test.ts` (extend) or new small flag/bootstrap test if needed
- Docs: `docs/IMPLEMENTATION.md` — first-launch note only

**Do not touch for this task:** any `app/settings/**` screen, Settings tiles/copy, Online wording elsewhere, freemium, SMS, Excel, masters, or theme.

- [ ] **Step 1:** Add `export const SHOW_DATA_MODE_ONBOARDING = false` in `storage/mode/dataModeFlags.ts` with a one-line comment: flip true when Online/auth ships; keeps onboarding route for later.

- [ ] **Step 2:** In `DataModeProvider` boot effect: when `getDataMode()` returns null and `SHOW_DATA_MODE_ONBOARDING === false`, call the same path as `saveMode('offline')` (persist + `initializeLocalDatabase('offline')`), then set mode/userId. Do **not** leave `mode === null` in the steady state for first launch.

- [ ] **Step 3:** In `app/index.tsx`: if flag is false, never `Redirect` to `/onboarding` — only loading spinner then `/(tabs)` once mode is non-null (or error handling already present).

- [ ] **Step 4:** In `app/onboarding.tsx`: keep all OPTIONS/UI. At top: if `!SHOW_DATA_MODE_ONBOARDING`, either `<Redirect href="/(tabs)" />` after ensuring offline is saved, or Redirect to index — so deep-linking the route does not show the picker.

- [ ] **Step 5:** Run `npm test -- --testPathPattern=dataMode` and `npm run typecheck`. Confirm fresh install path: no mode screen, lands on Home Offline.

- [ ] **Step 6:** Update `docs/IMPLEMENTATION.md` status for Offline/Online choice: **hidden**; auto-offline first launch; code retained. No Settings section edits unless that doc already ties mode to Settings.

- [ ] **Step 7:** Commit: `Hide data-mode onboarding; auto-select offline on first launch.`

---

### Task 2: Fix typecheck (P0)

**Files:** listed in audit P0-3 (`ledger.tsx`, `workbookIo.ts`, `Toggle.tsx`, `WarningDialog.tsx`, `settingsNavigation.ts`, `SmsInboxHeaderActions.tsx`, `buildTransactionInput.test.ts`)

- [ ] **Step 1:** Run `npm run typecheck`; fix errors one file at a time (separate FlatList vs SectionList refs; Buffer typing; `StyleSheet.absoluteFill`; `React.ReactNode`; correct expo-router types; add missing form fixture fields).

- [ ] **Step 2:** Re-run `npm run typecheck` until exit 0; run `npm test` once.

- [ ] **Step 3:** Commit: `Fix TypeScript errors blocking typecheck.`

---

### Task 3: Single source of truth for data_mode (P0)

**Files:** `storage/mode/dataMode.ts`, `storage/local/db.ts` (`ensureSeeded`), full backup restore path

- [ ] **Step 1:** Decide gate = AsyncStorage until Online ships; on restore, also write `em:data_mode` from restored profile (or force `'offline'` while Online is hidden).

- [ ] **Step 2:** Stop silent profile overwrite from gate when they already match Offline-only policy; document behaviour in IMPLEMENTATION.md.

- [ ] **Step 3:** Add/adjust tests for restore → gate key; run tests; commit.

---

### Task 4: SMS privacy on export/backup (P1)

**Files:** `importExport/excel/exportWorkbook.ts`, full backup columns / serialize

- [ ] **Step 1:** Default Excel export: omit or blank `SMS Text`; full backup: omit `sms_body` or empty it unless an explicit opt-in is added later.

- [ ] **Step 2:** Update export tests; commit.

---

### Task 5: Collapse highest-cost duplication (P1)

Order of leverage (do as separate PRs if preferred):

1. Shared Excel import wizard shell (`excel-import` + `excel-import-masters`)
2. `useProfileSettingField` for currency / date / amount / FY screens
3. Shared amount/type builder core for transaction + recurring forms
4. Extend `SimpleMasterManageScreen` for categories / account-types / subcategories where feasible

Each sub-task: extract → wire both call sites → tests → commit.

---

### Task 6: Carve god files + harden edges (P1, later)

- Split `storage/local/transactions.ts` and `masterScopeConversion.ts` by seam
- Move SMS/catch-up orchestration toward `application/*`
- Fix reorder chain / attachment compensate silent catches
- Unify freemium stubs into one module (or remove dead limit UI until ticket 12)

---

## Out of scope

- Historical schema migrations (v12–v16 mid-dev DBs)
- Implementing Online / Supabase (ticket 11) — only keep code behind flag
- Real freemium paywall (ticket 12) unless explicitly requested

## Done when

- First launch never shows Offline/Online picker; app is Offline
- Onboarding source still exists; flag can re-enable it
- `npm run typecheck` passes
- Canvas audit reflects completed phases as work lands
