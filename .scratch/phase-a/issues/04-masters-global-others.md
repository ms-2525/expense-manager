# 04 — Masters (Global) + Others + Settings CRUD

**PRD:** A3 · §§12, 12.7, 12.9, **12.10**, 27.5–27.10, 28.0, 28.4–28.5, 28.7, 28.11  
**Blocked by:** 03 — Accounts end-to-end  
**Status:** implemented  
**Canonical:** **PRD v4.14**  
**Clean-code:** follow **Agent implementation guide** below (from `/clean-maintainable-code` audit).  
**Note:** Prefer patterns from **03b** (list order + manage chrome + SelectField/Toggle + soft footers + **WarningDialog**) — already shipped. Settings **tiles** under Masters group per §12.10 (if 08 shell not yet present, still use drill-in routes — never dump full lists on root Settings).  
**Already in repo (seams):** `domain/masters`, storage CRUD for categories/subcategories/modes/tags/payees, `masterSeeds.ts`, `ensureStarterMasters`, dense sort for all master tables — finish Settings manage **UI** + wire seeds on open.

## Problem Statement

Transactions must pick categories, modes, tags, and payees from controlled lists. Free-typed masters create messy books. Users also need to **control the order** of those lists so forms show options in a preferred sequence. Settings must stay navigable: **groups → tiles → detail**, not a wall of masters on one screen.

## Solution

Settings **Masters** group with **one tile per list** → detail CRUD screens for: categories (with **category-specific subcategories**), payment modes, tags, payees. System **Others** (income + expense) always available, not editable/deletable, no subcategories. Starter seed pack. Optional icons as **icon keys** (not account emoji), shown once in pickers. Prefer shared form chrome from **§28.4–28.5**.

**Subcategories (§12.7):** always belong to **one parent category**. Manage under the category (or after choosing parent). Not a flat global subcategory list without parent. Picker later (05) filters by selected category.

**List order (§12.9) on every master manage screen:**

- Required **`sort_order`** on categories, subcategories, payment_modes, tags, payees  
- Subcategory order is **within parent category**  
- **A→Z** / **Z→A** one-shot buttons rewrite order  
- **Drag-and-drop** rearrange; persist on drop — **library-first** (reuse **`react-native-sortables`** or compare and pick a better fit)  
- New items append at end  
- Others is reorderable but not deletable

## User Stories

1. As a user, I want to manage categories and **their** subcategories, so that expenses are organized under the right parent.
2. As a user, I want payment modes (UPI, Cash, …), so that I can record how I paid.
3. As a user, I want tags and payee/payer masters, so that I can classify without free-text chaos.
4. As a user, I want system Others I cannot delete, so that catch-all always exists.
5. As a user, I want starter categories seeded, so that I am not starting from zero.
6. As a user, I want optional icons on masters, so that pickers are scannable.
7. As a user, when I delete a category later, I want txs moved to Others, so that history is preserved.
8. As a user, when I delete mode/payee/tag, I want links cleared (not blocked forever), so that cleanup is possible.
9. As a user, I want A→Z / Z→A and drag order on each master list, so that form pickers show my preferred sequence.
10. As a user, I want Masters as Settings tiles I open, so that the main Settings screen stays clean.

## Implementation Decisions

- **Library-first (§5.8 / §19.1 / §28.0):** drag reorder via a maintained list library; Zod at write boundaries; do **not** invent custom drag engines, custom icon-picker frameworks, or ad-hoc reorder math when helpers already exist from **03b**. If several libraries fit, compare Expo/Android/theme/maintenance and pick the best.
- Default all five scopes **Global** (§12.8).
- **No create-on-type** on transaction form (form comes in 05); Settings is source of new masters.
- Others: `is_system`; selectable; no edit/delete/subcategories.
- Category delete → warn → reassign txs to Others → delete.
- Payment mode / payee / tag delete → warn → clear / remove links on txs.
- Subcategory delete → null subcategory on txs.
- **Category-specific subcategories:** `category_id` required; manage nested under parent; enforce parent match on write.
- **Settings IA:** §12.10 — Masters group tiles → list detail screens (not expanded on root). **Accounts** and **Account types** tiles already exist from **03/03b** — keep them in the same Masters group.
- **Icons:** masters store **icon keys**; display **once** as leading glyph (§12.2, §28). Do **not** reuse account **emoji** rules for masters.
- Form UX: reuse §28.4–28.5 patterns (FieldLabel, SelectField where single-select, soft semantic Cancel / Delete / Save, **WarningDialog** for deletes) — do not invent a third chrome system.
- **List order:** implement §12.9 + manage-list row recipe for all five master types; list APIs always `ORDER BY sort_order, name` (subcategories scoped by `category_id`).
- Account-wise scope switches → ticket **06** (when cloning, preserve relative order / reassign dense sort_order per account).

## Testing Decisions

- Others cannot be deleted/edited; delete rules for user masters when txs exist.
- A→Z / Z→A rewrite sort_order; drag persists; list order stable — **assert on re-read from storage**, not stale in-memory row objects.
- Prefer domain/masters + storage tests over UI-only checks.

## What to build (demoable)

Settings **Masters** tiles → master management screens + seeds + Others rules + list order controls; subcategories only under a parent category.

## Acceptance criteria

- [ ] Masters appear as **Settings group tiles** (drill-in); not full lists on root Settings (§12.10)
- [ ] Categories / payment modes / tags / payees CRUD on **detail** screens
- [ ] Subcategories are **category-specific** (parent required; manage under category; no free-floating global-only list)
- [ ] Default scope Global for all types
- [ ] System Others (income + expense) rules enforced; **no** subcategories under Others
- [ ] Category delete → reassign txs to Others when txs exist
- [ ] Payment mode / payee / tag delete clears links on txs (when txs exist)
- [ ] Subcategory delete nulls subcategory on txs
- [ ] Starter seed pack present
- [ ] Optional icons stored as **key** (not account emoji); once in pickers
- [ ] Each master list has `sort_order`; subcategories ordered **within parent**; manage UI **A→Z** / **Z→A** + **library drag**
- [ ] List reads for pickers ordered by `sort_order` (ready for ticket 05)
- [ ] Footer chrome: soft semantic Cancel / Delete / Save where CRUD footers exist (§28.4–28.5); deletes use WarningDialog
- [ ] Save honesty on master writes and reorder (SQLite OK before success; **no silent catch** on drag persist)
- [ ] Reuses **ManageListToolbar** + **buildDenseSortOrderUpdate** (or extended equivalents) — no copy-paste of accounts/types reorder SQL
- [ ] No hand-rolled drag/calendar engines — library-first per §19.1
- [ ] Domain/storage seams: no money math or SQL in screen components

## Out of Scope

Account-wise scope conversions (06), searchable dropdowns on txn form (05), master Excel import, changing account emoji model.  
**Account types** are **not** this ticket — see **03b** (separate list; name-as-key; not a master scope).

## Further Notes

Exact starter names can be simple defaults; finalize list at build time (PRD open item).  
**Canonical:** **PRD v4.14**.  
**Handoff:** “Implement ticket 04 per the Agent implementation guide; PRD §12 / §12.7 / §12.9 / §12.10 / §27.6–27.10 / §27.16 / §28.0 / §28.4 / §28.7 / §28.15 win.”

---

# Agent implementation guide (clean / maintainable code — read first)

From `/clean-maintainable-code` audit of the shipped codebase. **Product rules still live in `PRD/PRD.md` v4.13.** This section tells implementers *how* to structure ticket 04 so it stays maintainable when 05–10 land.

## Mandatory principles

| Principle | Apply here |
|-----------|------------|
| **Libraries first** | `react-native-sortables` (or better candidate after compare) for drag; **Zod** at write boundaries; **date-fns** only if date helpers needed — no custom drag engine, no custom icon framework. |
| **KISS / YAGNI** | Global scope only. No Individual conversion, no Excel masters, no generic “plugin” master framework. Five list types can share helpers without a mega abstraction. |
| **UI ≠ domain ≠ storage** | Screens call `storage/local` + maybe `domain/masters`; never SQL or delete-reassign rules inside JSX. |
| **DRY (abstract at 3rd use)** | Accounts + account types already use the same manage chrome — **this ticket is the 3rd+ manage list**. Extract or reuse; do not paste a 4th copy of toolbar/sortable grid. |
| **Fail fast** | Zod/domain validate on create/rename/delete; unique-name → user-facing message via existing helpers. |
| **No silent catch** | Drag reorder persist must surface error + reload (pattern already on Settings → Accounts / Account types). |
| **One file, one job** | Avoid 1000-line god screens. Prefer thin screen + shared list shell + storage module per table (or one `masters` module with clear sub-exports). |

## Reuse before inventing (already in repo)

| Existing module | Use for |
|-----------------|---------|
| `ui/components/ManageListToolbar` | Sort: **A→Z** / **Z→A** + Add on every master manage screen |
| `storage/local/denseSortUpdate.ts` → `buildDenseSortOrderUpdate` | Dense `sort_order` UPDATE after drag / A→Z. **Extend** the table union for master tables (`categories`, `subcategories`, `payment_modes`, `tags`, `payees`) — do not reimplement CASE/WHEN SQL. |
| `domain/listOrder` (`assignDenseSortOrders`, `applyAlphabeticalSortOrders`, `nextSortOrder`) | Pure order math only |
| `storage/local/sqliteErrors` (`isUniqueConstraintError`, `userFacingErrorMessage`) | Duplicate name / constraint mapping |
| `storage/local/dbWrite` (`runDbWrite`, `withDbTransaction`) | Writes + cascades (delete → reassign txs) |
| `ui/components/SelectField`, `Toggle`, `Button` (warning/danger/success), `FieldLabel`, `TextField` | CRUD modals/forms — same chrome as account types |
| Settings → Accounts / Account types screens | **Pattern reference** for Sortable.Grid, optimistic drag, error reload — prefer a **shared manage-list shell** rather than cloning whole files |

## Suggested seams for this ticket

```
domain/masters/          # pure: Others rules helpers, category↔sub validation, delete side-effect plan (optional)
storage/local/
  categories.ts          # or masters/*.ts — list/create/update/delete/reorder + sort_order
  subcategories.ts       # always requires parent category_id
  paymentModes.ts
  tags.ts
  payees.ts
  denseSortUpdate.ts     # extend table/idColumn allowlist
ui/components/
  ManageListToolbar.tsx  # already shared
  ManageSortableList.tsx # NEW if 3rd screen needs it — Sortable.Grid chrome once
app/settings/
  categories.tsx         # + nested subcategories manage
  payment-modes.tsx
  tags.tsx
  payees.tsx
```

**Deep modules:** callers use e.g. `listCategories(db, userId)`, `reorderCategories(...)`, `deleteCategory(...)` — never raw SQL from `app/`.

## Implementation order (keep green)

1. Schema migration: ensure **`sort_order`** on master tables (ticket 02 baseline may lack them) + seed starter pack + Others.
2. Storage CRUD + reorder for **one** master (e.g. payment modes) using denseSortUpdate + tests.
3. Shared UI: ManageListToolbar + Sortable list shell; wire first screen.
4. Repeat for tags, payees, categories; subcategories last (parent-scoped order).
5. Settings Masters tiles for each list (alongside existing Accounts / Account types).
6. Domain tests for delete reassign / clear rules.

## Explicit anti-patterns for this ticket

- Copy-pasting Accounts toolbar or CASE/WHEN reorder SQL into five new files  
- Hand-rolled drag-and-drop or month calendar  
- Free-floating subcategories without `category_id`  
- Expanding full master tables on **root** Settings  
- Floating-point money (N/A for masters but don’t introduce float “sort keys”)  
- Silent `catch {}` after reorder persist  
- Returning A→Z results with **stale in-memory `sortOrder`** — re-read from DB after rewrite (see `sortAccountsAlphabetically` / fixed `sortAccountTypesAlphabetically`)  
- Mixing account **emoji** model into master icon **keys**  
- God file that owns all five masters UI + SQL  

## Done when

Acceptance criteria above are met, domain/storage tests green, phone smoke on manage lists (drag, A→Z, CRUD, Others locked), and **05** can call `ORDER BY sort_order` list APIs without touching master UI.
