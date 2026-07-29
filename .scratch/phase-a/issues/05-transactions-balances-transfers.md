# 05 — Transactions + running balances + transfers

**PRD:** A4 · §§10.1–10.7, 10.10–10.12, 9.2c, 9.3, 12.7, 12.9, 28.4–28.5, 28.7, 28.10, 28.12  
**Blocked by:** 04 — Masters (Global) + Others + Settings CRUD  
**Soft preferred before start:** 03b — Account types + overflow pill pattern (tags reuse §28.10)  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.11**

## Problem Statement

Users need to record income, expense, and transfers with trustworthy running balances and stable `T-…` ids. Refunds are negative expenses (link UI is ticket 07). Amount entry should support a **calculator**; subcategories must stay **category-specific**.

## Solution

Full transaction CRUD; one amount role per type; display ids never reused; running balances via `domain/money` only; transfer is one record on both ledgers; form and ledger match §10.4a–b / §10.12 / §28.

Reuse shared field chrome from accounts (§28.7): DateField, AmountField, **AmountCalculator**, FieldLabel, Cancel/Save pills. Date and amount **display** follow profile prefs; storage stays ISO dates + integer minor units.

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

- Types and field matrix §10.1–10.3; amounts minor units; one role non-zero per type.
- Refund = negative `expense_amount_minor`; full link UI in **07**.
- Display id sequence from `user_profile.next_display_txn_seq`; never reuse after delete.
- Sort: date/time, then created_at / sort_key (§10.6).
- Transfer: no category; both accounts required and distinct; appears on both account ledgers with each side’s running balance.
- Running balance: **only** `domain/money` from opening + ordered txs; UI displays result.
- Form §28.4 / §10.4b: account above type; cat+sub side by side; tags pills; large remarks; type tint; icons once; dynamic payee labels §10.4a.
- **Subcategories are category-specific (§12.7):** subcategory options = children of selected category only; change category → clear subcategory if parent no longer matches; Others has no subs; storage must not accept mismatched parent.
- **Dates:** display/parse via profile `date_display_format` + weekday helpers; store **ISO only** (`domain/dates`). Do not invent a second date path.
- **Amounts:** display via profile `amount_display_format` (`domain/money`); store minor units only.
- **Amount calculator §9.2c / §28.12 (shared):** tap `AmountField` → calculator screen/modal; keys **+ − × ÷**, digits, clear, backspace, **±**; live result; **green tick** commits to field; **red cross** (and back) discards; **negative finals allowed**; decimal-safe eval in `domain/money`; form Save still enforces type rules (e.g. transfer > 0). Retrofit account form amounts (opening / outstanding / credit limit) via the same component.
- **Chrome:** reuse §28.7 components rather than a parallel form system.
- Ledger §10.12 / §28.5: density, day+weekday, T-id, muted mode·payee, icon = sub else cat.
- **Tags multi-select:** reuse **§28.10 overflow pill row** from ticket **03b** (as many as fit, **…** opens full list including visible ones). Order = master **`sort_order`** from ticket **04** (not forced A→Z). Do not invent a second tag-chip layout.
- All master dropdowns (category, subcategory, mode, payee, tags): options in **`sort_order`** (§12.9).
- Searchable master dropdowns + **Manage** deep-links to the **Settings detail** screen for that list (§12.10) — not a wall of options on root Settings; **no create-on-type**; remarks free text + optional past suggestions.
- Optional cashback % stored as basis points; amount always calculated when needed.
- Reconcile + link blocks may appear as disabled placeholders or land fully in **07** — prefer ship form structure now, complete link/reconcile in 07 if time-boxed.
- **Save honesty:** success only after SQLite write OK; error keeps user on form.
- Status: `manual` for user creates.

## Testing Decisions

- **Must:** insert/edit/delete mid-chain recalculates; transfer dual-account effects; card spend increases outstanding; payment transfer to card reduces; overpay can go negative (§9.3, §19.4).
- Date/amount format: display changes with prefs without rewriting stored values (prefs may still be seed defaults until 08).
- Calculator: pure tests for + − × ÷ chain, sign toggle, ÷0 blocks confirm, round-to-format on commit, negative result commit.
- Subcategory filter + clear-on-category-change.
- Test domain, not private UI state.

## What to build (demoable)

Full Offline ledger: CRUD income/expense/transfer, running balances, T-ids, form + list UX using shared chrome and display prefs. Amount entry via calculator on transaction **and** account amount fields. Category-specific subcategories on the form.

## Acceptance criteria

- [ ] Income / expense / transfer field rules per §10.1–10.3
- [ ] Amounts as minor units; one amount role per type
- [ ] Display id sequence; never reuse after delete
- [ ] Running balance computed by domain/money only
- [ ] Sort order per §10.6
- [ ] Transfer: no category; both accounts set and different; dual ledger lines
- [ ] Delete one txn with confirm → recalc
- [ ] Negative expense (refund amount) allowed without link requirement yet
- [ ] Add form layout per §10.4b / §28.4
- [ ] Dynamic payee labels §10.4a
- [ ] Subcategory picker filtered by selected category; mismatch cleared on category change (§12.7)
- [ ] Ledger compact per §10.12 / §28.5
- [ ] Searchable master dropdowns; Manage → **Settings list detail** (§12.10); no create-on-type
- [ ] Optional: mode, tags, remarks, cashback %
- [ ] Tags use overflow pill row (§28.10): **saved sort_order**, fit on screen, **…** full chooser
- [ ] All master pickers on the form use **`sort_order`** from Settings
- [ ] Date/amount fields honor profile display formats; storage ISO + minor units
- [ ] Amount calculator (§9.2c / §28.12): tap amount opens calc; **+ − × ÷**; live result; green tick commits; red cross discards; negatives allowed; ÷0 cannot confirm
- [ ] Same calculator path used for account opening/outstanding/credit limit (shared AmountField)
- [ ] Shared form chrome reused (§28.7) where applicable
- [ ] Save success only after SQLite confirms; failures visible

## Out of Scope

Refund **link** search + reverse list (07), reconcile checkbox complete (07), Settings UI for changing display prefs (08), Excel (09), recurring (10), Online push (11), freemium blocks (12).

## Further Notes

Largest Offline vertical slice — keep domain pure; avoid god-screen files (§19). Prefer **03b** done first so OverflowPillRow exists for tags.
