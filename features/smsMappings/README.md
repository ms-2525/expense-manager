# SMS mappings

**Discardable feature.** Live mapping code lives under `features/smsMappings/`.
**Parked:** `SMS_MAPPINGS_ENABLED = false` — the Intelligence tile and SMS Add
fill are off. Do not enable unless the owner explicitly asks. This is still
the **only** SMS labeller — silent SMS Autofill is retired (folder + tables
gone; v34 drops leftover `sms_autofill_*`). Do not rebuild a second guesser.

## What it does

- Owner-defined mapping rules for SMS Add: if the SMS contains the match
  text, pre-fill category / subcategory / payee. Rules are visible and
  editable in Settings → Intelligence → SMS mappings (Android).
- Match language (locked, prototype behaviour):
  - `(word)` or `(word+word)`; groups separated by commas.
  - Plus = AND (every term must be a whole-token match in the body).
  - Comma = OR (any group matching is enough).
  - Case-insensitive; whole tokens only (`swiggy` matches `SWIGGY BANGALORE`
    and `swiggy@ybl`, not `SWIGGYBANGALORE`).
  - Overlap: one group is the same as, or fully inside, the other.
    `(swiggy)` overlaps `(swiggy+upi)`; `(swiggy+upi)` and `(swiggy+neft)`
    do not overlap and can both be saved.
  - Winning rule: among live mappings that match, the matching group with
    the most terms wins (ties keep storage order).
- Suggestions: Analyse saved SMS-status transactions on demand, grouped by
  the body merchant word (shared body-signal extract). Words already covered
  by a live mapping go under **Already mapped**; the rest are new suggestions
  at or above the chosen “At least N SMS” count.

## Layout

| Path | Role |
|------|------|
| `domain/matchExpression.ts` | Pure parse / whole-token match / overlap / winning fill |
| `domain/analyse.ts` | Pure Analyse partition (already mapped vs new vs below count) |
| `domain/extractSignal.ts` | Shared body-signal extract (UPI local-part, paid-to / spent-at phrases) |
| `domain/types.ts` + `domain/index.ts` | Engine types + barrel |
| `config.ts` | Product knobs |

The engine is pure (no React, no SQLite). Screens and storage call it —
match rules are never re-implemented in UI.

## Product knobs (`config.ts`)

| Constant | Meaning | Default |
|----------|---------|---------|
| `SMS_MAPPINGS_ENABLED` | Product on/off. **false** = no tile, no SMS Add fill. Code stays. Flip only when the owner **explicitly** asks | `false` |
| `SMS_MAPPINGS_MIN_COUNT_OPTIONS` | Suggestions “At least N SMS” dropdown | `[2, 3, 4, 5, 6]` |
| `SMS_MAPPINGS_DEFAULT_MIN_COUNT` | Count the screen starts on | `2` |
| `SMS_MAPPINGS_ALLOW_WEAK_TOKEN` | Residual-token path in the body-signal extract | `false` |

## Integration points (remove these to discard)

1. `storage/local/schema.ts` — `getSmsMappingCreateStatements` splice,
   `SCHEMA_VERSION` (v34), `PHASE_A_TABLES`, version-history comment
2. `storage/local/db.ts` — `migrateSmsMappingTables` (v33,
   `CREATE IF NOT EXISTS`) + `migrateDropSmsAutofillTables` (v34 —
   remove this step too when discarding the whole SMS labelling area)
3. `storage/local/wipeLocalData.ts` — `sms_mappings` in the wipe order
4. `storage/local/categories.ts` / `subcategories.ts` / `payees.ts` — the
   `clearSmsMapping*Refs` calls on master delete (field clears, rule stays)
5. `importExport/fullBackup` — `sms_mappings` in `BACKUP_TABLE_KEYS`,
   `TABLE_COLUMNS`, `INSERT_ORDER` / `DELETE_ORDER`, restore integrity refs,
   counts + restore wipe warning, restore confirm row
6. `app/settings/sms-mappings.tsx`,
   `app/settings/sms-mappings-suggestions.tsx` +
   `app/settings/_layout.tsx` — thin routes and stack registration
7. `app/(tabs)/settings.tsx` — Android **Intelligence → SMS mappings** tile
8. `app/transactions/new.tsx` — `useSmsMappingSeed` /
   `useSmsMappingTransactionSeed` from `ui/useSmsMappingSeed` (not the
   feature barrel)
9. `docs/IMPLEMENTATION.md` + `AI_LEDGER.md`

