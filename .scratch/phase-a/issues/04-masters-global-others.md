# 04 — Masters (Global) + Others + Settings CRUD

**PRD:** A3 · §§12, 27.5–27.10, 28 icons

## Problem Statement

Transactions must pick categories, modes, tags, and payees from controlled lists. Free-typed masters create messy books.

## Solution

Settings CRUD for five master types in **Global** scope: categories, subcategories, payment modes, tags, payees. System **Others** (income + expense) always available, not editable/deletable, no subcategories. Starter seed pack. Optional icons as icon keys, shown once in pickers.

## User Stories

1. As a user, I want to manage categories and subcategories, so that expenses are organized.
2. As a user, I want payment modes (UPI, Cash, …), so that I can record how I paid.
3. As a user, I want tags and payee/payer masters, so that I can classify without free-text chaos.
4. As a user, I want system Others I cannot delete, so that catch-all always exists.
5. As a user, I want starter categories seeded, so that I am not starting from zero.
6. As a user, I want optional icons on masters, so that pickers are scannable.
7. As a user, when I delete a category later, I want txs moved to Others, so that history is preserved.
8. As a user, when I delete mode/payee/tag, I want links cleared (not blocked forever), so that cleanup is possible.

## Implementation Decisions

- Default all five scopes **Global** (§12.8).
- **No create-on-type** on transaction form (form comes in 05); Settings is source of new masters.
- Others: `is_system`; selectable; no edit/delete/subcategories.
- Category delete → warn → reassign txs to Others → delete.
- Payment mode / payee / tag delete → warn → clear / remove links on txs.
- Subcategory delete → null subcategory on txs.
- Icons: store key; display **once** as leading glyph (§12.2, §28).
- Individual scope switches → ticket **06**.

## Testing Decisions

- Others cannot be deleted/edited; delete rules for user masters when txs exist.
- Prefer domain/masters tests over UI-only checks.

## What to build (demoable)

Settings master management + seeds + Others rules enforced.

**Blocked by:** 03 — Accounts end-to-end

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Five master types CRUD in Settings
- [ ] Default scope Global for all types
- [ ] System Others (income + expense) rules enforced
- [ ] Category delete → reassign txs to Others when txs exist
- [ ] Payment mode / payee / tag delete clears links on txs (when txs exist)
- [ ] Subcategory delete nulls subcategory on txs
- [ ] Starter seed pack present
- [ ] Optional icons stored as key; once in pickers
- [ ] Save honesty on master writes (SQLite OK before success)

## Out of Scope

Individual scope conversions (06), searchable dropdowns on txn form (05), master Excel import.

## Further Notes

Exact starter names can be simple defaults; finalize list at build time (PRD open item).
