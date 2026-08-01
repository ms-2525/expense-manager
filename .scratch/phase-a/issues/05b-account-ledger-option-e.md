# 05b — Account ledger Option E layout + unified scroll

**PRD:** §10.12, §11 (account drill-in), §28 · **Prototype:** `prototype/ledger-list/option-e.html`  
**Blocked by:** 05 — Transactions + running balances *(implemented)*  
**Status:** implemented *(owner — shipped outside agent ticket; skip for agents)*  
**Canonical:** **PRD v4.17**

## Problem Statement

The per-account transaction list (ledger) is hard to scan: card-style rows waste vertical space, key fields (notes, payee, payment mode, cashback %) are inconsistent or missing, and fixed header chrome leaves little room for transactions on a phone. Users need a dense, readable register that matches how they think about money (Income / Expense / Transfer, signed amounts, running balance) and scrolls as one surface.

## Solution

Adopt **Option E (Split Ledger)** from the HTML prototype: each row is a full-width list item with a colored type rail, left “story” column (type label, category·subcategory or transfer direction, pills, two-line notes), and right column (explicitly signed amount + running balance). The account chrome (name, balance, INC/EXP/TRF, By month/Recent) scrolls away with the list. A compact scroll-to-top control appears after scrolling down.

## User Stories

1. As a user viewing an account ledger, I want transactions grouped by date with weekday, so that I can find entries by day quickly.
2. As a user, I want each row to show **Expense**, **Income**, or **Transfer** with a color rail, so that type is obvious without reading the amount sign alone.
3. As a user, I want **Category : Subcategory** as the main title on income/expense rows, so that it matches how I entered the transaction.
4. As a user, I want transfer rows to show **To {account}** when money left this account and **From {account}** when money arrived, so that direction is clear.
5. As a user, I want the **signed amount** (+ inflow / − outflow) on every row including transfers, so that I never see transfers as always positive.
6. As a user, I want the **running balance after each line** beside the amount, so that I can audit the book without opening detail.
7. As a user, I want **remarks** up to two lines with ellipsis, so that context is visible without opening detail.
8. As a user, I want **payee** and **payment mode** as pills when set, so that secondary fields are scannable.
9. As a user, I want a **cashback %** pill when the transaction has cashback basis points, so that I see the rate at a glance.
10. As a user, I want pills omitted when fields are blank, so that sparse rows stay compact.
11. As a user, I want the account name, current balance, INC/EXP/TRF window totals, and By month/Recent control to **scroll off-screen** with the list, so that more transaction rows fit on screen.
12. As a user, I want only the native nav bar (month title + add/search) fixed, so that orientation matches other screens.
13. As a user, I want a **small scroll-to-top** button after I scroll down, so that I can return to balance and tabs without manual fling.
14. As a user, I want day headers to show **E · I · X · N** inline totals (not Debits/Credits), so that terminology matches the rest of the app.
15. As a user, I want INC/EXP/TRF compact totals beside the balance for the visible window (month or Recent slice), so that I see period activity at a glance.
16. As a user, I want tapping a row to open transaction edit, so that review flows into correction.
17. As a user, I want edge-to-edge rows with hairline dividers (no floating cards), so that the list feels like a bank register.
18. As a user, I want the ‹ Months back control in the account name row when drilling into a month, so that navigation is one thumb reach away.
19. As a user, I want Add as a header icon next to Search, so that the balance row is not crowded.
20. As a user, I want transfer amounts colored green/red by signed delta, not by type alone, so that inflows and outflows read correctly on credit-card ledgers too.

## Implementation Decisions

- **Layout (Option E):** Two-column row — left narrative (3px type-colored border, uppercase kind, title, pill row, notes) · right stack (signed amount via `formatSignedMoneyMinor`, running balance in accent orange, unsigned `formatMoneyMinor`).
- **Display helpers:** Pure functions for kind label, category/transfer title, and pill list (payee, mode, `{percent}% CB`) — testable without React. No tags on ledger rows (prototype E); tags remain on form only unless product expands later.
- **Amount sign:** Always use account **`deltaMinor`** from running-balance engine, never raw `transfer_amount_minor`. Transfers: negative delta → `To counterparty`; positive → `From counterparty`.
- **Cashback pill:** Show when `cashback_percent_bp > 0`; label from `formatPercentLabel` + ` CB`.
- **Scroll model:** Single `FlatList` / `SectionList` with `ListHeaderComponent` holding account chrome + segment; `stickySectionHeadersEnabled={false}`; day headers scroll with content.
- **Scroll-to-top:** `LedgerScrollToTop` — 32px circle, primary-soft fill, small chevron, appears when `scrollY > 120`, `scrollToOffset({ offset: 0 })` on press; respects safe-area bottom inset.
- **Seam (testing):** **`transactionLedgerRow` pure helpers** + existing **`formatSignedMoneyMinor`** / **`signedDeltaForAccount`** domain tests. UI row component is thin composition only.
- **Storage:** No schema changes; `getAccountLedger` already supplies display names, `deltaMinor`, `balanceAfterMinor`, `cashbackPercentBp` on each line.
- **Month list:** Unchanged card list for picking a month; Option E applies to transaction rows only.
- **Prototype sync:** `prototype/ledger-list/option-e.html` documents scroll + row anatomy; HTML is reference only.

## Testing Decisions

- **Good tests:** External behavior of display helpers (titles, pills, transfer direction copy) and signed money formatting — not StyleSheet details.
- **Modules:** `ui/components/transactionLedgerRow` unit tests; extend `formatSignedMoneyMinor` tests if needed; rely on existing `runningBalance` / `getAccountLedger` tests for delta signs.
- **Prior art:** `domain/money/__tests__/formatDisplay.test.ts`, `domain/money/__tests__/runningBalance.test.ts`, `storage/local/__tests__/transactions.test.ts` (ledger assembly).
- **Manual:** Scroll chrome away; verify transfer in/out signs on both accounts; cashback pill only when bp set; scroll-to-top on long Recent list.

## Out of Scope

- SMS / speech-bubble indicators on list rows (Phase B).
- Search on ledger (placeholder alert remains).
- Sticky day headers.
- Tag pills on ledger rows.
- Changing PRD §10.12 “compact cards” wording in this ticket (as-built follows approved prototype).
- Home screen period stats (ticket 08).

## Further Notes

- Design exploration: `prototype/ledger-list/index.html` (options A–E), selected **`option-e.html`**.
- Terminology: **INC / EXP / TRF** in header totals; not Debits/Credits.
- Agent should update `docs/IMPLEMENTATION.md` when shipping user-visible ledger layout.
