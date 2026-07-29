# 04 — Masters (Global) + Others + Settings CRUD

**PRD:** A3 · §§12, 12.7, 12.9, **12.10**, 27.5–27.10, 28 icons / form chrome / 28.11 list order / **28.13**  
**Blocked by:** 03 — Accounts end-to-end  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.11**  
**Note:** Prefer patterns from **03b** (list order + manage chrome) if 03b already shipped; otherwise implement §12.9 here for masters. Settings **tiles** under Masters group per §12.10 (if 08 shell not yet present, still use drill-in routes — never dump full lists on root Settings).

## Problem Statement

Transactions must pick categories, modes, tags, and payees from controlled lists. Free-typed masters create messy books. Users also need to **control the order** of those lists so forms show options in a preferred sequence. Settings must stay navigable: **groups → tiles → detail**, not a wall of masters on one screen.

## Solution

Settings **Masters** group with **one tile per list** → detail CRUD screens for: categories (with **category-specific subcategories**), payment modes, tags, payees. System **Others** (income + expense) always available, not editable/deletable, no subcategories. Starter seed pack. Optional icons as **icon keys** (not account emoji), shown once in pickers. Prefer shared form chrome from **§28.7**.

**Subcategories (§12.7):** always belong to **one parent category**. Manage under the category (or after choosing parent). Not a flat global subcategory list without parent. Picker later (05) filters by selected category.

**List order (§12.9) on every master manage screen:**

- Required **`sort_order`** on categories, subcategories, payment_modes, tags, payees  
- Subcategory order is **within parent category**  
- **A→Z** / **Z→A** one-shot buttons rewrite order  
- **Drag-and-drop** rearrange; persist on drop  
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

- Default all five scopes **Global** (§12.8).
- **No create-on-type** on transaction form (form comes in 05); Settings is source of new masters.
- Others: `is_system`; selectable; no edit/delete/subcategories.
- Category delete → warn → reassign txs to Others → delete.
- Payment mode / payee / tag delete → warn → clear / remove links on txs.
- Subcategory delete → null subcategory on txs.
- **Category-specific subcategories:** `category_id` required; manage nested under parent; enforce parent match on write.
- **Settings IA:** §12.10 — Masters group tiles → list detail screens (not expanded on root).
- **Icons:** masters store **icon keys**; display **once** as leading glyph (§12.2, §28). Do **not** reuse account **emoji** rules for masters.
- Form UX: reuse §28.7 patterns where practical (FieldLabel, footer pills) — do not invent a third chrome system.
- **List order:** implement §12.9 + §28.11 for all five master types; list APIs always `ORDER BY sort_order, name` (subcategories scoped by `category_id`).
- Individual scope switches → ticket **06** (when cloning, preserve relative order / reassign dense sort_order per account).

## Testing Decisions

- Others cannot be deleted/edited; delete rules for user masters when txs exist.
- A→Z / Z→A rewrite sort_order; drag persists; list order stable.
- Prefer domain/masters tests over UI-only checks.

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
- [ ] Each master list has `sort_order`; subcategories ordered **within parent**; manage UI **A→Z** / **Z→A** + **drag**
- [ ] List reads for pickers ordered by `sort_order` (ready for ticket 05)
- [ ] Save honesty on master writes and reorder (SQLite OK before success)

## Out of Scope

Individual scope conversions (06), searchable dropdowns on txn form (05), master Excel import, changing account emoji model.  
**Account types** are **not** this ticket — see **03b** (separate list; name-as-key; not a master scope).

## Further Notes

Exact starter names can be simple defaults; finalize list at build time (PRD open item).  
**Canonical:** **PRD v4.11**.  
**Handoff:** “Implement ticket 04; PRD §12 / §12.7 / §12.9 / §12.10 / §27.6–27.10 / §28.11 / §28.13 win.”
