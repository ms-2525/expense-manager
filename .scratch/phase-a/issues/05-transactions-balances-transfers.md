# 05 — Transactions + running balances + transfers

**PRD:** A4 · §§10.1–10.7, 10.10–10.12, 9.2c, 9.3, 12.7, 12.9, 28.0, 28.4–28.6 · **§6.4**  
**Blocked by:**  
- 04 — Masters (Global) + Others + Settings CRUD *(implemented)*  
- **04a** — Master icon write boundary + simple-master storage DRY  
- **04b** — Shared Settings manage UI (tags / payees / payment modes)  
- **04c** — Subcategories manage reuses shared list/editor primitives  
- **04d** — Unique-error honesty + settings load/save feedback  

**Soft preferred before start:** 03b — Account types + SelectField / overflow patterns *(implemented)*  
**Status:** implemented  
**Canonical:** **PRD v4.17**  
**Prep (read first):** [05-prep-running-balance-and-seams.md](./05-prep-running-balance-and-seams.md) — running-balance interface sketch, signed deltas, calculator/storage seams, test plan, deepen-in-place plan for `currentBalanceMinor`.  
**Clean-code:** follow **Agent implementation guide** below + prep note (from `/clean-maintainable-code` + `/codebase-design`).

## Problem Statement

Users need to record income, expense, and transfers with trustworthy running balances and stable `T-…` ids. Refunds are negative expenses (link UI is ticket 07). Amount entry should support a **calculator**; subcategories must stay **category-specific**.

## Solution

Full transaction CRUD; one amount role per type; display ids never reused; running balances via `domain/money` only; transfer is one record on both ledgers; form and ledger match §10.4a–b / §10.12 / §28.

Reuse shared field chrome from accounts (§28.4–28.5): **DateField** (library sheet), AmountField, **AmountCalculator**, FieldLabel, SelectField, Cancel yellow / Save green pills. Date and amount **display** follow profile prefs; storage stays ISO dates + integer minor units.

## User Stories

1. As a user, I want to add income into an account, so that my balance increases correctly.
2. As a user, I want to add expenses with category, so that spending is tracked.
3. As a user, I want negative expense amounts for refunds, so that money back is modeled without a separate refund type.
4. As a user, I want transfers between my accounts as one record, so that I do not double-count income/expense.
5. As a user, I want a running balance on each ledger line, so that I can audit the book.
6. As a user, I want `T-000001` style ids, so that I can refer to transactions.
7. As a user, I want edit/delete with recalculation, so that mid-chain fixes stay consistent.
8. As a user, I want the Add form layout and colors per design, so that entry is fast and clear.
9. As a user, I want dynamic payee labels by type, so that wording matches income vs expense.
10. As a user, I want a compact ledger with day headers and icons, so that I can scan many rows.
11. As a user, I want optional payment mode, tags, remarks, cashback %, so that details are complete when needed.
12. As a user, I want save failures to be visible, so that I never think data saved when it did not.
13. As a user, I want dates and amounts shown in my preferred formats, so that entry matches Home and Accounts.
14. As a user, I want to tap amount and use a calculator (+ − × ÷), so that I can split or total values before saving.
15. As a user, I want a green tick to keep the calculated amount and a red cross to discard, so that I never overwrite by accident.
16. As a user, I want negative calculator results accepted, so that refunds and adjustments are easy to enter.
17. As a user, I want subcategory options only for the category I picked, so that invalid pairs are impossible.

## Implementation Decisions

- **Library-first (§5.8 / §19.1 / §28.0):** reuse shipped **DateField** (`react-native-ui-datepicker` sheet UX — do not replace with a hand-rolled calendar). Prefer packages for keyboard-aware forms, searchable lists/sheets if needed. Evaluate candidates for any new UI (e.g. time entry later) and pick the best Expo/Android fit. Zod for form validation; **date-fns** only inside `domain/dates`.
- Types and field matrix §10.1–10.3; amounts minor units; one role non-zero per type.
- Refund = negative `expense_amount_minor`; full link UI in **07**.
- Display id sequence from `user_profile.next_display_txn_seq`; never reuse after delete.
- Sort: date/time, then created_at / sort_key (§10.6).
- Transfer: no category; both accounts required and distinct; appears on both account ledgers with each side’s running balance.
- Running balance: **only** `domain/money` from opening + ordered txs; UI displays result.
- Form §28 / §10.4b: account above type; cat+sub side by side; tags pills; large remarks; type tint; icons once; dynamic payee labels §10.4a.
- **Subcategories are category-specific (§12.7):** subcategory options = children of selected category only; change category → clear subcategory if parent no longer matches; Others has no subs; storage must not accept mismatched parent.
- **Dates:** **DateField** per §28.4 (library sheet: Select date · Today jump · day-tap commit); display/parse via profile `date_display_format` + weekday helpers; store **ISO only** (`domain/dates`). Do not invent a second date path.
- **Amounts:** display via profile `amount_display_format` (`domain/money`); store minor units only.
- **Amount calculator §9.2c / §28.6 (shared):** tap `AmountField` → calculator screen/modal; keys **+ − × ÷**, digits, clear, backspace, **±**; live result; **green tick** commits to field; **red cross** (and back) discards; **negative finals allowed**; decimal-safe eval in `domain/money`; form Save still enforces type rules (e.g. transfer > 0). Retrofit account form amounts (opening / outstanding / credit limit) via the same component. Prefer a proven keypad approach or small library if one fits — do not invent a fragile expression engine in the UI layer.
- **Chrome:** reuse §28.4–28.5 components rather than a parallel form system. Footer: Cancel yellow · Delete red (edit) · Save green.
- Ledger §10.12 / §28: density, day+weekday, T-id, muted mode·payee, icon = sub else cat.
- **Tags multi-select:** **§28.6 overflow pill row** (as many as fit, **…** opens full list including visible ones). Order = master **`sort_order`** from ticket **04** (not forced A→Z). Do not invent a second tag-chip layout.
- Single-select masters (category, mode, payee, accounts): prefer **SelectField** (or searchable sheet) in **`sort_order`** (§12.9).
- Searchable master dropdowns + **Manage** deep-links to the **Settings detail** screen for that list (§12.10) — not a wall of options on root Settings; **no create-on-type**; remarks free text + optional past suggestions.
- Optional cashback % stored as basis points; amount always calculated when needed.
- Reconcile + link blocks may appear as disabled placeholders or land fully in **07** — prefer ship form structure now, complete link/reconcile in 07 if time-boxed.
- **Save honesty:** success only after SQLite write OK; error keeps user on form.
- Status: `manual` for user creates.

## Testing Decisions

- **Must:** insert/edit/delete mid-chain recalculates; transfer dual-account effects; card spend increases outstanding; payment transfer to card reduces; overpay can go negative (§9.3, §19.4).
- Date/amount format: display changes with prefs without rewriting stored values (prefs may still be seed defaults until 08).
- Calculator: pure tests for + − × ÷ chain, sign toggle, ÷0 blocks confirm, round-to-format on commit, negative result commit — **in `domain/money`**, not UI.
- Subcategory filter + clear-on-category-change — domain or form-builder pure tests.
- Test domain + storage, not private UI state.

## What to build (demoable)

Full offline ledger: CRUD income/expense/transfer, running balances, T-ids, form + list UX using shared chrome and display prefs. Amount entry via calculator on transaction **and** account amount fields. Category-specific subcategories on the form.

## Acceptance criteria

- [x] Income / expense / transfer field rules per §10.1–10.3
- [x] Amounts as minor units; one amount role per type
- [x] Display id sequence; never reuse after delete
- [x] Running balance computed by domain/money only
- [x] Sort order per §10.6
- [x] Transfer: no category; both accounts set and different; dual ledger lines
- [x] Delete one txn with confirm → recalc
- [x] Negative expense (refund amount) allowed without link requirement yet
- [x] Add form layout per §10.4b / §28
- [x] Dynamic payee labels §10.4a
- [x] Subcategory picker filtered by selected category; mismatch cleared on category change (§12.7)
- [x] Ledger compact per §10.12 / §28
- [x] Searchable master dropdowns; Manage → **Settings list detail** (§12.10); no create-on-type
- [x] Optional: mode, tags, remarks, cashback %
- [x] Tags use overflow pill row (§28.6): **saved sort_order**, fit on screen, **…** full chooser
- [x] All master pickers on the form use **`sort_order`** from Settings
- [x] **DateField** reuses library calendar UX (§28.4); date/amount honor profile display formats; storage ISO + minor units
- [x] Amount calculator (§9.2c / §28.6): tap amount opens calc; **+ − × ÷**; live result; green tick commits; red cross discards; negatives allowed; ÷0 cannot confirm
- [x] Same calculator path used for account opening/outstanding/credit limit (shared AmountField)
- [x] Shared form chrome reused (§28.4–28.5); footer Cancel yellow / Save green
- [x] Form→storage conversion is **pure** (no React / no SQL) — same pattern as `buildAccountInput`
- [x] Save success only after SQLite confirms; failures visible (**no silent catch**)
- [x] No reinvented calendar / float money / parallel form system (§19.1)
- [x] No running-balance math inside list row components (domain only)

## Out of Scope

Refund **link** search + reverse list (07), reconcile checkbox complete (07), Settings UI for changing display prefs (08), Excel (09), recurring (10), Online push (11), freemium blocks (12).

## Further Notes

Largest Offline vertical slice — keep domain pure; avoid god-screen files (§19). Prefer **03b** + **04** done first so SelectField / OverflowPillRow / master `sort_order` APIs exist. Canonical: **PRD v4.17**.  
**Interface prep:** [05-prep-running-balance-and-seams.md](./05-prep-running-balance-and-seams.md) (running balance + calculator + storage seams; close §6.4 money debts).  
**Handoff:** “Implement ticket 05 per the prep note + Agent implementation guide; PRD §6.4 / §9.3 / §10 / §9.2c / §12.7 / §28 win; update IMPLEMENTATION.md.”

**Follow-on UX (not part of this ticket’s done criteria):** [05a — Transaction form layout revamp + master gears](./05a-transaction-form-layout-master-gears.md) — denser layout, stronger type wash, stacked Category·Sub / From·To boxes, tags button mode, FieldLabel gears → Settings manage lists with draft preserved.

---

# Agent implementation guide (clean / maintainable code — read first)

From `/clean-maintainable-code` audit of the shipped codebase. **Product rules still live in `PRD/PRD.md` v4.17.** Ticket 05 is the largest Offline slice — structure it carefully or it becomes a god screen. **Interface sketches:** [05-prep-running-balance-and-seams.md](./05-prep-running-balance-and-seams.md).

## Mandatory principles

| Principle | Apply here |
|-----------|------------|
| **Libraries first** | Reuse **DateField** (`react-native-ui-datepicker`) — do not ship a second calendar. Keyboard-aware scroll already used on AccountForm. Zod for form/storage input. **date-fns** only inside `domain/dates`. Calculator: pure domain eval; UI is a keypad shell only (library optional if one fits Expo). |
| **KISS / YAGNI** | No Online sync, freemium, Excel, refund link UI, multi-currency, or CRDT. Manual + transfer only; refund **amount** yes, **link search** is 07. |
| **UI ≠ domain ≠ storage** | Running balance, calculator eval, signed deltas, T-id rules → **domain**. Insert/update/delete txs → **storage**. Screens only bind and display. |
| **DRY** | One `AmountField` + calculator path for txn **and** account opening/limit. One DateField. Reuse SelectField / OverflowPillRow from 03b/04. Pattern after **`buildAccountInput`**: pure `buildTransactionInput` (or equivalent) separate from React form. |
| **Fail fast** | Validate type/amount/account matrix on submit; reject mismatched subcategory parent; visible error keeps user on form. |
| **No silent catch** | Every save/load path surfaces failure. |
| **One file, one job** | Split: ledger list, txn form, calculator modal, storage txs module, domain balance + calc. Avoid a single 1500-line screen. |

## Reuse before inventing (already in repo)

| Existing module | Use for |
|-----------------|---------|
| `domain/money` | Minor units, display format, **extend with calculator eval + running balance chain** |
| `domain/dates` | ISO storage, display parse, weekday — never locale strings in DB |
| `ui/components/DateField` | As-of / txn date — locked UX (Select date · Today jump · day-tap commit) |
| `ui/components/AmountField` | Wire open-calculator; retrofit AccountForm via same field |
| `ui/components/buildAccountInput.ts` | **Template** for pure form→storage conversion |
| `ui/components/SelectField`, `OverflowPillRow`, `Button`, `FieldLabel` | Form chrome |
| `ui/components/AccountForm` + account screens | Load profile display prefs pattern; save honesty |
| `storage/local/dbWrite` | Serialized writes / transactions for insert+seq |
| `storage/local/sqliteErrors` | Unique / constraint messaging if any |
| Masters list APIs from **04** | Categories/subs/modes/tags/payees **ORDER BY sort_order** |

## Suggested seams for this ticket

```
domain/money/
  runningBalance.ts     # opening + ordered deltas → per-line balances (pure)
  amountCalculator.ts   # parse keys / eval + − × ÷; ÷0; round to minor (pure)
storage/local/
  transactions.ts       # CRUD, display id seq, sort_key, tags join
ui/components/
  AmountCalculator.tsx  # keypad shell only — calls domain
  TransactionForm.tsx   # layout; calls buildTransactionInput
  buildTransactionInput.ts  # pure Zod + domain (like buildAccountInput)
  OverflowPillRow.tsx   # tags (exists)
app/
  accounts/[id]/ledger or similar
  transactions/new | [id]/edit
```

**Deep modules:**  
`listTransactionsForAccount`, `createTransaction`, `updateTransaction`, `deleteTransaction` — callers never see SQL or invent balances.

## Implementation order (keep green)

1. **Domain first:** running balance pure tests (insert/edit/delete mid-chain, transfer dual effect, card outstanding).  
2. **Domain calculator:** pure eval tests (chain, ±, ÷0, negative commit).  
3. **Storage:** transaction CRUD + T-id sequence + tags; save honesty.  
4. **UI calculator** shell + AmountField open path; retrofit AccountForm amounts.  
5. **Transaction form** using SelectField / DateField / OverflowPillRow; subcategory filter.  
6. **Ledger list** displays domain-computed running balance only.

## Explicit anti-patterns for this ticket

- Computing running balance with ad-hoc arithmetic inside list rows  
- IEEE float as ledger amount storage  
- Hand-rolled calendar instead of DateField library sheet  
- Second form design system (different footer colors / field chrome)  
- Putting calculator expression evaluation in React state only (must be domain-testable)  
- God-screen: form + ledger + calculator + SQL in one file  
- Create-on-type inventing masters from the form  
- Re-alphabetizing master pickers (must use **`sort_order`** from 04)  
- Silent `catch {}` on save  
- Storing display-format strings as ledger dates  

## Home / accounts balance note

Until this ticket, Home and Settings account cards may show **opening as current** when no txs. After 05, current balance = domain running result; **do not** denormalize balance columns as source of truth.

## Done when

Acceptance criteria above are met, domain money/balance/calculator tests green, phone smoke (create income/expense/transfer, mid-edit, colors, calculator tick/cross), and AccountForm amounts use the same calculator path.
