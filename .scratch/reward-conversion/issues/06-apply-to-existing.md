# 06 — Apply to existing cashback

**What to build:** On the Reward conversion sheet, `Apply to existing cashback (N)` (hidden at N = 0) opens a warning, then in **one** write saves the card value and restamps every cashback-% transaction on that **primary account** (0% included). Each row keeps its %. Templates untouched. Paints invalidate. Source: `.scratch/reward-conversion/spec.md`.

**Blocked by:** 01 — Foundation; 03 — Stamp + formula.

**Status:** ready-for-agent

**Workflow:** `.scratch/reward-conversion/AGENT-WORKFLOW.md` — `clean-maintainable-code` start + end; two sub-agent audits before done.

## Gold-standard siblings

- Warning stacked on an editor: `MasterEditorModal` + `UnsavedChangesDialog` / `WarningDialog` (CenteredOverlay, not `Alert.alert`)
- Exclusive confirm: `WarningDialog` `onConfirm` = async write
- Paint: `invalidatePaintsForAccounts`
- Count must equal UPDATE predicate

## Files this ticket owns

- `features/rewardConversion/domain/applyPredicate.ts` — pure: which txns count (cashback_rate_set = 1, primary account, not transfer)
- `features/rewardConversion/storage/accountValue.ts` (or `apply.ts`) — `countCashbackTxnsForAccount` + `applyRewardPointValueToExisting` in one `runDbWrite`/`withDbTransaction`:
  1. UPDATE account paise
  2. `UPDATE transactions SET reward_point_value_paise = ? WHERE user_id = ? AND cashback_rate_set = 1 AND ((type = 'expense' AND outflow_account_id = ?) OR (type = 'income' AND inflow_account_id = ?))`
  3. `invalidatePaintsForAccounts`
- `features/rewardConversion/ui/RewardConversionEditorSheet.tsx` — button label with count; hide at 0; warning copy; Keep editing leaves sheet open
- Tests: restamp, count, 0 hidden, templates unchanged, transfers skipped, 0% included
- README host hooks if any new core import (should be none — stay in the feature)

## Do not

- `WHERE account_id = ?` — **that column does not exist**
- Restamp templates
- Two writes (value then restamp)
- A second mutex besides FormFooter / WarningDialog locks
- Silent apply

## SQL (copy this)

There is no `transactions.account_id`. Primary account matches `listAnalysisLines`:

```sql
UPDATE transactions
   SET reward_point_value_paise = ?, updated_at = ?
 WHERE user_id = ?
   AND cashback_rate_set = 1
   AND (
     (type = 'expense' AND outflow_account_id = ?)
     OR (type = 'income' AND inflow_account_id = ?)
   )
```

Count SELECT uses the same WHERE. Button and warning use that number.

## Behaviour

- Warning: `N transactions on <Card> will be updated to 1 pt = ₹0.50` and cashback amounts will change. Keep editing / Update N
- After confirm: list, ledger, cards, reports refresh via existing paint invalidation (need 04/05 to *see* conversion chrome; amounts follow 03 immediately)

## Verify

- [ ] Storage tests above
- [ ] `npm.cmd test` + `npm.cmd run typecheck`
- [ ] AGENT-WORKFLOW audits clean

**Demo:** Card has 12 cashback txns → Apply (12) → warning → Update 12 → those rows’ snapshots match the new value; a later template Accept still reads live.
