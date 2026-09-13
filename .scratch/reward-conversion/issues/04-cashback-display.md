# 04 — Pill, form, detail, recurring well

**What to build:** Surfaces print the conversion without a second math engine. Ledger pill `5%*0.25 CB` (plain `5% CB` at ₹1.00 / flag off; bare `0% CB`). Cashback % well `5%*0.25` with signed ₹ as `valueAccent`. Picker sheet options stay `5%`. Source: `.scratch/reward-conversion/spec.md`.

**Blocked by:** 03 — Stamp + formula + row mapping.

**Status:** ready-for-agent

**Workflow:** `.scratch/reward-conversion/AGENT-WORKFLOW.md` — `clean-maintainable-code` start + end; two sub-agent audits before done.

## Gold-standard siblings

- Pill: `ui/components/transactionLedgerRow.ts` `ledgerPills` (~106–112)
- Accent: `ui/components/SelectField.tsx` `valueAccent` (~155–335) — closed text is `selected.label` today (**273**). Need `closedValueLabel?: string` so the well can be `5%*0.25` while options stay `5%`
- Form options: `ui/components/transactionFormDerived.ts` `liveCashbackDisplay`, `mergeCashbackSelectOptions`, `cashbackRateOptionsFromBp`
- Form well: `TransactionFormMetaSection.tsx`, `useTransactionFormOptions.ts`
- Detail: `TransactionDetailView.tsx`
- Recurring: `ui/recurring/RecurringTemplateForm.tsx` `valueAccent` (same well, **live** account value)

## Files this ticket owns

**Feature formatters (pure)**

- `features/rewardConversion/domain/format.ts` — pill label; closed well label; uses `resolveRewardPointValuePaise` + `formatPercentLabel`. No ₹ on the point number. `*` join only when resolved value ≠ 100 and % is not the bare `0% CB` case
- Tests for those strings

**Core chrome (safe to keep after discard)**

- `ui/components/SelectField.tsx` — optional `closedValueLabel`; sheet rows still `option.label`

**Hosts**

- `ui/components/transactionLedgerRow.ts` — pill via formatter; pass snapshot from the row (mapping from 03)
- `ui/components/transactionFormDerived.ts` — `liveCashbackDisplay` takes resolved paise; New vs Edit rule lives in a small helper (not in JSX)
- `ui/components/useTransactionFormOptions.ts` — New/copy/SMS: live account value; Edit: stored snapshot unless account or % changed this session; pass `closedValueLabel` + existing `valueAccent`
- `ui/components/TransactionFormMetaSection.tsx` / form wiring
- `ui/components/TransactionDetailView.tsx` — stored snapshot
- `ui/recurring/RecurringTemplateForm.tsx` — live account value; no snapshot column
- Tests: `transactionLedgerRow.test.ts`, `transactionFormDerived.test.ts`
- README + hostHooks 19–20

## Do not

- Put `*0.25` on sheet option labels (including the selected row)
- Caption under the amount (accent stays on Cashback %)
- Star/superscript
- Change report rows (ticket 05)
- Re-implement cashback ₹ in the UI (use ticket 03 helpers + resolve)

## Behaviour

- Copy-as-new: well uses the **selected account’s live** value, not a copied snapshot (`asTransactionCopySeed` may spread fields; ignore snapshot for New preview)
- Free-typed %: well still joins the account/snapshot value; option list may add a plain `7.5%` row (`mergeCashbackSelectOptions`)
- Flag off or resolved 100: well `5%`, pill `5% CB` — identical to today

## Verify

- [ ] Pill cases: `5%*0.25 CB`, `5% CB`, `0% CB`
- [ ] Form/detail a11y/closed string includes well + accent
- [ ] Recurring preview follows live account
- [ ] `npm.cmd test` + `npm.cmd run typecheck`
- [ ] AGENT-WORKFLOW audits clean

**Demo:** Points card 0.25 → New expense 5% well `5%*0.25 · +₹…`; ledger pill `5%*0.25 CB`. Neutral card unchanged.
