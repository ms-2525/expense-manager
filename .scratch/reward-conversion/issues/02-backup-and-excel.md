# 02 — Backup & Excel carry the account point value

**What to build:** A full backup taken after ticket 01 includes each account’s point value. Restoring it brings the account value back. A backup made before the feature restores accounts (and transactions) as ₹1.00 and does not fail. The export-only Excel **Accounts** sheet shows `Reward Point Value`. Transaction Excel **headers** stay unchanged. Source: `.scratch/reward-conversion/spec.md`.

**Blocked by:** 01 — Reward conversion foundation.

**Status:** ready-for-agent

**Workflow:** `.scratch/reward-conversion/AGENT-WORKFLOW.md` — `clean-maintainable-code` start + end; two sub-agent audits before done.

## Gold-standard siblings

- `importExport/fullBackup/tableColumns.ts` `TABLE_COLUMNS` + `RESTORE_COLUMN_DEFAULTS`
- `importExport/fullBackup/__tests__/roundTrip.test.ts` and `tableColumns.*.test.ts`
- `importExport/excel/masterHeaders.ts` `ACCOUNTS_HEADERS` + `exportMasters.ts` `ExportAccountRow`

## Files this ticket owns

- `importExport/fullBackup/tableColumns.ts` — add `reward_point_value_paise` to `accounts` and `transactions` column lists; `RESTORE_COLUMN_DEFAULTS` both keys `reward_point_value_paise: 100`
- `importExport/excel/masterHeaders.ts` — Accounts header `Reward Point Value`
- `importExport/excel/exportMasters.ts` — row field; format as rupees (`0.25`, `1`) via existing minor→display helpers
- Tests: round-trip, tableColumns, `exportWorkbook.test.ts` / masters export
- `features/rewardConversion/README.md` + `hostHooks.test.ts` — hooks 14–15
- `features/rewardConversion/__tests__/hostHooks.test.ts` update

## Do not

- Add a Transactions Excel column
- Change `commitImport` (ticket 03 stamps)
- Assert a non-default **transaction snapshot** round-trip (column is still DEFAULT 100 until 03). This ticket’s round-trip is the **account** value
- Import the Accounts sheet (still export-only)

## Behaviour

- New backups include both columns
- Old `.embackup` without the columns restore as 100 on both tables
- Include masters ON → Accounts sheet has `Reward Point Value`
- Transaction import template / `IMPORT_HEADERS` unchanged

## Verify

- [ ] Account value (e.g. 25 paise) survives export → wipe → restore
- [ ] Fixture without the column restores 100 and does not throw
- [ ] `npm.cmd test` + `npm.cmd run typecheck`
- [ ] AGENT-WORKFLOW audits clean

**Demo:** Set a card to ₹0.25 → Create backup → restore on a wipe → conversion list still shows ₹0.25.
