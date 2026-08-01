# Ticket 05 prep — running balance interface + seams

**Purpose:** Close **§6.4 design debts** for the money/ledger path **before coding**. Interface sketch only — no production code in this note.  
**Canonical product rules:** `PRD/PRD.md` **v4.17** §§9.3, 10.1–10.7, 10.10–10.12, 9.2c, 27.11, 28.6, **§6.4**.  
**Parent ticket:** [05-transactions-balances-transfers.md](./05-transactions-balances-transfers.md)  
**As-built today:** `docs/IMPLEMENTATION.md` · `currentBalanceMinor` throws if any txs exist.

---

## 1. Debts this ticket closes

| Debt (PRD §6.4.6) | Close by |
|-------------------|----------|
| `currentBalanceMinor` stub / throws when txs exist | **Deepen in place** — same function name becomes “last running balance (or opening if none)”; **do not** invent a second balance API |
| No `domain/transactions` validation | Prefer pure helpers next to money **or** a thin `domain/transactions` later; ticket 05 may put Zod matrix on storage write + pure `buildTransactionInput` first (YAGNI: don’t create empty domain package) |
| Home / Settings show opening only | After 05: call deepened balance path with ordered deltas (or storage helper that loads + domain) |
| Amount calculator not shipped | Ship calculator **before** (or with) txn form — product rule §9.2c; retrofit account amounts |

**Not closed by 05:** dual mode storage, Online cloud, freemium, Account-wise scope, Excel, recurring.

---

## 2. Design principles for the balance module

1. **Deep module** — one small interface; all signed-delta + ordering rules hidden inside.  
2. **Interface is the test surface** — pure unit tests call domain only; no SQLite in balance math tests.  
3. **Deepen in place** — replace the body of `currentBalanceMinor` (or expand its signature carefully); callers (Home, AccountCard, manage list) migrate once.  
4. **Running balance is never a stored source of truth** (PRD §27.0) — compute on read / after mutates for display.  
5. **UI never does ledger arithmetic** — list rows only display numbers returned by domain.  
6. **Deletion test** — if balance logic lived in every screen, complexity would scatter; if it lives only in domain, fix once.

---

## 3. Running-balance interface sketch

### 3.1 Core types (illustrative — names may adjust in code)

```ts
/** Account kinds that affect how deltas apply (PRD §9.3). */
type AccountMoneyKind = 'asset' | 'credit_card';

/**
 * Minimal facts domain needs from one ledger-affecting row
 * for a *single* account perspective.
 * Storage maps full transaction rows → this (or domain accepts full row + accountId).
 */
type LedgerDeltaInput = {
  /** Stable id for pairing running balance to a list row */
  id: string;
  /** Sort: date, then time if any, then sort_key / created_at (PRD §10.6) */
  transactionDate: string; // ISO YYYY-MM-DD
  transactionTime: string | null;
  sortKey: number;
  createdAt: string;
  type: 'income' | 'expense' | 'transfer';
  incomeAmountMinor: number;   // 0 if not income
  expenseAmountMinor: number;  // signed; negative = refund
  transferAmountMinor: number; // > 0 when transfer
  outflowAccountId: string | null;
  inflowAccountId: string | null;
};

type RunningBalanceLine = {
  transactionId: string;
  /** Balance of *this account* after this line in sort order */
  balanceAfterMinor: number;
  /** Signed delta applied to this account by this line (for tests / debug) */
  deltaMinor: number;
};

type RunningBalanceResult = {
  /** Lines in sort order (same order as inputs after sort) */
  lines: RunningBalanceLine[];
  /** Final balance = last line’s balanceAfter, or opening if no lines */
  currentBalanceMinor: number;
};
```

### 3.2 Functions (small interface)

| Function | Responsibility |
|----------|----------------|
| `signedDeltaForAccount(tx, accountId, accountKind)` | Pure: one row → signed minor delta for that account (0 if row doesn’t touch account). Encodes §9.3 asset vs card rules. |
| `sortLedgerInputs(rows)` | Pure: order per §10.6. Single place for tie-breaks. |
| `computeRunningBalances(openingMinor, accountId, accountKind, rows)` | Pure: sort → scan → `RunningBalanceResult`. **This is the deep engine.** |
| `currentBalanceMinor(...)` | **Deepened public helper** for Home/cards: either (a) `computeRunningBalances(...).currentBalanceMinor` or (b) accept precomputed current if storage already ran the engine once. Prefer one path. |

**Suggested signature evolution for Home (minimal break):**

```ts
// Today (stub):
currentBalanceMinor(openingBalanceMinor, transactionCount)

// After 05 — option A (preferred: honest inputs):
currentBalanceMinor(openingBalanceMinor, deltas: LedgerDeltaInput[], accountId, accountKind)

// Option B (if call sites only have opening + pre-summed chain — weaker):
// Avoid “pass lastBalance” as authority without domain recompute.
```

Prefer **option A** (or call `computeRunningBalances` and take `.currentBalanceMinor`) so Home cannot drift from ledger.

### 3.3 Signed delta rules (encode once — §9.3)

**Asset** (`accountKind === 'asset'`, blank type treated as asset):

| Event | Delta on this account |
|-------|------------------------|
| Income with `inflowAccountId === account` | `+ incomeAmountMinor` |
| Expense with `outflowAccountId === account` | `− expenseAmountMinor` (negative expense → **increases** balance) |
| Transfer out (`outflow === account`) | `− transferAmountMinor` |
| Transfer in (`inflow === account`) | `+ transferAmountMinor` |
| Otherwise | `0` |

**Credit card** (`accountKind === 'credit_card'` — outstanding positive):

| Event | Delta on this account |
|-------|------------------------|
| Expense (spend) outflow card | `+ expenseAmountMinor` (positive spend increases outstanding) |
| Expense refund (negative expense) | `+ expenseAmountMinor` (e.g. −500 → reduces outstanding) |
| Transfer **to** card (payment, inflow) | `− transferAmountMinor` |
| Transfer **from** card (outflow) | `+ transferAmountMinor` (cash advance style — still model if product allows; if disallowed, validation rejects earlier) |
| Income into card | Product rare; if allowed: treat as reducing outstanding → `− income` **or** reject at form — **lock in impl:** prefer **allow** with `− incomeAmountMinor` for consistency, or block income+card on form. Recommend: **form allows any type**; delta for income on card inflow = **`− incomeAmountMinor`** (reduces outstanding). |

Document the chosen card+income rule in tests so Excel (09) and SMS (B) stay aligned.

### 3.4 Sort order (single implementation)

PRD §10.6:

1. `transaction_date` ascending  
2. If same date: `transaction_time` nulls-last or consistent null-as-start — **lock one** in tests (recommend: date-only rows sort by `sort_key` / `created_at` only after date)  
3. Then `sort_key` ascending  
4. Then `created_at` ascending  

Excel import later assigns `sort_key` from file row order; 05 should accept any integer `sort_key` storage already has.

### 3.5 What the engine does **not** do

- No SQLite  
- No display formatting (call `formatMoneyMinor` at UI)  
- No T-id allocation  
- No freemium  
- No writing balance columns  
- No reverse refund-link graph (07)

---

## 4. Amount calculator interface sketch (§9.2c)

Deepen **`domain/money`**, not the React keypad.

```ts
type CalculatorState = {
  /** Expression / chain state — implementation detail hidden */
};

type CalculatorCommit = {
  /** Minor units after round half-up to display precision */
  amountMinor: number;
  /** Display string for field seed (profile format applied at UI or domain helper) */
};

// Pure-ish surface:
evaluateCalculatorChain(tokens | expression, opts): { ok: true; result: number } | { ok: false; reason: 'div_zero' | 'invalid' }
roundDisplayToMinor(result: number, amountDisplayFormat): number
// Left-to-right phone-style chain locked in PRD preference — implement once, test thoroughly.
```

UI (`AmountCalculator.tsx`): keys only; calls domain on every change and on tick; red cross does not call commit.

**Tests (domain only):** `120 + 30 ÷ 2` left-to-right vs precedence (lock left-to-right); `±`; ÷0 blocks; negative commit; integer format rounds.

---

## 5. Storage interface sketch (`storage/local/transactions.ts`)

Deep module for I/O; **calls domain** for validation where pure rules exist.

| Method | Behavior |
|--------|----------|
| `listTransactionsForAccount(db, userId, accountId)` | Rows touching account (outflow or inflow), ordered for ledger (or return unsorted and domain sorts — prefer SQL ORDER matching §10.6 for perf, domain re-sort for safety in pure path optional) |
| `listTransactionsForUser` / period filters | Later Home stats (08); 05 can stub minimal list-all-for-account |
| `getTransaction(db, userId, id)` | Single row + tag ids |
| `createTransaction(db, userId, input)` | Validate matrix → allocate `display_id` from `next_display_txn_seq` (never reuse) → insert + tags → return row |
| `updateTransaction(...)` | Same validation; do not change display_id |
| `deleteTransaction(...)` | Confirm at UI; hard delete; clear freemium not in 05 |
| `getAccountLedger(db, userId, accountId)` | **Convenience deep helper:** load opening + kind + rows → `computeRunningBalances` → `{ lines with balanceAfter, current }` so UI does not reassemble |

**Write path:** always `runDbWrite` + `withDbTransaction` for create (seq + insert + tags).

**Zod:** `transactionInputSchema` at storage boundary (mirror `accountInputSchema`).

**Display id:** format `T-` + zero-pad; increment profile counter only on successful create.

---

## 6. Pure form builder (UI-adjacent, no React)

Mirror `buildAccountInput.ts`:

```
ui/components/buildTransactionInput.ts
  // draft form values + masters → TransactionInput | field errors
  // encodes §10.1–10.3 matrix, subcategory match (domain/masters), transfer ≠ same account
```

Screens stay thin: bind fields → build → storage → navigate on success / show error.

---

## 7. Call-site migration map

| Today | After 05 |
|-------|----------|
| Home: `currentBalanceMinor(opening, 0)` | Load deltas or `getAccountLedger` / deepened `currentBalanceMinor` |
| Settings → Accounts row “Current” | Same |
| Account delete impact counts | Real txn counts (already wired; become non-zero) |
| `AmountField` keyboard | Open calculator modal; tick/cross |
| Account form amounts | Same calculator path |

---

## 8. Test plan (interface surface)

### 8.1 Domain — running balance (must)

| Case | Expect |
|------|--------|
| No rows | `current === opening` |
| Asset: income 1000 | +1000 |
| Asset: expense 300 | −300 |
| Asset: expense −50 (refund) | +50 net from opening |
| Asset: transfer out 200 | −200 |
| Asset: transfer in 200 | +200 |
| Card: open 12000; expense 500 | 12500 outstanding |
| Card: payment transfer in 1000 | 11000 |
| Card: overpay to −500 | negative allowed |
| Mid-chain insert | All subsequent balances recompute |
| Mid-chain delete | Chain re-links correctly |
| Two txs same date | sort_key / created_at order stable |
| Transfer appears on both accounts | Opposite deltas; each chain independent |

### 8.2 Domain — calculator (must)

Chain, ±, ÷0, negative commit, round to 2 dp / integer mode.

### 8.3 Storage (must)

Create allocates T-id; second create increments; delete does not reuse; transfer both FKs; reject invalid type matrix; subcategory mismatch rejected.

### 8.4 UI (smoke)

Create income/expense/transfer; edit mid-list; delete confirm; ledger shows domain balances; calculator tick/cross on txn + account form.

---

## 9. Suggested file layout (from ticket 05, refined)

```
domain/money/
  runningBalance.ts      # NEW — pure engine (§3)
  amountCalculator.ts    # NEW — pure eval
  currentBalance.ts      # DEEPEN — thin wrapper over engine
  index.ts               # re-exports
storage/local/
  transactions.ts        # NEW — CRUD + ledger helper
  index.ts               # export
ui/components/
  AmountCalculator.tsx   # NEW — keypad shell
  TransactionForm.tsx    # NEW
  buildTransactionInput.ts
  TransactionLedgerCard.tsx  # optional — display only
app/
  … routes for new/edit/list (match Expo Router conventions)
```

**Internal seam:** storage may import `computeRunningBalances`; screens import storage/domain public API only — not `denseSortUpdate`-style internals.

---

## 10. Implementation order (keep green)

1. **Domain running balance** + pure tests (green before any UI).  
2. **Deepen `currentBalanceMinor`** / export engine; update unit tests that expected throw.  
3. **Domain calculator** + pure tests.  
4. **Storage transactions** + T-id + tags + matrix validation.  
5. **`getAccountLedger`** (or equivalent) for list + current.  
6. **AmountCalculator UI** + AmountField wire; retrofit AccountForm.  
7. **Transaction form** + buildTransactionInput.  
8. **Ledger list** (per account and/or global — product: start with per-account from Home/card if simpler).  
9. **Home / Settings current balance** switch to engine.  
10. **Update `docs/IMPLEMENTATION.md`** (mandatory §0.1) + ticket status.

---

## 11. Anti-patterns (fail the ticket)

- Running balance math inside list row components  
- Storing `balance_after` as authoritative (optional cache only if still recomputed)  
- Second balance helper beside `currentBalanceMinor` that Home uses  
- Float ledger amounts  
- Calculator eval only in React state  
- God-screen form+ledger+SQL  
- Skipping IMPLEMENTATION.md update  

---

## 12. Handoff phrase

> Implement ticket **05** using this prep: deepen `domain/money` running balance per §3; calculator pure in domain; storage `transactions` deep CRUD; thin screens. PRD **v4.17** §§9.3, 10, 9.2c, 28 win. Close §6.4 money debts; update `docs/IMPLEMENTATION.md`.

---

*Prep only — no code. Parent acceptance criteria remain in `05-transactions-balances-transfers.md`.*
