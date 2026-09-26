# 01 — Cashback % suggest engine

**What to build:** Given dummy past spends and a form match (account + category + sub + payee), the app can say which nominal cashback %s were used, how common each is of **all** matching spends, and whether one rate is 100% (auto-fill). No form UI yet — behaviour is proven with fixtures.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**Parent spec:** `.scratch/cashback-rate-suggestions/spec.md`  
**Workflow:** `.scratch/cashback-rate-suggestions/AGENT-WORKFLOW.md` — `clean-maintainable-code` Phases 0–4 **before code**; Phases 6–7 + two sub-agent audits **before done**. Exhaustive track: **logic/calculations**.

## Gold-standard siblings

- `domain/analysis/cashbackRatesReport.ts` (usage counts; do **not** reuse pair keys / matrix rows for this output)
- `domain/money` `formatPercentLabel` + `roundHalfAwayFromZero` (share integers)
- `domain/transactions` cashback apply (blank ≠ 0%; transfers never get a %)
- SMS mappings ticket 01: dummy-data engine tests, no React, no SQLite

## Files this ticket owns (do not wander)

**Create**

- Pure suggest module next to transaction/cashback domain (one function + types). Input rows `{ accountId, categoryId, subcategoryId, payeeId, percentBp }` with `percentBp: number | null` for no rate. Output `{ pills, autoFillPercentBp }`.
- Table-driven tests for that function.

**Do not** edit TransactionForm, FieldLabel, storage, or Analysis report UI.

## Behaviour

- No category on the match → empty pills, no auto-fill
- Other account’s spends do not count
- `null` sub matches only `null` sub; `null` payee matches only `null` payee
- No-rate (`null` %) is in the denominator, never a pill
- Stored 0% is a pill
- 7× 1%, 2× 5%, 1× blank of 10 → pills `1%` usage 70 then `5%` usage 20; `autoFill` null
- 10× 5% → one pill usage 100 and `autoFill` 5%
- 9× 5%, 1× blank → `5%` usage 90, no auto-fill
- Sort: usage desc, then % desc
- Two 5% with different point values still one 5% (fixtures have no point value)
- Share = round half-away-from-zero of count/total×100

## Verify

- [x] Table-driven tests cover every branch above (empty, wrong account, empty sub/payee, blank vs 0%, 100% auto-fill, mixed, no-rate-only, rounding 7/10=70, sort) — `domain/transactions/__tests__/cashbackSuggest.test.ts` (22 cases; demo `1% (~70%)` / `5% (~20%)`)
- [x] No React, no SQLite in this ticket — only `domain/transactions/cashbackSuggest.ts` + tests + barrel export
- [x] `npm.cmd test` + `npm.cmd run typecheck` green — 484 suites / 3357 tests; tsc --noEmit exit 0
- [x] AGENT-WORKFLOW start checklist + two audits pasted; open bugs none — spec `01a0bd53-73bd-7e02-9380-32f375990067`; standards `01a0bd53-73be-7cc0-b6b7-663cbac73493`

**Demo:** tests only — `1% (~70%)` / `5% (~20%)` example is a fixture assertion.
