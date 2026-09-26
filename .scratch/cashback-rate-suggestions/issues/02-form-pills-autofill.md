# 02 — Form chips, hide/show, auto-fill

**What to build:** On Add / Edit transaction, when Cashback % is None, tappable chips appear under the field for the current account + category + sub + payee. Chip reads **`5% (~70%)`** (rate normal, usage smaller). Tap fills and hides (SMS payee). None shows them again and does not instantly auto-fill a 100% rate. A new spend whose history is 100% one rate gets that % filled. Edit/copy with a % already set is not overwritten. Transfers unchanged.

**Blocked by:** 01 — Cashback % suggest engine

**Status:** ready-for-agent

**Parent spec:** `.scratch/cashback-rate-suggestions/spec.md`  
**Workflow:** `.scratch/cashback-rate-suggestions/AGENT-WORKFLOW.md`  
**Exhaustive track:** logic (policy) + **UI/UX** (chip states). No new DB tables.

## Gold-standard siblings

- `SmsPayeeMatchPills` + `useSmsPayeeMatch` (hide after pick, None restores, auto-fill lock)
- `TransactionFormSecondaryFields` (pills under Payee)
- `TransactionFormMetaSection` Cashback `SelectField`
- `FilterChip` chrome (do not use count badge for `~70%`)
- Ticket 01 suggest function (call it; do not re-sum in the screen)

## Files this ticket owns (do not wander)

- Storage: a small reader of past spends for **this account** (category, sub, payee, stored % or blank). Reuse public storage APIs; do not raw-SQL from UI. Exclude transfers.
- Policy hook (SMS payee sibling): pills visible, auto-fill, userClearedForKey, match-key reset.
- Chip row under Cashback % on Add **and** Edit (not Recurring).
- Tests: hook + pills component + engine still green. Load/query tests with fixtures if the reader is new.

**Do not** add the report-gear button (ticket 03). Do not change Analysis reports.

## Behaviour

- Pills only while Cashback % is None and suggest returned pills
- Label: `formatPercentLabel` + smaller `(~N%)`
- Wrap row under the field; same gap trick as payee pills
- State machine from the spec (matchKey / userClearedForKey / mayAutoFill)
- Edit/copy seed with a %: no auto-fill
- No category: no pills
- Transfer: field stays hidden
- Reload options on focus so a newly saved spend can appear next time — do not invent a paint cache
- Nominal % only

## Verify

- [x] Hook tests: auto-fill 100%; no auto-fill when 90%+blank; None lock; match-key change unlocks; Edit seed not overwritten; hide when filled; show when None — `ui/hooks/__tests__/useCashbackPercentSuggest.test.tsx`
- [x] Chip tests: `5% (~70%)` two type sizes; tap calls onPick with that % — `ui/components/__tests__/CashbackSuggestPills.test.tsx`
- [x] Reader excludes other accounts, transfers, and maps blank vs 0% — `storage/local/__tests__/cashbackSuggestSpends.test.ts`
- [x] Add and Edit both show the row; Recurring does not — `ui/components/__tests__/cashbackSuggestHost.test.ts`
- [x] `npm.cmd test` + `npm.cmd run typecheck` green — 488 suites / 3373 tests; tsc --noEmit exit 0 (plus 2 later hook/chip assertions)
- [x] Two audits pasted; open bugs none — spec `01a0bd61-c4ac-7bf2-bb55-b85df5591062`; standards `01a0bd61-c4ac-7bf2-bb55-b860a1ef2b4f`

**Demo:** New expense, same account/cat/sub/payee as history 7×1% + 2×5% + 1 blank → chips `1% (~70%)` then `5% (~20%)`. Tap 1% → field 1%, chips gone. None → chips back, field empty.
