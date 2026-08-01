# Global Transactions Day Sections Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Global Transactions tab use the same day-sectioned list chrome as the account ledger, with account labels on cards and no running balance.

**Architecture:** Extract `buildDaySections`, day header, and SectionList chrome into shared UI units; rewire account ledger to import them (zero UX change); rewrite `app/(tabs)/transactions.tsx` to compose those units.

**Tech Stack:** Expo Router, React Native `SectionList`, existing `domain/money` totals helpers, `TransactionLedgerCard`.

**Spec:** `docs/superpowers/specs/2026-08-01-global-transactions-day-sections-design.md`

## Global Constraints

- Follow shipped ledger day UI (Option E / PRD §10.12) — no second visual language
- Account ledger look/behavior unchanged
- Day totals on tab = loaded rows only
- Header title: **Global Transactions**
- Search screen out of scope
- Tokens: `layout.screenHorizontalPadding`, existing fonts/colors

---

## File map

| File | Role |
|------|------|
| `ui/components/ledgerDaySections.ts` | Pure section builder |
| `ui/components/__tests__/ledgerDaySections.test.ts` | Unit tests |
| `ui/components/LedgerDaySectionHeader.tsx` | Day pill + Net |
| `ui/components/LedgerDaySectionList.tsx` | Shared SectionList |
| `app/accounts/[id]/ledger.tsx` | Import shared units (parity) |
| `app/(tabs)/transactions.tsx` | Global day-sectioned list |

---

### Task 1: Extract + test `buildDaySections`

- [x] Add `ledgerDaySections.ts` with types + `buildDaySections` (move from ledger)
- [x] Add failing/passing unit tests for grouping order and totals attachment
- [x] Run: `npx jest ui/components/__tests__/ledgerDaySections.test.ts`

### Task 2: Shared header + list chrome

- [x] Add `LedgerDaySectionHeader` (styles copied from ledger `dayHeader*`)
- [x] Add `LedgerDaySectionList` wrapping SectionList + `txnDivider` separator + slots
- [x] Rewire `ledger.tsx` to use them; confirm no intentional style drift

### Task 3: Global Transactions tab

- [x] Rewrite `transactions.tsx`: SectionList via shared list; map global rows; `accountLabel`; `showRunningBalance={false}`; title **Global Transactions**; day totals from loaded rows
- [x] Preserve load more, empty, error, search, tab bar padding
- [x] Run targeted tests + `npx tsc --noEmit` (or project typecheck script)

### Task 4: Logic + UI review

- [x] Logic: sectioning, totals, pagination, card mapping, ledger parity import
- [x] UI: checklist in spec §4.1 against ledger recent list
