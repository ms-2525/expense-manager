# Expense Manager — AI Maintainability Audit (Living Document)

> **Do not use this file as live truth.** It is a dated audit snapshot.
>
> Live map: [`AI_LEDGER.md`](../AI_LEDGER.md) + [`AGENTS.md`](../AGENTS.md) + [`docs/IMPLEMENTATION.md`](IMPLEMENTATION.md).
> Remaining-opens tracker: [`AUDIT_PROGRESS.md`](../AUDIT_PROGRESS.md).
> Findings: [`docs/COMPREHENSIVE-AUDIT-REPORT.md`](COMPREHENSIVE-AUDIT-REPORT.md).
>
> Unused leftover helpers in near-duplicate §4.3 were deleted 2026-08-28.

**Purpose:** One place where every finding from a full codebase maintainability check lives.  
**Audience:** Future AI agents + the non-coder owner (vibe-coded app via natural language only).  
**How to use:** Agents read this before big refactors. Owner uses §8–9 as a change backlog.  
**Authority:** If this file disagrees with running code, **code wins** — update this file.  
**Related:** Product intent = `PRD/PRD.md`. As-built behaviour = `docs/IMPLEMENTATION.md`. UI chrome = `docs/UI.md`. Agent rules = `AGENTS.md` (**published** from §9 of this audit). Lookalike helpers = `docs/NEAR-DUPLICATE-LOGIC-AUDIT.md` (**document only — do not run a merge pass**).

| Meta | Value |
|------|--------|
| **Started** | 2026-08-07 |
| **Last updated** | 2026-08-09 (CMC Phase 0: AI_LEDGER + AGENTS hazards; typecheck + 1276 tests green) |
| **Audit goal** | Clean / modular / library-first / AI-navigable without breaking a working app |
| **Owner skill level** | Non-coder; all code AI-generated from natural language |
| **Stack** | Expo ~57 · RN 0.86 · TypeScript · Expo Router · NativeWind · expo-sqlite · Zod · date-fns |
| **App size (approx.)** | ~555 non-test source files · ~172 test files · **1276 tests** (2026-08-09) |

---

## 0. How this audit is run (plan)

### 0.1 Principles

1. **Do not rewrite the app.** Recommend small, safe improvements.
2. **Score for AI agents**, not only human senior engineers: can a cold agent find the right file, change one thing, run tests, and not break money/SMS?
3. **One living doc** — this file. Edit it as each part completes; never scatter findings.
4. **Parts are sequential** so context builds: docs → domain → storage → UI → orchestration → tests → recommendations.
5. **Evidence over vibe** — cite paths, line counts, import rules, patterns.

### 0.2 Checklist per part

For every area:

- [ ] What is the public interface (what callers learn)?
- [ ] Is business logic pure / in the right layer?
- [ ] Are files small enough for an AI context window (~400–600 lines ideal; >1000 red)?
- [ ] Libraries used vs custom reinvention?
- [ ] DRY vs accidental abstraction?
- [ ] Tests at the right seam?
- [ ] Docs that tell an agent where to edit?
- [ ] Hazards if an agent “helpfully refactors”?

### 0.3 Parts (execution order)

| Part | Area | Status |
|------|------|--------|
| **A** | Docs, entry points, package, agent onboarding | ✅ Done |
| **B** | `domain/*` purity & modules | ✅ Done |
| **C** | `storage/*` schema, CRUD, barrels, paint caches | ✅ Done |
| **D** | `ui/*` + `app/*` screens, shared chrome | ✅ Done |
| **E** | `application/*`, `capture/*`, `importExport/*`, `features/*` | ✅ Done |
| **F** | Tests, cross-cutting, AI hazards | ✅ Done |
| **G** | Consolidated recommendations + AGENTS.md material | ✅ Done |

### 0.4 Severity legend

| Level | Meaning | Action bias |
|-------|---------|-------------|
| **P0** | Blocks multi-agent safety or easy money bugs | Do soon |
| **P1** | High friction / repeated agent mistakes | Plan next |
| **P2** | Nice cleanup when touching area | Opportunistic |
| **OK** | Keep; document as pattern | Don’t “fix” |
| **Debt** | Known trade-off (often performance) | Don’t remove casually |

---

## 1. Executive summary (for the non-coder owner)

### 1.1 Plain-language verdict

Your app is **not spaghetti**. Earlier AIs already used a real layered architecture (`domain` / `storage` / `ui` / screens), libraries (Zod, date-fns, ExcelJS), and a large as-built inventory (`IMPLEMENTATION.md`). That is rare for pure vibe-coding and is why the app still works.

What hurts **future AIs** most:

1. **Almost empty `AGENTS.md`** — each new agent invents its own rules.
2. **A few huge files** (transactions, transaction form, master scope) that don’t fit in one read.
3. **Some thick screens** that re-implement shared list/form patterns.
4. **Doc lag** (README / inventory dates) so agents trust outdated “next ticket” text.
5. **Two feature styles** (classic layers vs `features/smsAutofill`) without a written rule.

**You should not rebuild the app.** You should: lock agent rules, keep docs honest, split giant files carefully, and reuse existing patterns.

### 1.2 Scores (pragmatic)

| Dimension | Score | One-line |
|-----------|-------|----------|
| Layer separation | **A−** | Domain pure; storage owns SQLite; UI mostly chrome |
| Library-first | **A−** | Zod / date-fns / ExcelJS / Expo packages used correctly |
| DRY / shared UI | **B+** | Simple masters excellent; accounts/categories still custom |
| File size / god modules | **C+** | Several 1000+ line files |
| AI navigability | **B−** | Great IMPLEMENTATION; weak AGENTS; god files |
| Tests as safety belt | **A−** | ~137 tests on money, SMS, Excel, scope |
| Doc currency | **B** | IMPLEMENTATION strong but inventory date lag |

---

## 2. Part A — Docs, entry, stack

### 2.1 Entry & stack (OK)

| Item | Finding |
|------|---------|
| `package.json` | Expo ~57, RN 0.86, Zod, date-fns, exceljs, nativewind, expo-sqlite — solid |
| Root layout `app/_layout.tsx` | Fonts, OverlayHost, DataMode, SmsProvider, PinLock — clear composition |
| Scripts | `test`, `typecheck`, `start`, android helpers — enough for agents |
| `AGENTS.md` / `Agents.md` | **P0 gap** — only “read Expo v57 docs” |
| `README.md` | **P1** — still reads like early Phase A ticket board; tabs/status outdated vs code |
| `docs/IMPLEMENTATION.md` | **OK / best asset** — single as-built inventory (~1600+ lines); layer map §3 |
| `docs/UI.md` | **OK** — chrome rules; last sync date may lag |
| `PRD/*` | Product intent; agents must not treat PRD as “already built” |
| `prototype/**` | Sketch folder **removed 2026-08-28**; do not restore HTML mockups as visual source |
| `features/smsAutofill/README.md` | **OK pattern** — discardable feature + integration list |

### 2.2 Doc map agents should follow

```
Need…                         Read first…
─────────────────────────────────────────────
What exists today              docs/IMPLEMENTATION.md
What product wants later       PRD/PRD.md
How UI must look               docs/UI.md + ui/theme/tokens.ts
How to place new code          AGENTS.md + this audit §8–9
Discardable SMS autofill       features/smsAutofill/README.md
Run / test commands            COMMANDS.md + package.json scripts
```

### 2.3 Part A findings

| ID | Sev | Finding |
|----|-----|---------|
| A1 | P0 | ~~`AGENTS.md` too thin~~ → **fixed** (full guide published 2026-08-07; keep in sync with this audit) |
| A2 | P1 | ~~README ticket narrative outdated~~ → **fixed** 2026-08-07 (current tabs/features) |
| A3 | P1 | IMPLEMENTATION can still lag future uncommitted work — process: update same session as ship |
| A4 | OK | One-file IMPLEMENTATION policy is correct for AI (don’t split) |
| A5 | P2 | Many `docs/superpowers/*` design notes — agents may over-index on old designs |
| A6 | P1 | ~~Doc/schema lag SCHEMA 21 vs 24~~ → **fixed** 2026-08-07 (header + Analysis/autofill/nav sync) |

### 2.4 App route size distribution (evidence)

| Metric | Value |
|--------|------:|
| `app/**/*.tsx` files | 61 |
| Total lines | ~15,356 |
| Average lines / route file | ~252 |
| Routes **> 400** lines | **13** |
| Routes **> 200** lines | 28 |
| Routes **< 100** lines | 13 |

Interpretation: ~20% of route files are “thick hosts.” Prefer thinning those 13 when next edited; many routes are already fine.

---

## 3. Part B — Domain layer

### 3.1 Map

| Module | Role | Tests? |
|--------|------|--------|
| `domain/money` | Minor units, format, balances, calculator, home summary | Yes |
| `domain/dates` | ISO storage, display formats, periods, statement windows | Yes |
| `domain/transactions` | Type rules, search/link, validation helpers | Yes |
| `domain/masters` | Others guards, scope rules | Yes |
| `domain/sms` | Parse, fingerprint, keywords, duplicate heuristics | Yes |
| `domain/recurring` | Patterns, catch-up candidates | Yes |
| `domain/creditCardStatus` | FIFO/CF statement status (pure) | Yes + engineLogic.md |
| `domain/analysis` | Aggregation for reports | Yes |
| `domain/attachments` | Caps, draft, policy, zip plan | Yes |
| `domain/listOrder` | Dense A→Z plans | Yes |
| `domain/pin`, `freemium`, `tags`, `accounts`, `accountNotes` | Smaller pure helpers | Partial/yes |

### 3.2 Purity check (critical for AI)

| Check | Result |
|-------|--------|
| `domain/**` imports `@/storage` | **None found** ✅ |
| `domain/**` imports `@/ui` | **None found** ✅ |
| date-fns used for calendar | **Yes** via `domain/dates` (OK) |
| Some `new Date()` in analysis periods | **Present** — prefer routing through `domain/dates` over time (P2) |

### 3.3 Library-first in domain

| Concern | Approach | Verdict |
|---------|----------|---------|
| Dates | date-fns wrapped | **OK** — don’t reimplement |
| Validation rules | Pure functions + Zod at storage boundary | **OK** |
| SMS parse | Custom domain (bank SMS India-oriented) | **OK** — not a generic npm swap |
| Money | Integer minor units, custom balance math | **OK** — must stay local & tested |

### 3.4 Size / depth notes

| File | ~Lines | Note |
|------|--------|------|
| `domain/dates/homePeriod.ts` | ~656 | Large but pure; consider split by period mode if edited often |
| `domain/analysis/aggregation.ts` | ~600 | Report math; keep pure |
| Most domain files | <400 | Good agent size |

### 3.5 Package-level coverage (domain)

| Package | Src files | Test files | Note |
|---------|----------:|-----------:|------|
| money | 10 | 9 | Excellent |
| dates | 7 | 6 | Excellent |
| attachments | 11 | 9 | Excellent |
| sms | 16 | 8 | Good |
| transactions | 9 | 7 | Good |
| creditCardStatus | 7 | 5 | Good + engineLogic.md |
| masters / listOrder / pin / tags / … | small | mostly yes | OK |
| **freemium** | 2 | **0** | Stub; add tests when ticket 12 real limits |

No root `domain/index.ts` — **OK** (import from `@/domain/<package>` keeps seams clear).

### 3.6 Part B findings

| ID | Sev | Finding |
|----|-----|---------|
| B1 | OK | Domain purity is a **star property** — never break it |
| B2 | P2 | Unify analysis period math on `domain/dates` helpers |
| B3 | OK | `creditCardStatus/engineLogic.md` is excellent agent aid — more of these for hard domains help |
| B4 | P1 | Agents must never put money/date/SMS rules in screens “for speed” |
| B5 | P2 | `domain/freemium` has no tests (acceptable while stub) |
| B6 | OK | Domain only imports other domain packages (money ↔ transactions, dates, masters) — healthy |

---

## 4. Part C — Storage layer

### 4.1 Layout

```
storage/local/   SQLite CRUD, schema, seeds, paint caches, SMS store
storage/mode/    Offline/Online gate (AsyncStorage + context)
storage/sms/     Permission-ask persistence helper
```

### 4.2 Public interface pattern (OK)

- Entity modules: `list/create/update/delete/reorder` + Zod `*InputSchema`
- Barrel: `storage/local/index.ts` re-exports most public API
- Internal seams (should stay internal): `dbWrite`, `denseSortUpdate`, raw DDL in `schema.ts`
- Serial writes: `runDbWrite` / `withDbTransaction`

### 4.3 God files (P0/P1)

| File | ~Lines | Exports / role | Recommendation |
|------|--------|----------------|----------------|
| `transactions.ts` | **thin barrel** | Public re-exports only | ✅ **Split** 2026-08-08 → types / crud / ledger / search / homeMoney |
| `masterScopeConversion.ts` | **~1342** | Global ↔ account-wise convert | Split by master type or phase; keep one entry API |
| `recurringTemplates.ts` | **~621** | Template CRUD only | ✅ Catch-up write extracted to `recurringCatchUp.ts` (2026-08-15) |
| `db.ts` | **~797** | Open, migrate, seed hooks | Document migration rules; avoid drive-by edits |
| `smsHelper.ts` | **~653** | Fingerprints + settings | OK |
| `accounts.ts` | **~645** | Account CRUD | OK |
| `schema.ts` | **~530** | DDL + version | Single source of truth for tables |

### 4.4 `transactions.ts` export surface (evidence of multi-responsibility)

Includes among others: `createTransaction`, `updateTransaction`, `deleteTransaction`, `getAccountLedger`, `listHomeAccountMoneyData`, `listGlobalRecentTransactions`, `listTransactionsForSearch`, `enrichTransactionsAsGlobalRecent`, balance helpers, status labels.

**Natural split (same public names via barrel) — ✅ done 2026-08-08:**

1. `transactionTypes.ts` — schema + mapRow + SQL fragments  
2. `transactionCrud.ts` — create/update/delete + basic reads  
3. `transactionLedger.ts` — account ledger + running balances  
4. `transactionSearch.ts` — link search + global recent + search pool  
5. `transactionHomeMoney.ts` — Home/Settings money aggregates  
6. `transactions.ts` thin re-export (public path unchanged)

### 4.5 Paint caches (Debt / document heavily)

Modules: `*PaintCache.ts`, `paintEpoch.ts`, `paintInvalidation.ts`, `paintLoadTiming.ts`.

| Risk | Rule for agents |
|------|-----------------|
| Stale home/ledger/cards | Always call existing `invalidatePaints*` after writes |
| Double cache systems | Never invent a second cache layer |
| “Simplify loading” | High regression risk — require tests / manual paint check |

### 4.6 Import hygiene

| Check | Result |
|-------|--------|
| App routes import raw `db`/`schema`/`dbWrite` | **Not found** ✅ |
| UI sometimes imports deep paths (`profile`, `ids`, attachment files) | **Present** — prefer barrel when possible (P2) |
| Zod at write | **Yes** on accounts, types, categories, transactions, attachments, … |

### 4.7 Layer inversion found (deeper pass)

| Issue | Detail |
|-------|--------|
| **Storage → UI import** | `storage/local/normalizeMasterIcon.ts` imports `@/ui/emoji/masterEmoji` |
| Why it happened | Comment says “single source” for emoji rules |
| Why it’s a problem | Lower layer depends on UI package; agents may add more UI imports into storage |
| Fix (P1) | Move `normalizeMasterEmoji` to `domain/` or `shared/` (e.g. `domain/masters/icon.ts` or `ui` keeps display-only; storage imports domain) |

### 4.8 Schema ↔ optional feature coupling

`schema.ts` imports `getSmsAutofillCreateStatements` from `features/smsAutofill`.  
Documented as discardable, but **core schema file knows the feature**. Acceptable if discard steps stay in feature README; agents must not add more core→feature imports casually.

### 4.9 Paint invalidation (good locality)

`invalidatePaintsForAccounts` is called from **storage write paths** (`transactions.ts`, `accounts.ts`, attachments) — not from random screens. **OK:** keep invalidation at write boundary so screens don’t forget.

### 4.10 Part C findings

| ID | Sev | Finding |
|----|-----|---------|
| C1 | P0 | ~~Split `transactions.ts` without API change~~ → **fixed** 2026-08-08 |
| C2 | P1 | Split or section-document `masterScopeConversion.ts` |
| C3 | Debt | Paint caches stay; document “do not reinvent” |
| C4 | OK | Barrel + Zod + write queue are solid |
| C5 | P2 | Prefer `@/storage/local` barrel over deep imports in UI |
| C6 | P1 | ~~Fix layer inversion: emoji normalize under ui~~ → **fixed** 2026-08-08 (`domain/masters` + `domain/text/firstGrapheme`) |
| C7 | P1 | ~~Schema version in IMPLEMENTATION must match code~~ → **fixed** (header = 24) |
| C8 | OK | Paint invalidation at storage writes is the right seam |
| C9 | Debt | `features/smsAutofill` tables registered from core `schema.ts` — keep discard list updated |

| Storage local | Count |
|---------------|------:|
| Source modules | ~50 |
| Test files | ~20 |

---

## 5. Part D — UI + app routes

### 5.1 Intended pattern (from IMPLEMENTATION)

- `app/**` = thin composition  
- `ui/components`, hooks, feature folders = shared chrome  
- No money rules in UI beyond display helpers  

### 5.2 Gold-standard thin screen (copy this)

`app/(tabs)/analysis.tsx` (~50 lines of logic): `useAnalysis` + chrome components + router.  
**Agent rule:** new tabs/screens should look like this, not like `settings/accounts.tsx`.

### 5.3 Thick screens (need extraction when next touched)

| Path | ~Lines | What’s heavy |
|------|--------|--------------|
| `app/settings/accounts.tsx` | ~781 | Custom sortable manage + grouping |
| `app/settings/excel-import.tsx` | ~667 | Import wizard |
| `app/settings/subcategories.tsx` | ~662 | Nested manage |
| `app/transactions/search.tsx` | ~655 | Search host |
| `app/recurring-catch-up.tsx` | ~557 | Catch-up actions UI |
| `app/settings/categories.tsx` | ~547 | Custom manage (vs SimpleMaster) |
| `app/accounts/[id]/ledger.tsx` | ~521 | Ledger host |
| `app/transactions/new.tsx` | ~510 | Prefill + SMS + autofill + save |

### 5.4 God UI modules

| Path | ~Lines | Note |
|------|--------|------|
| `ui/components/TransactionForm.tsx` | **~750** shell | ✅ R4: sections + `useTransactionFormOptions`; pure seed/patch/derived |
| `ui/recurring/RecurringTemplateForm.tsx` | **~1182** | Same class of form |
| `ui/analysis/AnalysisMatrix.tsx` | ~776 | Dense report UI |
| `ui/components/TransactionFilterSheet.tsx` | ~771 | Filters |
| `ui/components/TransactionLedgerCard.tsx` | ~695 | Presentation |
| `ui/sms/SmsProvider.tsx` | ~641 | App-wide SMS orchestration (borderline application layer) |
| `ui/hooks/useHomeOverview.ts` | ~603 | Home data orchestration |

### 5.5 Shared patterns worth reusing (OK)

| Pattern | Location |
|---------|----------|
| Simple master manage | `ui/masters/SimpleMasterManageScreen` + configs |
| Manage sortable + A→Z | `useManageSortableList`, `ManageSortableList`, `domain/listOrder` |
| Dialogs | `WarningDialog`, `useNoticeDialog` — not raw `Alert` for product chrome |
| Form footer | `FormFooter` — three `Button` chips |
| Tokens | `ui/theme/tokens.ts` only — no inventing hex |
| Overlay / Modal host | `OverlayHost` — never nest Modal under keyboard scroll |
| Unsaved leave | `useUnsavedLeaveGuard` |

### 5.6 UI → storage coupling

UI correctly talks to storage for CRUD (expected in this architecture).  
Hooks open DB via `openAppDatabase` + `useDataMode` — repeated but clear.

**Not a violation** for this codebase: there is no separate “repository injected into UI” layer beyond storage modules. Adding one would be YAGNI.

### 5.7 UI folder shape (evidence)

| Folder | Src files | Tests | Note |
|--------|----------:|------:|------|
| components | 79 | 13 | Largest; many solid primitives |
| sms | 35 | 5 | Feature chrome heavy |
| analysis | 24 | 2 | Report UIs |
| hooks / navigation / cards / accounts | 9–12 | some | OK |
| attachments / recurring | 7–8 | **0** | Mostly manual/integration coverage |
| masters | 8 | 1 | SimpleMaster pattern **gold** |

### 5.8 Cross-UI quality signals

| Check | Result |
|-------|--------|
| Live `Alert.alert` in app/ui | **None** (only comments: prefer WarningDialog) ✅ |
| Hardcoded hex outside tokens | **Few** (e.g. `accountNotesPadStyles`, `CardsCycleCard`) — P2 → tokens |
| `openAppDatabase` in routes/hooks | **Widespread** — intentional; don’t invent React Query without product need |
| Simple masters DRY | tags/payees/modes/cashback via `simpleMasterConfigs` ✅ |
| Categories/accounts manage | Still custom screens (P1 when next edited) |

### 5.9 Part D findings

| ID | Sev | Finding |
|----|-----|---------|
| D1 | OK | ✅ R4: `TransactionForm` shell + section components + options hook |
| D2 | P1 | Thin out accounts/categories manage screens toward shared manage primitives |
| D3 | P1 | Extract search / catch-up hosts into `ui/*` so routes stay thin |
| D4 | OK | Analysis hub composition is the template |
| D5 | P2 | `SmsProvider` is large — document as intentional app shell, or move orchestration carefully |
| D6 | OK | Tokens + UI.md prevent visual drift if agents obey them |
| D7 | OK | No system Alert.alert product chrome — keep it that way |
| D8 | P2 | Migrate stray hex colors into `tokens.ts` |
| D9 | P2 | Attachments/recurring UI lack unit tests — add when refactoring |

---

## 6. Part E — Application, capture, import/export, features

### 6.1 SMS stack (three layers — good)

| Layer | Path | Job |
|-------|------|-----|
| Capture | `capture/android/*` | OS SMS read/listener/permissions — no product rules |
| Domain | `domain/sms/*` | Pure parse / fingerprint / gates |
| Application | `application/sms/*` | Pipeline: rebuild inbox, live process, sync |
| Storage | `storage/local/smsHelper.ts` | Settings, fingerprints |
| UI | `ui/sms/*` | Provider, inbox chrome, notifications |

**Agent rule:** Never put bank SMS regex in a screen. Never put SQLite in `domain/sms`.

### 6.2 Import / export

| Package | Pattern | Verdict |
|---------|---------|---------|
| `importExport/excel` | validate (no write) → commit; template; export | **Deep module OK** |
| `importExport/fullBackup` | serialize / parse / restore | **OK** |
| `importExport/attachments` | zip + manifest | **OK** |

Large files: `validateImport.ts` (~671), `validateMastersImport.ts` (~523) — acceptable if tests stay; split only if churn high.

### 6.3 Vertical feature: `features/smsAutofill`

| Aspect | Finding |
|--------|---------|
| Isolation | Own domain/application/storage/ui + config + README |
| Discard list | Documented integration points (schema, wipe, sms-helper, new txn) |
| Learning | Confidence thresholds in `config.ts` only |
| Risk | Agents may copy this layout for core features and fragment the app |

**Rule:** `features/*` = optional/discardable experiments. Core product stays horizontal layers.

### 6.4 Part E findings

| ID | Sev | Finding |
|----|-----|---------|
| E1 | OK | SMS layering is a textbook deep design — preserve |
| E2 | OK | Excel validate-then-commit is correct |
| E3 | P1 | Document when to use `features/*` vs classic layers |
| E4 | P2 | Autofill not in full backup is intentional — don’t “fix” without product ask |

---

## 7. Part F — Tests, cross-cutting, AI hazards

### 7.1 Tests

| Fact | Value |
|------|-------|
| Test files | ~137 |
| Style | Co-located `__tests__` next to modules |
| Strength | Money, dates, SMS parse, Excel validate, scope conversion, paint invalidation |
| Gap risk | Giant UI forms less unit-tested (behavior via integration + manual) |

**Agent rule:** After any money/ledger/SMS/import change → `npm test` + `npm run typecheck`.

### 7.2 Cross-cutting OK list

- Few `console.log`s (paint timing + sms warn)  
- No empty catch blocks found in scan  
- TypeScript path alias `@/`  
- Jest maps `@/`  
- Deep module vocabulary in PRD + IMPLEMENTATION  

### 7.3 AI hazard table (print this in AGENTS.md)

| Hazard | Wrong agent move | Right move |
|--------|------------------|------------|
| Balances wrong | Recompute in screen | Use `domain/money` + storage ledger APIs |
| Dates flipped | `new Date(string)` parse | `domain/dates` only |
| Duplicate manage UI | New Sortable from scratch | `useManageSortableList` / SimpleMaster |
| New button colors | Hardcoded hex | `ui/theme/tokens` |
| Modal crash Android | Modal inside scroll | `OverlayHost` / `CenteredOverlay` |
| Stale home numbers | Skip invalidation | `invalidatePaintsForAccounts` |
| Schema “migration” | Hand-edit rows only | Follow `schema.ts` + version notes; dev wipe for hard DDL |
| SMS parse tweak | Edit UI card only | `domain/sms` + tests + fixtures |
| “Clean up” god file | Rewrite logic | File split with **same exports** + green tests |
| Prototype polish | Copy prototype colors | Match shipped `UI.md` |

### 7.4 Prototype / scratch noise

| Path | Agent rule |
|------|------------|
| `prototype/**` | Sketch folder removed 2026-08-28; do not restore HTML mockups as visual source |
| `docs/superpowers/**` | Historical designs; confirm against IMPLEMENTATION |
| `.scratch/**` (if present) | Not runtime |
| `Data import/**` | User data tooling; not app runtime |
| `android/build/**` | Generated; don’t hand-edit |

### 7.5 Part F findings

| ID | Sev | Finding |
|----|-----|---------|
| F1 | OK | Test belt is the non-coder’s safety net — never strip tests to “simplify” |
| F2 | P0 | ~~Hazard table must live in AGENTS.md~~ → **fixed** 2026-08-09 (`AGENTS.md` §3.1 + `AI_LEDGER.md` §6) |
| F3 | P2 | Add targeted tests when splitting transactions/form |

---

## 8. Consolidated recommendations (what to change in the app)

Ordered for a non-coder owning multi-AI workflows. Prefer **docs and splits** over behaviour changes.

### 8.1 Do now (P0) — low behaviour risk

| # | Change | Why | How you’ll know it’s done |
|---|--------|-----|---------------------------|
| R1 | **Write full `AGENTS.md`** from §9 of this doc | Every AI starts the same way | ✅ **Done** 2026-08-07 — root `AGENTS.md` |
| R2 | **Keep this audit file** and update when big refactors land | Single memory for agents | ✅ Living doc exists; update on big refactors |
| R3 | **Split `storage/local/transactions.ts`** into focused modules; re-export same names | AI context + safer edits | ✅ **Done** 2026-08-08 — barrel + 5 modules; 46 tests + typecheck green |
| R4 | **Split `TransactionForm.tsx`** into section components + hooks | Same | ✅ **Done** 2026-08-08 — shell + sections + options hook; pure helpers; tests + typecheck green |

### 8.2 Do next (P1)

| # | Change | Why |
|---|--------|-----|
| R5 | Sync `README.md` to current tabs/features (stop “ticket 04 next”) | ✅ **Done** 2026-08-07 |
| R6 | Fix IMPLEMENTATION header: **SCHEMA_VERSION = 24**, inventory date, lagging sections | ✅ **Done** 2026-08-07 (Analysis/autofill/tabs/nav/layers) |
| R7 | **Move emoji normalize out of UI** so storage does not import `@/ui` (finding C6) | ✅ **Done** 2026-08-08 |
| R8 | Extract thick settings manage (accounts/categories) toward shared manage primitives **when next editing them** | DRY without big-bang |
| R9 | Move search / catch-up bulk logic from `app/*` into `ui/*` hosts | Thin routes |
| R10 | Section or split `masterScopeConversion.ts` | Safer scope work |
| R11 | Explicit rule: `features/*` only for discardable experiments | Avoid architecture fork |

### 8.3 Opportunistic (P2)

| # | Change |
|---|--------|
| R12 | Prefer storage barrel imports in UI |
| R13 | Analysis period helpers via `domain/dates` |
| R14 | More `engineLogic.md`-style notes for SMS parse edge cases |
| R15 | Reduce `SmsProvider` size only with careful application-layer moves |
| R16 | Archive or clearly mark obsolete `docs/superpowers` designs |
| R17 | Stray hex → `tokens.ts`; freemium tests when real limits ship |

### 8.4 Explicitly do NOT

| Don’t | Reason |
|-------|--------|
| Full rewrite / new clean-arch framework | Working money app; rewrite risk |
| Split IMPLEMENTATION into many files | Hurts AI; policy forbids |
| Remove paint caches “to simplify” | UX regressions |
| Replace custom SMS/money with random libs | Domain-specific |
| Delete tests | Removes only safety net |
| Restyle whole app while fixing maintainability | Scope creep |

### 8.5 Suggested phased workplan

```
Phase 1 (docs)     R1✅ R2✅ R5✅ R6✅   ← complete
Phase 2 (layers)   R7✅ emoji · pre-R3 tests ✅ · R3✅ split transactions
Phase 3 (forms)    pre-R4 pure helpers+tests ✅ · R4 TransactionForm UI split ✅
Phase 4 (thin UI)  R8–R10 when touching those screens
Phase 5 (polish)   R11–R17 opportunistic

CMC Phase 0 (2026-08-09) ✅
  AI_LEDGER + AGENTS hazards/stack override
  Plan: docs/superpowers/plans/2026-08-09-clean-maintainable-fixes.md
  Verified: npm run typecheck + npm test (172 suites / 1276 tests)
  Next: CMC Phases 1–4 = same as R8–R17 (opportunistic P1/P2 only)
```

Each phase: **no user-visible behaviour change** unless the task is a product feature.

---

## 9. Material for `AGENTS.md` (draft content to publish)

> Paste/adapt into root `AGENTS.md`. Keep short enough that every agent reads it.

### 9.1 Mission

You are editing a **production personal finance app** (Expo/React Native) fully built by AI from natural language. Prefer **small, correct changes**. Never “improve” money math, dates, or SMS parse without tests.

### 9.2 Read before coding

1. Expo versioned docs: https://docs.expo.dev/versions/v57.0.0/  
2. As-built: `docs/IMPLEMENTATION.md` (especially §3 architecture)  
3. UI: `docs/UI.md` + `ui/theme/tokens.ts`  
4. Maintainability backlog: `docs/AI-MAINTAINABILITY-AUDIT.md`  
5. Product intent (not always built): `PRD/PRD.md`  

### 9.3 Where code goes

| Kind of change | Put it here |
|----------------|-------------|
| Pure rules (money, dates, SMS parse, validation) | `domain/<area>/` |
| SQLite read/write, Zod at write | `storage/local/` |
| Shared UI chrome / forms / hooks | `ui/` |
| Route only (compose + navigate) | `app/` |
| Multi-step orchestration (SMS pipeline) | `application/` |
| OS-only SMS permissions/read | `capture/` |
| Excel / zip backup | `importExport/` |
| Optional discardable experiment | `features/<name>/` + README with integration points |

**Default = horizontal layers.** Use `features/*` only when the feature must be removable without gutting core.

### 9.4 Hard rules

1. **Domain purity:** `domain/**` must not import `storage` or `ui`.  
2. **No inventing balances:** use `domain/money` + storage ledger APIs.  
3. **No inventing dates:** use `domain/dates` (date-fns inside). Storage dates = ISO `YYYY-MM-DD`.  
4. **Zod at write boundaries** for user/import inputs.  
5. **UI tokens only** — no new hex; reuse Button / WarningDialog / FormFooter / Manage* primitives.  
6. **Modals:** portal via OverlayHost; never nest under keyboard-aware scroll.  
7. **Paint caches:** after account-affecting writes, use existing `invalidatePaints*`. Do not add a second cache system.  
8. **Schema:** `storage/local/schema.ts` + `SCHEMA_VERSION` are source of truth. Hard DDL changes often need dev DB wipe (see IMPLEMENTATION).  
9. **User-visible behaviour change** → update `docs/IMPLEMENTATION.md` same change set.  
10. **Verify:** `npm test` and `npm run typecheck` before claiming done.  
11. **Prototypes are not production style.**  
12. **Split don’t rewrite** god files: preserve exports and behaviour; tests green.

### 9.5 Preferred patterns

- Thin screen example: `app/(tabs)/analysis.tsx`  
- Simple masters: `ui/masters/SimpleMasterManageScreen`  
- Manage lists: `useManageSortableList` + `domain/listOrder.planAlphabeticalListOrder`  
- Notices: `useNoticeDialog`  
- SMS changes: domain → application → storage → ui (in that ownership order)

### 9.6 God files (read fully or split; don’t partial-edit blindly)

- `storage/local/transactions.ts` (barrel → types/crud/ledger/search/homeMoney)  
- `ui/components/TransactionForm.tsx` (shell → sections + options hook + pure helpers)  
- `storage/local/masterScopeConversion.ts`  
- `ui/recurring/RecurringTemplateForm.tsx`  

### 9.7 After any change (agent checklist)

- [ ] Right layer?  
- [ ] Existing primitive reused?  
- [ ] Tests / typecheck?  
- [ ] IMPLEMENTATION updated if user-visible?  
- [ ] Paint invalidation if money lists affected?  
- [ ] No drive-by restyle / unrelated refactors?

---

## 10. Evidence appendix (line counts snapshot)

Approx. largest production files (excluding pure tests / prototype):

| Lines | Path |
|------:|------|
| (barrel) | `storage/local/transactions.ts` → types/crud/ledger/search/homeMoney |
| (shell+sections) | `ui/components/TransactionForm.tsx` → TypeChips/HeroSheets/CategoryPair/Secondary/Meta/Overlays + `useTransactionFormOptions` + seed/patch/derived |
| 1342 | `storage/local/masterScopeConversion.ts` |
| 1182 | `ui/recurring/RecurringTemplateForm.tsx` |
| 837 | `storage/local/recurringTemplates.ts` |
| 797 | `storage/local/db.ts` |
| 781 | `app/settings/accounts.tsx` |
| 776 | `ui/analysis/AnalysisMatrix.tsx` |
| 771 | `ui/components/TransactionFilterSheet.tsx` |
| 671 | `importExport/excel/validateImport.ts` |
| 667 | `app/settings/excel-import.tsx` |
| 662 | `app/settings/subcategories.tsx` |
| 656 | `domain/dates/homePeriod.ts` |
| 655 | `app/transactions/search.tsx` |
| 653 | `storage/local/smsHelper.ts` |
| 645 | `storage/local/accounts.ts` |
| 641 | `ui/sms/SmsProvider.tsx` |
| 613 | `ui/excel/excelImportWizardShared.tsx` |
| 603 | `ui/hooks/useHomeOverview.ts` |
| 600 | `domain/analysis/aggregation.ts` |

Largest `app/` routes alone: accounts 781, excel-import 667, subcategories 662, search 655, recurring-catch-up 557, …

---

## 11. Audit log

| Date | What changed in this doc |
|------|--------------------------|
| 2026-08-07 | Created plan; completed Parts A–G in first full pass; recommendations + AGENTS draft material |
| 2026-08-07 | Deeper pass: domain package test matrix; storage→ui emoji inversion; SCHEMA_VERSION 24 vs docs 21; app route size distribution; Alert.alert clean; paint invalidation at write boundary; UI folder stats; refined R-list + phases |
| 2026-08-07 | Published root `AGENTS.md` from §9 (R1 complete). A1 marked fixed. |
| 2026-08-07 | Phase 1 docs: README rewrite (R5); IMPLEMENTATION schema 24 + Analysis/SMS autofill/tabs/nav/layer diagram (R6); UI.md catch-up route note. |
| 2026-08-08 | R7: `normalizeMasterEmoji` + `firstGrapheme` → domain; storage imports domain only; UI keeps picker + re-exports. |
| 2026-08-08 | Pre-R3: expanded `storage/local/__tests__/transactions.test.ts` (46 tests) covering public transaction APIs before file split. |
| 2026-08-08 | **R3 done:** split `storage/local/transactions.ts` into `transactionTypes`, `transactionCrud`, `transactionLedger`, `transactionSearch`, `transactionHomeMoney`; thin barrel re-exports same public API. 46 tests + typecheck green. |
| 2026-08-08 | **Pre-R4:** extracted pure `transactionFormSeed` / `transactionFormPatch` / `transactionFormDerived`; form wired to them; expanded `buildTransactionInput` + new patch/seed/derived tests (logic failure modes locked). R4 UI section split not started. |
| 2026-08-08 | **R4 done:** split `TransactionForm.tsx` into section components (`TypeChips`, `HeroSheets`, `CategoryPair`, `SecondaryFields`, `MetaSection`, `Overlays`), `useTransactionFormOptions`, `transactionFormOptionLabels`; shell keeps state/save/leave/guided. Same public exports. transactionForm* + buildTransactionInput tests + typecheck green. |
| 2026-08-08 | **Test belt expansion:** pure-domain/storage/UI gap fill — freemium, recurring template rules, firstGrapheme, card classify, masterListWhere, denseSort, linkParticipants, SMS pipeline/amount extras, form option labels, analysis period clamps, etc. Suite **141 → 158** files, **1085 → 1151** tests (all green). |

---

## 12. Owner decision prompts (optional)

When ready, tell an agent:

1. “Implement Phase 1 from `docs/AI-MAINTAINABILITY-AUDIT.md` §8.5” → AGENTS.md + README/IMPLEMENTATION sync  
2. “Implement Phase 2 R3 only — split transactions storage, no behaviour change”  
3. “Implement Phase 2 R4 — split TransactionForm, no behaviour change”  

Always: **tests + typecheck green; no product redesign.**
