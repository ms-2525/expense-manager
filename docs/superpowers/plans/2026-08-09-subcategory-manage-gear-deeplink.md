# Subcategory Manage-gear deep-link — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When the **Subcategory** picker sheet gear is tapped (Transaction form + Recurring template), open **Settings → Subcategories** scrolled/highlighted to the **currently selected parent category** group (reuse the existing `?categoryId=` deep link). Category sheet gear + closed pair title gear keep going to **Categories**.

**Architecture:** Extend the shared `masterManagePaths` href helpers (single place for Manage URLs). Split Category vs Subcategory sheet gear callbacks in `TransactionFormCategoryPair` and `RecurringTemplateForm`. Do **not** change `app/settings/subcategories.tsx` scroll logic — it already honors `categoryId` query + highlight. Reopen-after-Manage stays in `useReopenSheetAfterManageGear` (already shipped).

**Tech Stack:** Expo Router · React Native · TypeScript · existing `CenteredOverlay` / `SelectField` gears

## Global Constraints

- Stack truth = `AI_LEDGER.md` + `AGENTS.md` (Expo/RN) — ignore Vite/Zustand skill stub.
- Money/dates/paint/SMS paths untouched.
- Same Manage destination semantics as Categories edit → “Add / view subcategories” (`/settings/subcategories?categoryId=…` + optional `accountId`).
- Closed **Category · Subcategory** FieldLabel gear → still `/settings/categories` (unchanged).
- **Category** open-sheet gear → still `/settings/categories`.
- **Subcategory** open-sheet gear → `/settings/subcategories` (+ `categoryId` when known).
- No category selected on Subcategory gear → bare subcategories list (optional `accountId` only); do not invent a fake id.
- Account-wise masters: pass `accountId` via existing scope/owner resolution (`masterOwnerAccountId`).
- After each code task: relevant `npm test` + `npm run typecheck`.
- User-visible change → update `docs/IMPLEMENTATION.md` in the same change set; architecture/helpers → `AI_LEDGER.md`.
- Do not add Zustand or a second navigation helper family outside `masterManagePaths.ts`.

## Preconditions (already shipped — do not redo)

| Piece | Location | Status |
|-------|----------|--------|
| Open-sheet title gear | `SelectSheetTitle` in `selectSheetStyles.tsx`; used by `SelectField` + `MultiSelectPillRow` | Done |
| Reopen picker after Manage Back | `manageGearReopenGate.ts` + `useReopenSheetAfterManageGear.ts` | Done |
| Subcategories scroll/highlight on `?categoryId=` | `app/settings/subcategories.tsx` (`paramCategoryId` → `pendingScrollIdRef` → `tryScrollToCategory`) | Done |
| Categories → Subcategories deep link pattern | `app/settings/categories.tsx` builds `/settings/subcategories?categoryId=…` | Done |
| CMC fix: delay `router.push` until sheet exit | `useReopenSheetAfterManageGear.pressSheetGear` uses `afterOverlayExit` before `onGearPress` | Done (pre-plan fix) |

---

### Task 1: Pure href helper + tests

**Files:**
- Modify: `ui/components/masterManagePaths.ts`
- Create: `ui/components/__tests__/masterManagePaths.test.ts`

**Interfaces:**
- Consumes: existing `manageHref`, `MasterScope`, Expo `Href`
- Produces:
  - `MANAGE_PATH.subcategories = '/settings/subcategories'`
  - `manageSubcategoriesHref(opts): Href` where opts =
    `{ scope: MasterScope; accountId: string | null; categoryId: string | null }`

- [x] **Step 1: Write the failing tests**
- [x] **Step 2: Run tests — expect FAIL** (helper missing)
- [x] **Step 3: Implement helper**
- [x] **Step 4: Run tests — expect PASS**
- [x] **Step 5: Commit** (only if user asked to commit) — skipped (no commit request)

---

### Task 2: Split Category vs Subcategory sheet gears on Transaction form

**Files:**
- Modify: `ui/components/TransactionFormCategoryPair.tsx`
- Modify: `ui/components/TransactionForm.tsx` (wire `onManageSubcategories`)

**Interfaces:**
- Consumes: `manageSubcategoriesHref` from Task 1; existing `openManage` / `router.push`; `values.categoryId`; `masterScopes.category` (subcategory scope tracks category); `masterOwnerAccountId`
- Produces: CategoryPair props:
  - `onManageCategories: () => void` — closed label + Category sheet
  - `onManageSubcategories: () => void` — Subcategory sheet only

- [x] **Step 1: Update `TransactionFormCategoryPair` props + wiring**
- [x] **Step 2: Wire TransactionForm callback**
- [x] **Step 3: typecheck**
- [x] **Step 4: Commit** (only if user asked) — skipped

---

### Task 3: Same split on Recurring template form

**Files:**
- Modify: `ui/recurring/RecurringTemplateForm.tsx`

**Interfaces:**
- Consumes: `manageSubcategoriesHref`; existing `openManage` / `masterScopes` / `masterOwnerAccountId` / `values.categoryId` / `readOnly`
- Produces: Subcategory `SelectField` `onGearPress` → subcategories deep link; Category sheet + FieldLabel stay on categories

- [x] **Step 1: Import helper**
- [x] **Step 2: Replace Subcategory SelectField gear only**
- [x] **Step 3: typecheck**
- [x] **Step 4: Commit** (only if user asked) — skipped

---

### Task 4: Docs + ledger

**Files:**
- Modify: `docs/IMPLEMENTATION.md` (Master gears table / round-trip notes ~§ transaction form)
- Modify: `AI_LEDGER.md` (mention `manageSubcategoriesHref` next to manage paths / SelectField gear note if present)

- [x] **Step 1: IMPLEMENTATION — update gear destinations**
- [x] **Step 2: AI_LEDGER — one-line helper note**
- [x] **Step 3: Commit** (only if user asked) — skipped

---

### Task 5: Verification

**Files:** none (commands + manual)

- [x] **Step 1: Automated** (run in implementing session)
- [ ] **Step 2: Manual checklist (device/emulator)** — owner verifies on device

---

## Self-review (plan author)

1. **Spec coverage:** Subcategory sheet → Subcategories page ✅; scroll to cat group (reuse existing) ✅; Transaction + Recurring ✅; same reopen behaviour ✅; CMC Fabric navigate-after-close pre-fixed ✅; closed/Category gears unchanged ✅.
2. **Placeholders:** none — concrete code/commands.
3. **Types:** `manageSubcategoriesHref` opts match Task 2/3 call sites; `Href` casts consistent with `manageHref`.

## Out of scope (YAGNI)

- Changing Subcategories screen scroll implementation
- Deep-linking to a **single subcategory edit modal**
- Removing closed FieldLabel gear
- New dependencies
