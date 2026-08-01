# 06 — Master scope Global ↔ Individual

**PRD:** A5 · §§12.7, 12.8, 12.10, 9.5, 27 master_scope_settings, 28.13  
**Blocked by:** 05 — Transactions + running balances + transfers  
**Status:** implemented  
**Canonical:** **PRD v4.17** (ticket supersedes older “five switches” wording — cashback rates are a master)

## Problem Statement

Some users want masters shared across all accounts; others want per-account lists. Switching scope must re-point history safely with clear warnings. Scope controls live on a Settings **detail** tile, not expanded on root Settings.

## Solution

**Five product scope switches** (categories & subcategories share one; plus payment modes, tags, payees, cashback rates). Global→Individual clones masters to each account and re-points txs where FKs exist. Individual→Global merges unique identities and re-points. Dropdown / chip resolution by account per txn type. New accounts under Individual start empty (except Others). Subcategories stay **category-specific** after clone (parent graph preserved). Category and subcategory scope rows always flip together.

| Master type | `master_type` key | Unique identity when merging |
|-------------|-------------------|------------------------------|
| Categories | `category` | name (+ kind rules) |
| Subcategories | `subcategory` | name under parent category |
| Payment modes | `payment_mode` | name |
| Tags | `tag` | name |
| Payees | `payee` | name |
| **Cashback rates** | **`cashback_rate`** | **`percent_bp`** (not name) |

As-built already seeds **6** `master_scope_settings` rows (all `global`) and `cashback_rates.account_id` for Account-wise later (`SCHEMA_VERSION` 7+; `MASTER_TYPES` in `storage/local/seed.ts`).

## User Stories

1. As a user, I want separate category lists per account, so that a card and a bank do not share the same clutter.
2. As a user, I want to switch back to Global, so that I can simplify lists later.
3. As a user, I want warnings before conversion, so that I understand data will be rewritten.
4. As a user, I want expense dropdowns to use the outflow account’s masters when Account-wise, so that picks are valid.
5. As a user, I want income dropdowns to use the inflow account when Account-wise, so that picks are valid.
6. As a user, I want transfer mode/tags/payee from the outflow account when Account-wise, so that transfer rules stay consistent.
7. As a user, I want cashback % chips on the form to follow the relevant account’s rates when cashback scope is Account-wise, so that each account can have its own quick-picks.
8. As a user, I want Others always available, so that catch-all never disappears.
9. As a user with a new account under Individual, I want empty user masters (except Others), so that I build lists intentionally.
10. As a user, I want Master scope as a Settings tile I open, so the main Settings screen stays clean.

## Implementation Decisions

- **Library-first (§5.8 / §19.1):** use shared **Toggle** chrome for scope switches; no custom switch reinvented. Domain owns conversion pure logic.
- **Five switches** on a **Settings detail tile** under Masters (e.g. **Master scope**) per §12.10 / §28.7 — not expanded controls on root Settings. Types: **Categories & subcategories** (paired), payment_mode, tag, payee, **cashback_rate**. DB still stores six `master_scope_settings` rows; category + subcategory are always converted and set together.
- Conversions per §12.8 with warnings; unique identity rules **per type** (names for most masters; **`percent_bp`** for cashback rates).
- Dropdown resolution matrix §12.8 for category / mode / tags / payee.
- **Cashback rates special case:** transactions store **`cashback_percent_bp` (the number)**, not a FK to `cashback_rates`. Global↔Individual conversion **clones/merges rate rows** and scopes manage lists + form chips by account; it does **not** rewrite historical `cashback_percent_bp` on txs (the stored % remains valid without a master FK). Form resolution when Account-wise: use rates for the same account that owns other money-side masters for that txn type (expense → outflow; income → inflow; transfer → outflow).
- Subcategories remain **category-specific** after clone (parent `category_id` still required; clone graph category→subs per account).
- New account behavior §9.5: for each type still **Global**, shared lists; for each type **Individual**, empty user lists except system **Others** (categories). Cashback under Individual: new account starts with **empty** rate list (no auto-copy of 1–5% starters unless product later decides otherwise — default = empty user list like tags/payees pattern).
- Domain: `domain/masters` owns conversion; storage commits transactionally where possible. Reuse existing `cashback_rates` storage + `account_id` column; do not invent a parallel rates table.
- Save honesty on switch apply.
- Preserve relative **`sort_order`** / renumber densely per account when cloning (§12.9).

### Manage UI when Account-wise — **Option A (locked)**

Prototype: `prototype/master-scope/index.html` · owner chose **Option A only**.

When a master type is **Global**, tile opens the manage list directly (today).

When that type is **Individual**:

```
Settings → Masters → [Categories | Modes | Tags | Payees | Cashback rates]
        → Choose account (intermediate list of accounts)
        → Manage list for that account only
```

- Subcategories still go through parent category after the account is chosen.
- Form gear deep-link: if `accountId` is known, **skip** the intermediate picker and open that account’s list; otherwise show the account picker.
- Remembered last account is **not** required for A (can add later as polish without changing the hop model).
- Do **not** implement Option B (in-list switcher) or Option C (hybrid) unless the owner reopens the decision.

### Card chrome (app-wide visual lock)

- **Font:** Manrope (already app-wide).
- **User / custom cards:** diagonal navy gradient via **`expo-linear-gradient`** + `cardGradients.custom` / `GradientSurface` (`ui/components/GradientSurface.tsx`).
- **System rows** (Others, system account types): **different** slate gradient `cardGradients.system` — not the same blue-navy as user rows.
- **Screen canvas:** subtle vertical wash `screenCanvasGradient` on `Screen` (not the strong page radial from HTML chrome).
- Manage list rows already use this chrome; Individual account-picker rows should reuse `GradientSurface` too.

## Testing Decisions

- Conversion re-points FKs for name-based masters; new account under Individual empty except Others.
- Cashback: clone/merge by `percent_bp`; after Individual switch, account A and B can have different rate lists; form chips resolve to the correct account; txs keep prior `cashback_percent_bp` values.
- Prefer automated conversion tests (§19.4 #6).
- Subcategory still under correct parent after clone.

## What to build (demoable)

Settings Masters → Master scope tile → **five** switches (categories & subcategories paired; incl. cashback rates) + both conversions + correct dropdown / chip resolution.

## Acceptance criteria

- [x] **Five** scope switches on a Settings **drill-in** screen (tile under Masters group; §12.10): **Categories & subcategories** (one switch), payment_mode, tag, payee, **cashback_rate**
- [x] Global → Individual: warn, clone to each account, re-point txs (including subcategories under parents); cashback clones rate rows per account (no tx FK rewrite)
- [x] Individual → Global: warn, unique identities become global, re-point, remove redundant individuals; cashback merges on **`percent_bp`**
- [x] Dropdown resolution per §12.8 by txn type; cashback chips resolve by same account rules when cashback scope is Account-wise
- [x] New account under Individual: empty user lists except Others (cashback rates empty when that type is Account-wise)
- [x] Others always available; still **no** subcategories under Others
- [x] Failures visible; no silent partial conversion
- [x] **Option A manage path:** Account-wise master tile → choose account → list for that account; Global still direct to list
- [x] Form gear with known account skips picker; without account shows picker
- [x] User rows use `GradientSurface` custom; system rows use system slate gradient

## Out of Scope

Changing default seeds, multi-currency, master Excel import. Rewriting historical `cashback_percent_bp` on transactions when scope changes (not needed — value is not a master FK).

## Further Notes

May ship slightly after or before 07/08; must not block Excel if Global-only path already works — but Individual must be done before claiming full Phase A masters.

**Doc drift:** older PRD §12.8 / A5 text may still say “five switches”; this ticket + as-built (`MASTER_TYPES`, schema v7) are authoritative for Phase A until PRD is refreshed — **cashback rates are in scope**.
