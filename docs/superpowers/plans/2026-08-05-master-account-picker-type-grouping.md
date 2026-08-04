# Master account picker type grouping — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When “Group accounts by type” is on, Account-wise `MasterAccountPicker` shows the same type chips + collapsible sections as Accounts, with count-only headers (no money).

**Architecture:** Reuse `groupAccountsByTypeOrder` and `AccountTypeGroupingChrome`. Make `AccountTypeGroupSection` sum optional. Wire preference + types into `MasterAccountPicker` only (all Account-wise masters already share that picker).

**Tech Stack:** Expo / React Native, existing local SQLite profile + accounts APIs, Jest tests.

**Spec:** `docs/superpowers/specs/2026-08-05-master-account-picker-type-grouping-design.md`

## Global Constraints

- Follow clean-maintainable-code: KISS/YAGNI/DRY; no new shared “grouped list screen”.
- Header when sum omitted: triangle · label · account count only.
- Grouped rows: hide type under name; keep master-item count + chevron.
- Preference off: flat list unchanged.
- Expo SDK docs: v57.

## File map

| File | Role |
|---|---|
| `ui/accounts/AccountTypeGroupingChrome.tsx` | Optional money sum on section header |
| `ui/accounts/__tests__/AccountTypeGroupingChrome.test.ts` | Count-only header contract (helper / prop typing if extracted) |
| `ui/masters/MasterAccountPicker.tsx` | Load pref + types; grouped vs flat render |

---

### Task 1: Optional sum on `AccountTypeGroupSection`

**Files:**
- Modify: `ui/accounts/AccountTypeGroupingChrome.tsx`
- Test: `ui/accounts/__tests__/AccountTypeGroupingChrome.test.ts`

**Interfaces:**
- Produces: `AccountTypeGroupSection` accepts optional `sumMinor`, `currencySymbol`, `amountDisplayFormat`. When any/all sum props omitted (or `showSum` false), header omits money and a11y uses count only.

- [x] **Step 1:** Add failing test documenting count-only a11y / sum-hidden contract (export a small pure helper if needed, e.g. `accountTypeGroupHeaderAccessibilityLabel(...)`).
- [x] **Step 2:** Run test — expect FAIL.
- [x] **Step 3:** Implement optional sum + shared a11y label helper; keep Home/Accounts callers unchanged.
- [x] **Step 4:** Run chrome tests — PASS.
- [x] **Step 5:** Commit if user asked; otherwise continue.

---

### Task 2: Group `MasterAccountPicker` when preference on

**Files:**
- Modify: `ui/masters/MasterAccountPicker.tsx`

**Interfaces:**
- Consumes: `groupAccountsByTypeOrder`, `AccountTypeFilterChips`, `AccountTypeGroupSection` (no sum), `buildAccountTypeFilterChips`, `filterAccountTypeGroups`, profile `groupAccountsByType`, account types list.

- [x] **Step 1:** Load profile flag + account types with accounts/counts.
- [x] **Step 2:** When grouped: chips + sections; rows without type subtitle; count-only headers.
- [x] **Step 3:** When flat: existing UI.
- [x] **Step 4:** Manual sanity / any existing tests still pass.
- [x] **Step 5:** Commit if requested.

---

### Task 3: Verification

- [x] Run `AccountTypeGroupingChrome` tests and any master-related tests touched.
- [x] Confirm no regressions in Home/Accounts callers (types still compile / sum props still passed).
