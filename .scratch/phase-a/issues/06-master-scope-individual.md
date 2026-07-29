# 06 — Master scope Global ↔ Individual

**PRD:** A5 · §§12.7, 12.8, 12.10, 9.5, 27 master_scope_settings, 28.13  
**Blocked by:** 05 — Transactions + running balances + transfers  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.13**

## Problem Statement

Some users want masters shared across all accounts; others want per-account lists. Switching scope must re-point history safely with clear warnings. Scope controls live on a Settings **detail** tile, not expanded on root Settings.

## Solution

Five independent scope switches. Global→Individual clones masters to each account and re-points txs. Individual→Global merges unique names and re-points. Dropdown resolution by account per txn type. New accounts under Individual start empty (except Others). Subcategories stay **category-specific** after clone (parent graph preserved).

## User Stories

1. As a user, I want separate category lists per account, so that a card and a bank do not share the same clutter.
2. As a user, I want to switch back to Global, so that I can simplify lists later.
3. As a user, I want warnings before conversion, so that I understand data will be rewritten.
4. As a user, I want expense dropdowns to use the outflow account’s masters when Individual, so that picks are valid.
5. As a user, I want income dropdowns to use the inflow account when Individual, so that picks are valid.
6. As a user, I want transfer mode/tags/payee from the outflow account when Individual, so that transfer rules stay consistent.
7. As a user, I want Others always available, so that catch-all never disappears.
8. As a user with a new account under Individual, I want empty user masters (except Others), so that I build lists intentionally.
9. As a user, I want Master scope as a Settings tile I open, so the main Settings screen stays clean.

## Implementation Decisions

- **Library-first (§5.8 / §19.1):** use shared **Toggle** chrome for scope switches; no custom switch reinvented. Domain owns conversion pure logic.
- Five switches on a **Settings detail tile** under Masters (e.g. **Master scope**) per §12.10 / §28.7 — not five expanded controls on root Settings.
- Conversions per §12.8 with warnings; unique name rules per type.
- Dropdown resolution matrix §12.8.
- Subcategories remain **category-specific** after clone (parent `category_id` still required; clone graph category→subs per account).
- New account behavior §9.5.
- Domain: `domain/masters` owns conversion; storage commits transactionally where possible.
- Save honesty on switch apply.
- Preserve relative **`sort_order`** / renumber densely per account when cloning (§12.9).

## Testing Decisions

- Conversion re-points FKs; new account under Individual empty except Others.
- Prefer automated conversion tests (§19.4 #6).
- Subcategory still under correct parent after clone.

## What to build (demoable)

Settings Masters → Master scope tile → five switches + both conversions + correct dropdown resolution.

## Acceptance criteria

- [ ] Five scope switches on a Settings **drill-in** screen (tile under Masters group; §12.10)
- [ ] Global → Individual: warn, clone to each account, re-point txs (including subcategories under parents)
- [ ] Individual → Global: warn, unique names become global, re-point, remove redundant individuals
- [ ] Dropdown resolution per §12.8 by txn type
- [ ] New account under Individual: empty user lists except Others
- [ ] Others always available; still **no** subcategories under Others
- [ ] Failures visible; no silent partial conversion

## Out of Scope

Changing default seeds, multi-currency, master Excel import.

## Further Notes

May ship slightly after or before 07/08; must not block Excel if Global-only path already works — but Individual must be done before claiming full Phase A masters.
