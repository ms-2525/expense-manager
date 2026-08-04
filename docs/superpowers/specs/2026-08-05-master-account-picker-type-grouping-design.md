# Master account picker — group by account type

**Date:** 2026-08-05  
**Status:** Approved design (Option A)  
**Source:** Conversation — Account-wise masters should respect “Group accounts by type”

---

## Problem

When **Group accounts by type** is on, Home and Settings → Accounts show filter chips and collapsible type sections. Account-wise masters still use a **flat** account list in `MasterAccountPicker` (Settings → master tile → choose account → manage list), so the hop feels inconsistent with Accounts.

## Goal

When the preference is on, the Account-wise **account picker** uses the same grouping chrome as Accounts (chips + collapsible type headers). When off, keep today’s flat list.

## Confirmed UX

| Preference | Behavior |
|---|---|
| Off | Flat list; type line under account name (unchanged). |
| On | Type filter chips (All first); collapsible type sections; order from account-types list; “No type” last. |
| Group header | Triangle · type name · **account count only** — **no** balance sum (Accounts master + Account-wise picker), **no** master-item totals. |
| Account row (grouped) | Emoji, name, per-account master count, chevron; **hide** type under name (same as Accounts). |
| Chips / collapse | Match Accounts: selecting a type chip expands that group. |

Applies to every Account-wise master that uses `MasterAccountPicker` / `MasterScopeGateShell` (tags, payees, payment modes, categories, cashback rates, etc.).

## Out of scope

- Drag reorder / A→Z on the Account-wise picker  
- Loading balances for the Account-wise picker  
- Changing Global master flows  
- Changing Home grouping (Home keeps balance totals on type headers)  

## Approach (Option A)

Keep one picker. Extend shared chrome slightly; reuse domain grouping.

1. **`AccountTypeGroupSection`** — make money sum optional (`sumMinor` / currency / amount format omitted or `showSum={false}`). Count-only a11y label when sum is hidden. Home and Accounts keep passing sum (unchanged look).
2. **`MasterAccountPicker`** — on load, also read `groupAccountsByType` from profile and account types; when on, `groupAccountsByTypeOrder` + `buildAccountTypeFilterChips` / `filterAccountTypeGroups` + collapse state; render chips + sections with existing account rows inside.
3. **No new shared “grouped list screen”** — Accounts keeps reorder/balances; avoid extracting a third screen until a third consumer appears (YAGNI).

## Architecture notes

- Domain: reuse `groupAccountsByTypeOrder` / `accountTypeGroupKey` from `domain/accounts` (no new grouping logic).
- UI: reuse `AccountTypeFilterChips` and helpers from `ui/accounts/AccountTypeGroupingChrome`.
- Data: existing `listAccounts` + `countMasterRows`; add profile flag + `listAccountTypes` (or equivalent already used by Accounts).
- Clean-maintainable-code: KISS/YAGNI; optional sum on the section is the only chrome change; no duplicate grouping UI.

## Testing

- Chrome: count-only header path (a11y / no sum rendered) does not break sum-required Home/Accounts callers.
- Picker: preference off → flat + type under name; on → chips + groups, type hidden on rows, header shows account count only.
- Prefer focused unit tests on helpers / chrome; picker wiring can stay light unless an existing picker test harness is easy to extend.

## Success criteria

1. Preference off → Account-wise picker unchanged.  
2. Preference on → same grouping structure as Accounts, without money on headers.  
3. Type under name hidden when grouped.  
4. All Account-wise masters that share the picker get the behavior with no per-route copy-paste.
