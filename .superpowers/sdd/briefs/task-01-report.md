# Task 01 Report — SMS time after comma/semicolon

## Status: DONE

## Acceptance criteria

- [x] Bodies like `02-08-26, 22:44:58`, `02-08-26; 22:44:58`, `02-08-26 , 22:44:58`, and `02-08-26 ; 22:44:58` yield message date + `HH:mm` time
- [x] 12-hour forms after the same separators also yield correct `HH:mm`
- [x] Message date without message time leaves time blank (no received-time backfill)
- [x] Soft or Hard refresh re-parses open inbox candidates so pending SMS pick up the new time (no code change — existing inbox rebuild re-runs `extractTransactionDate`)
- [x] Already-saved ledger rows are not mutated by this change (parser-only; no migration/backfill)
- [x] Tests cover the new separators at the date/time extraction seam; catalog/examples updated

## Implementation

### Change

Extended `TIME_CAPTURE` in `domain/sms/extractDate.ts` from space-only (`\s+`) to also accept comma or semicolon with optional surrounding whitespace:

```typescript
'(?:(?:\\s+|\\s*[,;]\\s*)(' + /* time patterns */ + '))?'
```

This applies uniformly to all `DATE_STRATEGIES` that embed `TIME_CAPTURE` (numeric, named-month, year-first, compact).

### Behavior preserved

- Space-separated time unchanged (`08-07-2026 14:30`).
- Date without parseable time → `transactionTime: null`, `dateSource: 'message'` (no received backfill).
- No date in body → full received fallback unchanged.
- INR comma amounts false-positive test still passes.

## TDD evidence

### RED (before fix)

```
npm test -- domain/sms/__tests__/extractDate.test.ts
Tests: 9 failed, 79 passed, 88 total
```

Failures: all comma/semicolon time cases returned `transactionTime: null` while date parsed correctly.

### GREEN (after fix)

```
npm test -- domain/sms/__tests__/extractDate.test.ts
Tests: 88 passed, 88 total
```

## Files changed

| File | Change |
|------|--------|
| `domain/sms/extractDate.ts` | `TIME_CAPTURE` regex + comment |
| `domain/sms/__tests__/extractDate.test.ts` | New `comma or semicolon before time` describe (7 cases) |
| `domain/sms/supportedDateFormats.ts` | Helper examples + 3 catalog entries |

**Not touched:** `package.json`, `package-lock.json` (unrelated dirty tree).

## Commit

```
Parse SMS time after comma or semicolon separator
```

## Self-review

- **KISS:** Single regex tweak in shared constant; no new strategies or refresh paths.
- **Scope:** Parser + tests + catalog only; no UI or DB migration.
- **Risk:** Low. Comma/semicolon only appear after a full date token inside `\b`-bounded patterns, so amount commas (`INR 1,299`) remain excluded.
- **Gap:** Comma/semicolon time not added to every catalog row (e.g. named-month `01-Jan-2026, 14:30`) — only representative dd-MM-yy entries; parser supports all strategies via shared `TIME_CAPTURE`.

## Concerns

None blocking. Optional follow-up: add comma/semicolon catalog rows for named-month formats if Helper UI should show every variant explicitly.
