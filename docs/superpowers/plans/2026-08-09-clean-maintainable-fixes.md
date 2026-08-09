# Clean-maintainable-code fixes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the clean-maintainable-code audit gaps without rewriting the app — docs/guardrails first, then opportunistic modularity/DRY when touching debt areas.

**Architecture:** Keep horizontal layers (`domain` / `storage` / `ui` / thin `app`). Prefer extract-and-re-export splits and shared manage hosts over new frameworks. Stack truth = `AI_LEDGER.md` (Expo/RN), not the generic skill’s Vite/Zustand stub.

**Tech Stack:** Expo SDK ~57 · React Native · TypeScript · Expo Router · NativeWind · expo-sqlite · Zod · date-fns

## Global Constraints

- No user-visible behaviour change unless a task explicitly says otherwise.
- Never remove paint caches or invent a second cache.
- Never recompute balances in screens — `domain/money` + storage APIs only.
- Preserve public export names via barrels when splitting files.
- After each code task: `npm test` (relevant) + `npm run typecheck`.
- Update `AI_LEDGER.md` §6 debt table / modification log when a debt item is closed.
- Do not add Zustand, Vite, or a parallel UI system.

---

## Severity: fix now vs later

| When | Sev | What | Why now/later |
|------|-----|------|----------------|
| **NOW** | P0 process | Guardrails in `AI_LEDGER` + agent discipline (paint/money/SMS/manage/overlays) | ✅ Done 2026-08-09 |
| **NOW** | P0 process | Skill stack override documented | ✅ Done 2026-08-09 |
| **NOW** | P0 verify | Confirm `npm run typecheck` / `npm test` green before structural work | ✅ Done 2026-08-09 (typecheck + 1276 tests) |
| **LATER (next edit)** | P1 | Manage-list forks → shared primitives | Behaviour-identical; only when editing those screens |
| **LATER (next edit)** | P1 | Thick routes → `ui/*` hosts | Same |
| **LATER (next edit)** | P1 | Split god files (`masterScopeConversion`, `RecurringTemplateForm`, …) | High risk if done cold |
| **LATER opportunistic** | P2 | Stray hex → tokens; form tests; tiny DRY helpers | Only when touching those files |
| **DO NOT** | — | Full rewrite, delete paint, new state library | Breaks working money app |

---

## Phase 0 — Docs & verification (FIX NOW)

### Task 0.1: Ledger guardrails (owner session)

**Done when:** `AI_LEDGER.md` has skill override, hazard table, debt table, plan pointer.

- [x] Skill §5 override note at top of Ledger
- [x] Hard AI hazards table in §6
- [x] Known debt table + plan link
- [x] Modification log entry for CMC audit hardening

### Task 0.2: Baseline verification

**Files:** none (commands only)

- [x] Run `npm run typecheck` — must exit 0
- [x] Run `npm test` — must exit 0 (172 suites / 1276 tests, 2026-08-09)
- [x] No failures — Phase 1+ may proceed opportunistically

### Task 0.3: Point AGENTS at Ledger

**Files:** `AGENTS.md`

- [x] `AI_LEDGER.md` listed first in the priority read table
- [x] Stack rule: Ledger over Vite/Zustand skill stub
- [x] AI hazard table mirrored in `AGENTS.md` §3.1
- [x] Verify checklist requires Ledger update on architecture changes
- [x] No behaviour change

### Task 0.4: Living audit pointer

**Files:** `docs/AI-MAINTAINABILITY-AUDIT.md`

- [x] Note CMC Phase 0 complete + plan path (see §8.5)

---

## Phase 1 — Thin + DRY manage screens (FIX LATER — P1, when editing)

Do **one** screen family per PR. Match gold: `app/settings/tags.tsx` + `SimpleMasterManageScreen` / `useManageSortableList`.

### Task 1.1: Account types manage (simplest of the forks)

**Files:**
- Modify: `app/settings/account-types.tsx`
- Reuse: `ui/hooks/useManageSortableList.ts`, `ui/components/ManageSortableList.tsx`, `MasterEditorModal`
- Tests: existing account-type storage tests; add UI/hook test only if logic extracted

- [ ] Read current `account-types.tsx` fully
- [ ] Identify chrome that already matches SimpleMaster / manage hooks
- [ ] Extract only duplicated glue into `ui/masters/` helper if needed — keep credit-card / system-type rules
- [ ] Route becomes thin composition
- [ ] `npm test` + `npm run typecheck`
- [ ] Update Ledger debt row for account-types → done

### Task 1.2: Categories manage

**Files:** `app/settings/categories.tsx`, possibly `ui/masters/*`

- [ ] Same pattern as 1.1; preserve investment flag + subcategory drill
- [ ] Do not force into SimpleMaster if config cannot express rules — extend shared primitives instead of a fifth fork
- [ ] Tests + typecheck; Ledger update

### Task 1.3: Subcategories manage

**Files:** `app/settings/subcategories.tsx`

- [ ] Prefer shared partitioned sortable (`getSortPartition`) already used by manage hook
- [ ] Thin route; tests + typecheck; Ledger update

### Task 1.4: Accounts manage

**Files:** `app/settings/accounts.tsx`, `ui/accounts/AccountTypeGroupingChrome.tsx`

- [ ] Keep grouping chrome; reduce duplicate Sortable/toolbar wiring
- [ ] No balance math changes
- [ ] Tests + typecheck; Ledger update

---

## Phase 2 — Thick routes → UI hosts (FIX LATER — P1, when editing)

Gold shape: `app/(tabs)/analysis.tsx` (~140 lines) + `ui/analysis/*`.

### Task 2.1: Transaction search host

**Files:**
- Create: `ui/transactions/TransactionSearchHost.tsx` (or under `ui/components/` if that matches siblings)
- Modify: `app/transactions/search.tsx` → thin wrapper
- Dedupe: shared `toLedgerLine` / day-delta with `app/(tabs)/transactions.tsx` if still duplicated

- [ ] Move list/filter/sheet orchestration out of route
- [ ] Preserve URL params (`accountId`, `mode=link`)
- [ ] Tests for any extracted pure helpers; typecheck; Ledger update

### Task 2.2: Recurring catch-up host

**Files:** `app/recurring-catch-up.tsx` → `ui/recurring/*`

- [ ] Route only loads + renders host
- [ ] Accept/cancel still call storage APIs; no silent posting
- [ ] Tests + typecheck; Ledger update

### Task 2.3: Excel import / new-transaction (optional follow-ons)

**Files:** `app/settings/excel-import.tsx`, `app/transactions/new.tsx`

- [ ] Only when those files are already being edited for product work
- [ ] Keep SMS autofill behind `features/smsAutofill` seams

---

## Phase 3 — God-file splits (FIX LATER — P1, high care)

Split **without behaviour change**. Same export names. Read full file first.

### Task 3.1: `masterScopeConversion.ts` (~1344)

**Files:** `storage/local/masterScopeConversion.ts` → focused modules + barrel re-exports

- [ ] Inventory public exports used by callers
- [ ] Split by convert direction / preview vs commit if natural
- [ ] Run existing scope conversion tests
- [ ] Typecheck; Ledger debt update

### Task 3.2: `RecurringTemplateForm.tsx` (~1196)

**Files:** `ui/recurring/RecurringTemplateForm.tsx` + section components (mirror TransactionForm split)

- [ ] Extract sections / pure helpers first with tests
- [ ] Shell keeps state wiring
- [ ] Typecheck; Ledger update

### Task 3.3: Other large modules (opportunistic)

Only when editing:

| File | ~LOC | Split hint |
|------|------|------------|
| `ui/analysis/AnalysisMatrix.tsx` | 990 | Presentational vs data mapping |
| `domain/analysis/aggregation.ts` | 852 | Keep pure; split by report kind if tests allow |
| `storage/local/recurringTemplates.ts` | 837 | CRUD vs catch-up accept/cancel |
| `storage/local/db.ts` | 823 | Leave unless migration churn |
| `ui/sms/SmsProvider.tsx` | 641 | Move orchestration toward `application/sms` carefully |

---

## Phase 4 — Polish (FIX LATER — P2)

### Task 4.1: Stray hex → tokens

**Files:** `ui/sms/SmsKeywordChips.tsx`, `ui/sms/notifications.ts`, `ui/cards/notifications.ts`, `ManageSortableList`, `AnalysisCalendar`, `FilterChipStrip`, etc.

- [ ] Add token names in `ui/theme/tokens.ts`
- [ ] Replace locals; no visual redesign beyond matching existing hues
- [ ] Typecheck

### Task 4.2: Tests when splitting forms

- [ ] Add focused tests beside extracted pure helpers (guided entry, patch, seed already exist — extend pattern)

### Task 4.3: DataModeContext location

- [ ] **Skip unless** relocating mode gate for another reason — current `storage/mode` React provider is acceptable debt

---

## Explicitly out of scope

- Full app rewrite / Clean Architecture framework swap
- Removing paint caches
- Implementing freemium paywall (product ticket — not CMC)
- Changing SMS export privacy policy (product decision)
- Deleting `features/smsAutofill` (unless owner asks; follow feature README)

---

## Progress checklist (owner view)

| Phase | Sev | Status |
|-------|-----|--------|
| 0 Docs + verify | P0 now | ✅ Complete 2026-08-09 |
| 1 Manage DRY | P1 later | Not started |
| 2 Thin routes | P1 later | Not started |
| 3 God splits | P1 later | Not started |
| 4 Polish | P2 later | Not started |
