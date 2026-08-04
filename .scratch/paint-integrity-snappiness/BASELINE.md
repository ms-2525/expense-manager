# Revalidate cost baseline

Record device timings here after enabling paint-load logging. Gate P2 work (materialized balances, etc.) on real numbers, not vibes.

## How to enable

In a dev session (Metro / debugger console), once after app start:

```js
// From any module that re-exports storage/local:
require('@/storage/local').setPaintLoadTimingEnabled(true)
```

Or temporarily call `setPaintLoadTimingEnabled(true)` from app bootstrap under `__DEV__` only, then remove.

## What logs

When enabled in `__DEV__`, focus revalidates log:

| Label | Surface |
|-------|---------|
| `home-overview` | Home tab money load |
| `cards-hub` | Cards hub status list |
| `account-ledger:<id>` | Account ledger open |
| `card-statement:<id>` | Card statement coordinated load |

Look for `[paint-load] <label>: <ms>ms` in the Metro / logcat console.

## Protocol

1. Import or use a realistic ledger size (not empty demo).
2. Cold open: kill app → open → navigate to surface → note first load.
3. Warm revalidate: leave tab → return (focus) → note revalidate ms.
4. Repeat 3×; record median.

## Recorded baselines

| Date | Device | Dataset size (approx txs) | Home cold | Home focus | Ledger cold | Ledger focus | Cards hub cold | Cards hub focus | Notes |
|------|--------|---------------------------|-----------|------------|-------------|--------------|----------------|-----------------|-------|
| _TBD_ | | | | | | | | | Enable timing; fill after a real run |

## Decision gate

- If Home focus revalidate is consistently **under ~150ms** at your real size → stop; no materialized balances yet.
- If multi-second → promote P2 explore (materialized balances / slim ledger) via grill → tickets.
