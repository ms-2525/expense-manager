# 01 — Reward conversion foundation: flag, schema, account value, screen

**What to build:** The owner opens Settings → Cashback rates, taps a new `swap-horizontal` ring (left of the cap shield), and manages one `1 pt = ₹X` per live account on **Reward conversion**. Blank field = ₹1.00. Invalid values stay on the sheet. The feature is a discardable module under `features/rewardConversion/`. Schema 35 → 36 adds `reward_point_value_paise` (default 100) to accounts **and** transactions; the transaction column stays unused until ticket 03 (`TX_SELECT` unchanged). Source: `.scratch/reward-conversion/spec.md`.

**Blocked by:** None.

**Status:** ready-for-agent

**Workflow:** `.scratch/reward-conversion/AGENT-WORKFLOW.md` — `clean-maintainable-code` Phases 0–4 **before code**; Phases 6–7 + two sub-agent audits **before done**.

## Gold-standard siblings

- Discardable module: `features/smsPayeeAliases/` (config + README + hostHooks.test) and `features/cashbackCap/` (barrel does not export UI)
- Overlay editor: `features/budget/ui/BudgetEditor.tsx` (`CenteredOverlay` + `selectSheetStyles.sheet` + `FormFooter safeArea={false}`)
- Header ring: `app/settings/cashback-rates.tsx` shield
- Soft refresh: `listRefreshPaint` + `useSoftRefreshLoading` + `LoadErrorState`
- Grouped accounts: `ui/masters/MasterAccountPicker.tsx` + `groupAccountsByTypeOrder`
- Additive migrate: `migrateCashbackRateSetColumns` in `storage/local/db.ts` (~418)
- Exclusive Save: `FormFooter` `onSave={handleSubmit}`

## Files this ticket owns (do not wander)

**Create**

- `features/rewardConversion/README.md` — copy host-hook list from the spec; mark 01 items live
- `features/rewardConversion/config.ts` — `REWARD_CONVERSION_ENABLED = true`
- `features/rewardConversion/routes.ts` — path `/settings/reward-conversion`
- `features/rewardConversion/index.ts` — config + domain + storage only (**no UI**)
- `features/rewardConversion/domain/parseInput.ts` — blank→100; reject 0 / negative / >2 decimals / junk / >100000 paise
- `features/rewardConversion/domain/listAccounts.ts` — Global vs Account-wise vs archived vs group-by-type (pure)
- `features/rewardConversion/storage/accountValue.ts` — read/write Zod `[1, 100000]` paise; **not** via `accountInputSchema`
- `features/rewardConversion/ui/RewardConversionScreen.tsx`
- `features/rewardConversion/ui/RewardConversionEditorSheet.tsx`
- `features/rewardConversion/ui/rewardConversionHeaderRing.tsx`
- `features/rewardConversion/__tests__/hostHooks.test.ts` — asserts schema/db/accounts/cashback-rates/_layout/route strings
- `features/rewardConversion/__tests__/listAccounts.test.ts`
- `features/rewardConversion/__tests__/parseInput.test.ts`
- `app/settings/reward-conversion.tsx` — thin; import UI from `features/rewardConversion/ui/*`

**Host hooks (edit)**

- `storage/local/schema.ts` — `SCHEMA_VERSION = 36`; CREATE accounts + transactions gain `reward_point_value_paise INTEGER NOT NULL DEFAULT 100`; history comment
- `storage/local/db.ts` — `if (version < 36)` ALTER if missing, then `advanceSchemaVersion(db, 36)`
- `storage/local/accounts.ts` — `Account.rewardPointValuePaise` (default 100); `mapRow` from `a.*`; **do not** extend `accountInputSchema` / Account form / `createAccount` INSERT (DEFAULT 100)
- `app/settings/cashback-rates.tsx` — ring **left of** shield; omit when flag false
- `app/settings/_layout.tsx` — `Stack.Screen name="reward-conversion" options={{ title: 'Reward conversion' }}`
- `storage/local/__tests__/migrations.test.ts` + `schema.test.ts` as needed

## Do not

- Change `TX_SELECT`, `commitImport`, `createTransaction`, pills, reports, Excel, backup lists (tickets 02–05)
- Use `MasterEditorModal` or `AmountField` (blank vs typed 0)
- Nest `Modal` under keyboard scroll
- Wipe the device DB (additive ALTER, not a CHECK rewrite)
- Put the flag in `domain/money`
- Import the feature from `domain/**`
- Add Apply-to-existing (ticket 06)

## Behaviour

- Flag false: ring omitted; opening `/settings/reward-conversion` `router.replace('/settings/cashback-rates')`
- List: `listAccounts` (no archived). Cashback scope Global → all live; Account-wise → live accounts with ≥1 scoped `cashback_rates.account_id`; empty copy when none. `groupAccountsByType` → `groupAccountsByTypeOrder` headers/counts
- Row: `1 pt = ₹0.25`; `1 pt = ₹1.00` muted
- Sheet title = account name; `TextField` `keyboardType="decimal-pad"`; Cancel / Save silent; double-tap safe
- Typed `0` is an error; empty/clear saves 100
- First load fail → `LoadErrorState` Try again; later fail → last list + inline error (`listRefreshPaint`)
- Hooks always run above any `paint === 'loading'` return

## Verify

- [ ] `npm.cmd test` + `npm.cmd run typecheck` green
- [ ] Migration tests: existing rows read 100; CREATE has the columns; version stamps 36 after the step
- [ ] Parse/list tests as above
- [ ] `hostHooks.test.ts` covers this ticket’s core strings
- [ ] AGENT-WORKFLOW start checklist + two audits pasted; open bugs none

**Demo:** Cashback rates → ring → HDFC → `0.25` → Save → row reads `1 pt = ₹0.25`. Flag false → ring gone.
