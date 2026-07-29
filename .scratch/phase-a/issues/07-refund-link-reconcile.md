# 07 — Refund link + reverse “Linked transactions” + reconcile

**PRD:** A6 · §§10.8, 10.8.1, 10.9, 28.4  
**Blocked by:** 05 — Transactions + running balances + transfers  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.13**

## Problem Statement

Refunds need an optional reference to an original spend. Users opening the **original** must also see which refunds/related txs point at it. Reconciliation is a soft “matched to statement” marker only.

## Solution

One-way storage on child (`linked_transaction_id`). Search to set link; Add refund shortcut. Original **detail** shows reverse **Linked transactions** list (many→one). Reconcile checkbox with no edit lock. Delete original clears children’s links.

## User Stories

1. As a user, I want to link a refund to an original expense, so that I can see the relationship later.
2. As a user, I want search by remarks/date/amount/tags/mode/payee/T-id, so that I can find the original without losing my form draft.
3. As a user, I want “Add refund” from an original to pre-fill the link, so that linking is fast.
4. As a user viewing the original, I want a **Linked transactions** section, so that I know refunds exist without hunting.
5. As a user, I want to tap a linked row to open it, so that navigation is two-way.
6. As a user, I want at most one original per child, so that the model stays simple.
7. As a user, I want many refunds to one original, so that partial refunds are possible.
8. As a user, I want reconcile checkbox, so that I can mark statement matching without locking the row.
9. As a user, I want link before reconcile on the form, so that layout matches design.
10. As a user, if I delete the original, I do not want orphan broken links, so that children clear their link.

## Implementation Decisions

- **Library-first (§5.8 / §19.1 / §28.0):** reuse transaction form chrome from **05** (DateField library sheet, AmountField calculator, SelectField, Cancel yellow / Save green). Prefer existing search/list patterns; do not invent a second form system for link UI.
- Storage: only child has `linked_transaction_id` (max one original). Many children → one original.
- Reverse UI **§10.8.1**: on original detail, query children; omit section when empty; show T-id, date, amount, short remarks/type; tap opens.
- Child detail/edit: show linked original T-id; tap opens; clear/change on edit.
- Ledger list badge: **not required** Phase A.
- No reverse array column.
- Delete original: **prefer clear** children’s `linked_transaction_id` (§10.8.1).
- Reconcile: boolean default false; no lock; import has no column (imports false); export includes (09).
- Form placement: Link block immediately before Matched to statement (§10.4b / §28.4).
- Reference only — link does not auto-change amounts.

## Testing Decisions

- Max one original per child; reverse query returns all children; delete original clears links.
- Behavior tests on storage/domain; light UI checks optional.

## What to build (demoable)

Full link UX both directions on detail + reconcile marker. Reuse amount calculator / form chrome from **05** when editing amounts.

## Acceptance criteria

- [ ] Optional single `linked_transaction_id` on child (at most one original)
- [ ] Many children may point to the same original
- [ ] Search overlay keeps form draft; filters per §10.8
- [ ] “Add refund” from original pre-fills link
- [ ] Link control on form immediately before reconcile
- [ ] **Original detail:** “Linked transactions” section when any child points here; omit if empty; tap opens child
- [ ] **Child detail/edit:** shows linked original; tap opens; can clear/change
- [ ] No reverse column stored; reverse via query + index
- [ ] Delete original clears children’s links
- [ ] `is_reconciled` boolean; no edit lock; default false
- [ ] Link is reference only (no automatic amount change)

## Out of Scope

Ledger list “has links” badge; formal reconciling engine; refund toggle type.

## Further Notes

Maps to PRD acceptance: negative expense refunds + optional link UX + §10.8.1. Amount entry on refund form already follows §9.2c (calculator) from ticket **05**.
