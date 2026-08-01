# Global Transactions tab — match account ledger day sections

**Date:** 2026-08-01  
**Status:** Approved for implementation  
**Scope:** Transactions tab list UX only (account ledger *behavior/look* unchanged; may re-import shared chrome with zero visual delta)

## 1. Problem

The account ledger recent/month txn list and the global Transactions tab both render transactions, but only the ledger uses the designed day-sectioned list (date pill, Net totals, Option E cards, hairline dividers). The tab used a flatter list (thin date line above each card). That diverged from DRY and from the locked ledger visual language.

## 2. Goal

Make the **Global Transactions** tab use the **same day-sectioned recent-list chrome** as the account ledger, with only the multi-account deltas below.

## 3. Product decisions (locked)

| Topic | Decision |
|-------|----------|
| Scope | Match **recent txn list** chrome only — no months hub on the tab |
| Day totals | Day Net / inline totals are **global for that date**, computed from **currently loaded** tab rows (pagination-aware; not full-history D3 yet) |
| Card delta | Show **account name** via existing `accountLabel`; **hide** running balance |
| Title | Screen header: **Global Transactions** (tab bar label may stay “Transactions”) |
| Explicit leave / search | Search icon + `/transactions/search` unchanged; search screen **out of scope** |
| Account ledger | UX/behavior **unchanged**. Allowed: extract shared modules and re-import so ledger still paints identically |

## 4. UI / UX sources of truth (must follow)

Implementation must align with these — do not invent a second list language:

| Source | What to follow |
|--------|----------------|
| **PRD §10.12** / **§28.16** | Day headers = calendar date + weekday; compact ledger density; header = title + search icon (not a permanent full-width search bar) |
| **`prototype/ledger-list/`** + **Option E** (`option-e.html`) | Selected layout: day header with date pill + day meta; bordered Option E cards; light dividers between txns |
| **Shipped account ledger** `app/accounts/[id]/ledger.tsx` | Canonical *implemented* chrome: `dayHeader` / `dayPill` / bridge rule / `LedgerPeriodTotalsRow` `density="inline"` (Net only) / `txnDivider` / `TransactionLedgerCard` |
| **Tokens** `ui/theme/tokens.ts` | `layout.screenHorizontalPadding` (12), Manrope fonts, `colors` / `radii` / `space` — no one-off spacing |
| **`prototype/ui-screens/UI_DECISIONS.md`** | Density ≥10 cards; type tints via `moneyFlow`; emoji masters once |

### 4.1 Visual checklist (global tab after change)

- [ ] Day section header: date pill (profile date format + weekday) + hairline bridge + **Net-only** inline totals pill  
- [ ] Within a day: `TransactionLedgerCard` + light `txnDivider` between cards (same weights/colors as ledger)  
- [ ] Card shows type rail, cat/sub (+ emoji), pills, notes; **plus** `accountLabel` under kind; **no** `(running balance)`  
- [ ] Horizontal inset via `layout.screenHorizontalPadding`  
- [ ] Header title **Global Transactions** + search icon  
- [ ] Empty / error / Load more affordances preserved (Load more styling may match ledger’s recent footer for consistency)  
- [ ] No account balance chip, no months hub, no FAB required for this ticket  

## 5. Architecture

### 5.1 Shared extraction (DRY)

| Unit | Responsibility |
|------|----------------|
| `ui/components/ledgerDaySections.ts` | Pure `buildDaySections(lines, dayTotals, dateDisplayFormat)` — moved from ledger |
| `ui/components/LedgerDaySectionHeader.tsx` | Date pill + bridge + `LedgerPeriodTotalsRow` inline |
| `ui/components/LedgerDaySectionList.tsx` | `SectionList` wiring: headers, item separator, empty/footer/header slots, scroll callbacks optional |

Account ledger recent/month `SectionList` **replaces inline JSX** with these units (pixel/behavior parity).

Global tab **composes** the same list units; maps `GlobalRecentTransaction` → section lines + card props.

### 5.2 Global tab data path

1. Keep `listGlobalRecentTransactions` + limit / Load more.  
2. Map each row to a section line: `transactionDate`, `type`, `deltaMinor` (= existing signed `amountMinor` for expense/income; transfer magnitude as today), presentation fields, `id`.  
3. `dayTotals = totalsByIsoDate(loadedLines)` — **loaded set only**.  
4. `sections = buildDaySections(newestFirst, dayTotals, dateDisplayFormat)`.  
5. Render with `LedgerDaySectionList` + `TransactionLedgerCard` (`accountLabel`, `showRunningBalance={false}`).

### 5.3 Transfer / amount notes

- Keep current global signing rules (expense negative, income positive, transfer magnitude + direction in `accountLabel`).  
- Day Net folds those signed deltas via existing `addLedgerStatLine` / `totalsByIsoDate`. Transfer lines contribute `transferMinor` with the signed magnitude used as `deltaMinor` (match how tab cards already display).

## 6. Out of scope

- Search screen day grouping  
- Full-history day totals (ledger D3) for global dates  
- Changing account ledger months hub / balance chip / running balance  
- Renaming tab bar label (optional follow-up)  
- New filters / FAB on the tab  

## 7. Testing

- Unit: `buildDaySections` (order, titles, totals wiring) — extract existing logic under test  
- Manual / review: Global tab vs account ledger recent list side-by-side (headers, dividers, card chrome); account ledger unchanged  
- No new storage API required  

## 8. Risks

| Risk | Mitigation |
|------|------------|
| Incomplete day Net when Load more hasn’t fetched rest of day | Documented: loaded-rows totals; same dates may refine after Load more |
| Ledger regression while extracting | Re-use exact styles; keep ledger props/sections data path |
| Double padding after list bleed | Match ledger list bleed/`listPad` pattern carefully on tab (tab has floating tab bar padding) |
