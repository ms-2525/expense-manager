# 03b — Account types CRUD + overflow pills + list order

**PRD:** A2b · §§9.1, 12.9, 12.10, 27.3b, 28.8, 28.10–28.11, 28.13  
**Blocked by:** 03 — Accounts end-to-end  
**Status:** implemented  
**Canonical:** **PRD v4.11**  
**Frontier note:** Prefer this **before or in parallel with 04**. Does **not** block masters (04), but overflow-pill + sort helpers should be reusable by 04/05.

---

## Problem Statement

Account **Type** is hard-coded to four chips. Users need to **add / rename / delete** types, control **list order** (A→Z / Z→A one-shot + drag), and pick types via tidy **overflow pills** that follow the **saved** order everywhere. Manage UI must sit behind a Settings **tile**, not dump the full list on root Settings.

## Solution

### Data (Option C — name is the key)

1. Table **`account_types`**: **name** natural key; `is_system`; `is_credit_card`; **`sort_order`** (required).
2. `accounts.type` = type **name** or **null** (blank after delete / None).
3. Seed system types: **Bank**, **Cash**, **Wallet**, **Credit card** (card flag on Credit card); initial `sort_order` 0…3.
4. Delete non-system type → accounts using it get `type = null`; clear card fields if no longer card-kind.
5. Rename → cascade rewrite `accounts.type` old name → new name.

### List order (§12.9)

On Account types manage (detail) screen:

- **A→Z** / **Z→A** buttons: **one-shot** rewrite of all `sort_order` values (not a permanent mode).
- **Drag-and-drop** rearrange; persist `sort_order` on drop.
- New types append at end (`max+1`).

### UI — overflow pill row (§28.10)

- Options in **saved `sort_order`** (not forced permanent alphabet).
- As many pills as fit + trailing **…** when overflow.
- **…** opens full list in the **same order** (including already-visible options); optional search keeps relative order.
- Single-select; None/blank allowed.

### Manage types — Settings IA (§12.10 / §28.13)

Settings **Accounts** group → **Account types** tile (title + summary/chevron) → **detail** CRUD + order controls.  
**Do not** expand the full type list on root Settings.

### Account form / Home

- Type picker uses ordered list; card details when `is_credit_card`.
- Blank type = asset for liquid totals.
- Account **bucket** list order is separate (`accounts.sort_order`) — may land here lightly or with accounts polish; full accounts drag reorder can ship with this ticket if Accounts manage is adjacent.

## User Stories

1. As a user, I want custom account types, so labels match my life.
2. As a user, I want to delete a type and have accounts go blank for Type, so cleanup is safe.
3. As a user, I want A→Z / Z→A once and then drag my own order, so frequent types sit first.
4. As a user, I want every type picker to follow that order, so Settings and forms match.
5. As a user, I want … when many types, so the form stays tidy.
6. As a user, I want Account types as a Settings tile I open, so root Settings stays clean.

## Implementation Decisions

- Schema migration: new table + nullable free-text `accounts.type`; migrate from enum codes; **`sort_order` on account_types**.
- Shared **OverflowPillRow** + shared **list order helpers** (apply A→Z, renumber after drag) for ticket **04/05** reuse.
- Library-first drag list; save honesty on type CRUD and reorder.
- System types: no delete; fixed seed names by default.
- Settings routes: join same hub pattern as **08** (groups/tiles); if 08 not shipped, still use drill-in detail — never root dumps.

## Testing Decisions

- CRUD + delete→null; card flag; sort A→Z/Z→A rewrites order; drag persists; pickers use `ORDER BY sort_order`.
- Migration of old four codes.

## What to build (demoable)

Settings tile → manage account types with order controls; account form overflow picker in saved order; delete type clears account type.

## Acceptance criteria

- [x] `account_types` seeded (Bank, Cash, Wallet, Credit card) with `sort_order` + card flag on Credit card
- [x] User create / rename / delete non-system types
- [x] Delete → accounts `type` null; card fields cleared when not card-kind
- [x] Manage: **A→Z** and **Z→A** one-shot; **drag** reorder; both persist `sort_order`
- [x] Account form type pills + … sheet use **saved order** (§28.10)
- [x] Manage reached via Settings **Accounts → Account types** tile (drill-in; §12.10) — not expanded on root
- [x] Shared overflow + sort helpers ready for masters/tags
- [x] Migration from old enum codes
- [x] Tests + phone smoke

## Out of Scope

Full masters CRUD (04), transaction tags UI (05 uses pattern), amount calculator (05), Online mirror (11), display-format Settings detail screens (08).

## Further Notes

**Handoff:** “Implement ticket 03b; PRD §9.1 / §12.9 / §12.10 / §27.3b / §28.10–28.11 / §28.13 win.”
