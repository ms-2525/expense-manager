# 06 — Master scope Global ↔ Individual

**PRD:** A5 · §12.8, §9.5, §27 master_scope_settings

## Problem Statement

Some users want masters shared across all accounts; others want per-account lists. Switching scope must re-point history safely with clear warnings.

## Solution

Five independent scope switches. Global→Individual clones masters to each account and re-points txs. Individual→Global merges unique names and re-points. Dropdown resolution by account per txn type. New accounts under Individual start empty (except Others).

## User Stories

1. As a user, I want separate category lists per account, so that a card and a bank do not share the same clutter.
2. As a user, I want to switch back to Global, so that I can simplify lists later.
3. As a user, I want warnings before conversion, so that I understand data will be rewritten.
4. As a user, I want expense dropdowns to use the outflow account’s masters when Individual, so that picks are valid.
5. As a user, I want income dropdowns to use the inflow account when Individual, so that picks are valid.
6. As a user, I want transfer mode/tags/payee from the outflow account when Individual, so that transfer rules stay consistent.
7. As a user, I want Others always available, so that catch-all never disappears.
8. As a user with a new account under Individual, I want empty user masters (except Others), so that I build lists intentionally.

## Implementation Decisions

- Five switches in Settings: category, subcategory, payment mode, tag, payee.
- Conversions per §12.8 with warnings; unique name rules per type.
- Dropdown resolution matrix §12.8.
- New account behavior §9.5.
- Domain: `domain/masters` owns conversion; storage commits transactionally where possible.
- Save honesty on switch apply.

## Testing Decisions

- Conversion re-points FKs; new account under Individual empty except Others.
- Prefer automated conversion tests (§19.4 #6).

## What to build (demoable)

Scope switches + both conversions + correct dropdown resolution.

**Blocked by:** 05 — Transactions + running balances + transfers

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Five scope switches in Settings
- [ ] Global → Individual: warn, clone to each account, re-point txs
- [ ] Individual → Global: warn, unique names become global, re-point, remove redundant individuals
- [ ] Dropdown resolution per §12.8 by txn type
- [ ] New account under Individual: empty user lists except Others
- [ ] Others always available
- [ ] Failures visible; no silent partial conversion

## Out of Scope

Changing default seeds, multi-currency, master Excel import.

## Further Notes

May ship slightly after or before 07/08; must not block Excel if Global-only path already works — but Individual must be done before claiming full Phase A masters.
