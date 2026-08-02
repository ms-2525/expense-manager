# Ledger list prototypes — 5 layout options

Open **`index.html`** in a browser (double-click or `npx serve prototype/ledger-list`).

## Design research (summary)

Patterns seen across **Monzo**, **YNAB**, **Copilot Money**, **expense-manager**, and bank-statement UIs:

| Pattern | Why it works |
|--------|----------------|
| **Date section headers** with sticky day label + optional day net | Anchors scanning; users think in calendar days |
| **Type at a glance** (color stripe, dot, or tint) | Income / expense / transfer must not require reading text |
| **Category · subcategory** as primary title | Matches mental model from entry form |
| **Amount + running balance** right-aligned, tabular figures | Amount is the scan target; balance is secondary audit trail |
| **Progressive density** — notes/payee/mode on 2nd–3rd lines, clamped | Monzo-style: show useful fields without opening detail |
| **Edge-to-edge rows + hairline dividers** (not floating cards) | Feels like a ledger/register; fits more rows on screen |
| **Cashback as micro-badge** | Small % chip — never competes with amount |

**Avoid:** speech-bubble icons for notes (reads as SMS), duplicate debit/credit wording when the app uses Income/Expense/Transfer, and heavy card chrome between every row.

## Required fields (all 5 options)

- Date grouping
- Category + subcategory
- Amount + running balance (after line)
- Notes — max **2 lines**, ellipsis if longer
- Type indicator (income / expense / transfer)
- Cashback % when applicable
- Payee + payment mode

## Options at a glance

| # | Name | Idea |
|---|------|------|
| A | **Ledger Register** | Full-bleed list, left color rail, reference-aligned |
| B | **Monzo Quiet** | Minimal rows, type dot, muted meta line |
| C | **Tinted Wells** | Soft type wash per row inside date blocks |
| D | **Timeline Rail** | Vertical spine + nodes; notes in shaded block |
| E | **Split Ledger** ★ | Left story + pills / right numbers — **selected** → `option-e.html` |

Pick one (or mix elements) before implementing in `TransactionLedgerCard` + `ledger.tsx`.
