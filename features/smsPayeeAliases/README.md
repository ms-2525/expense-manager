# SMS payee aliases

**Discardable feature.** Live code lives under `features/smsPayeeAliases/`.
Owner-defined helper words on each payee, plus the payee **name**, fill the
Payee field on SMS Add (inbox + notification). Not a second SMS mappings
engine.

## What it does

- Settings → Payees Add/Edit: **Aliases** chips (shared SMS Helper chip
  chrome) + an always-visible dashed **+ Add alias** row (tinted neutral via
  `smsKeywordAddAccent`, same rule as the SMS Helper keyword rows) that opens an
  Add-alias popup (big field, live inline errors, Add disabled until
  valid). Phrases allowed (`APL`, `AMAZON PAY`).
- List row shows aliases as read-only pills, dot-separated, wrapping.
- Unique pool (trim ends, ignore capitals, keep inner spaces): a phrase
  cannot be a name or alias on two payees in the same scope.
- SMS Add: exact whole-phrase match in the body (`APL` yes, `MAPLO` no;
  inner spaces must match). 0 hits → blank; 1 → quiet fill; 2+ → tappable
  names under Payee (A–Z), then hide after a pick. Transfers fill too.
- Bank SMS notification title includes that same quiet-fill name
  (Amount | Payee | Date | Time). No hit or several hits omit Payee.
- Payee picker rows stay name-only; search still matches aliases.
- Full backup round-trips `payee_aliases`. Excel export adds an `Aliases`
  column; import ignores it. Export still emits `Aliases` even when the
  master switch is off (exported data outlives the flag).
- Scope conversion carries aliases: Global → Account-wise copies each
  alias row onto every account clone; Account-wise → Global unions onto the
  survivor (dupes skipped). Deleting a payee / account deletes only that
  scope's alias rows.

## Product knobs (`config.ts`)

| Constant | Meaning | Default |
|----------|---------|---------|
| `SMS_PAYEE_ALIASES_ENABLED` | Master switch (UI + SMS fill) | `true` |
| `SMS_PAYEE_ALIAS_MIN_LENGTH` | After trim ends; inner spaces count | `3` |
| `SMS_PAYEE_ALIAS_MAX_LENGTH` | Same cap as payee name | `80` |

**false** hides editor / list pills / SMS fill / picker search-by-alias.
Table, backup, and write uniqueness stay.

## Integration points (remove these to discard)

1. `storage/local/schema.ts` — `getPayeeAliasCreateStatements` splice,
   `SCHEMA_VERSION` (v35), `PHASE_A_TABLES`, version-history comment
2. `storage/local/db.ts` — `migratePayeeAliasTables` (v35,
   `CREATE IF NOT EXISTS`)
3. `storage/local/wipeLocalData.ts` — `payee_aliases` in the wipe order
4. `storage/local/payees.ts` — `assertPayeeNameAvailable` on create/update,
   `deletePayeeAliases` on deletePayee
4b. `storage/local/accounts.ts` — `deletePayeeAliasesForAccount` before the
    scoped payees DELETE on account delete
4c. `storage/local/masterScopeConversion.ts` — `copyPayeeAliases` per clone
    (Global → Account-wise), `movePayeeAliases` onto the survivor
    (Account-wise → Global merge, before the loser DELETE)
5. `importExport/fullBackup` — `payee_aliases` in `BACKUP_TABLE_KEYS`,
   `TABLE_COLUMNS`, `INSERT_ORDER` / `DELETE_ORDER`, restore integrity,
   counts + restore wipe warning
6. `importExport/excel` — Payees export `Aliases` column (`loadExportData`,
   `exportMasters`, `masterHeaders`)
7. `ui/masters/simpleMasterConfigs.ts` — `enhancePayeesManageConfig`
8. `ui/masters/SimpleMasterManageScreen.tsx` — optional editor extra /
   row pills / search haystack slots + generic `extraInvalidTitle` invalid
   dialog title (defaults `'Could not add'`; this feature passes
   `'Could not add alias'`). Safe to keep; unused without #7
9. `ui/components/SelectField.tsx` — optional `searchText` on options
10. `ui/components/TransactionForm.tsx` + `TransactionFormSecondaryFields`
    + `useTransactionFormOptions` (`scopedPayees`) — SMS match + picker search
11. `app/transactions/new.tsx` — `smsPayeeMatchEnabled` on SMS Add
12. `docs/IMPLEMENTATION.md` + `AI_LEDGER.md`
13. Bank SMS tray payee — `ui/sms/syncSmsLiveTrayGate.ts` writes payees
    into `sms_live_native.json`; `plugins/smsLiveNativeSources.js` renders
    the quiet-fill name in every app state. `smsTrayPayeeName` documents the
    matching rule for parity tests.
