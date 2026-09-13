# 07 — Off switch + detach proof

**What to build:** With `REWARD_CONVERSION_ENABLED` false the app matches **pre-feature** behaviour: ring and route gone, no `*value` text, cashback ₹ = amount × %, By-rate sort `|₹|` first, matrix `%` desc then count. Stored paise stay. Flipping true again shows the feature with those values. Prove discard still means “revert listed host hooks”; do not delete the folder in this ticket. Source: `.scratch/reward-conversion/spec.md`.

**Blocked by:** 04 — Display; 05 — Reports.

**Status:** ready-for-agent

**Workflow:** `.scratch/reward-conversion/AGENT-WORKFLOW.md` — `clean-maintainable-code` start + end; two sub-agent audits before done.

## Gold-standard siblings

- `features/smsPayeeAliases/config.ts` + `offSwitch.test.tsx`
- `features/smsMappings/config.ts` (flag in the feature, not domain/money)
- Spec kill switch vs locked By-rate sort (flag **on** keeps new sort at ₹1.00; flag **off** restores old sort)

## Files this ticket owns

- Tests only unless a host missed the flag:
  - `features/rewardConversion/__tests__/offSwitch.test.ts` (and UI if a sibling exists) — resolve→100; pill `5% CB`; well `5%`; report compare function is `|₹|` first when flag false
  - Doorway: ring not rendered / route redirects (one screen-level assertion)
  - `hostHooks.test.ts` complete vs spec host-hook list (01–21)
- README “Discard recipe” filled with the numbered hooks and: columns may stay; 2-arg `cashbackAmountMinor` must still exist; no down migration

## Do not

- Add `if (REWARD_CONVERSION_ENABLED)` on ledger/form/detail/report **screens**. Math/format/sort read `resolveRewardPointValuePaise` / builders. Only ring + route guard branch in UI
- Rewrite stored rows to 100 when turning the flag off
- Delete `features/rewardConversion/` in this ticket (that is a future discard using the README)

## Behaviour

- Flag false + stored 25 paise: ₹ and strings as if 100; By-rate order pre-feature
- Flag true again: `5%*0.25` and converted ₹ return with no data rewrite
- Flag true + all values 100: only By-rate **sort** differs from today (locked)

## Verify

- [ ] Off-path tests
- [ ] hostHooks list matches spec
- [ ] `npm.cmd test` + `npm.cmd run typecheck`
- [ ] AGENT-WORKFLOW audits clean

**Demo:** Set Millennia to ₹0.25, confirm pill `5%*0.25 CB`, set flag false (code), reload: pill `5% CB`, ring gone, report order old. Flag true: conversion returns.
