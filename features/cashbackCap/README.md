# Cashback cap rules

**Discardable feature.** Almost all code lives under `features/cashbackCap/`.

## What it does

- Cap **combined** cashback for one or more **cashback %** on a **credit card** per period.
- Each **%** can belong to **at most one** cap rule on that card.
- Unlisted % stay **uncapped**.
- **Auto reversal** = `max(0, raw − cap)`; user may **override** in **Cashback amount** report (Cap buckets section).
- **Net** cashback (after caps) appears in aggregates: Cards cycle tile, statement cashback box, Analysis cashback report total.
- Cap **raw / reversal / net** on a bucket is the **full cap period**. The card shows one RAW / REV / NET matrix (Total + FIFO slices vs the Analysis window: previous dates / **Current Period · dates** / later dates). Skip a slice with no days; skip Current Period when it is the whole cycle; show ₹0 when the slice has days but no cashback. The Analysis/Cards window total is the **FIFO slice** of that period (earlier dates keep the cap first) plus uncapped % in the window. Not per-txn proportional allocation.
- Per-txn ledger captions stay **raw** computed cashback.
- Reversals are **not** ledger transactions.

### Period kinds (10)

- **Statement:** month · quarter (3 cycles) · half-year (6) · year (12) — anchored to card billing day. Multi-cycle groups are **non-overlapping**, aligned so the group’s last close month is a multiple of N (not a rolling last-N from each txn).
- **Calendar:** month · quarter · half-year · year.
- **FY:** quarter · half-year — uses `user_profile.fy_start_month` + `fyChunkRange`.

## Integration points (remove these to discard)

1. `storage/local/schema.ts` — `SCHEMA_VERSION`, `PHASE_A_TABLES`, `getCashbackCapCreateStatements`
2. `storage/local/db.ts` — v32 migrate
3. `storage/local/wipeLocalData.ts` — cap tables in wipe order
4. `importExport/fullBackup` — table keys, columns, delete/insert order
5. `storage/local/creditCardStatus.ts` — `loadAndApplyCashbackCapsToCreditCardStatus` after `buildCreditCardStatus`
6. `ui/analysis/AnalysisReportBody.tsx` — `CashbackCapAnalysisReportBridge` for `cashback` report
7. `app/settings/cashback-cap-rules.tsx` + `app/settings/_layout.tsx`
8. `app/settings/cashback-rates.tsx` — header **shield** → cap rules (not a Settings hub tile)
9. `docs/IMPLEMENTATION.md` + `AI_LEDGER.md`

## Discard recipe

Delete `features/cashbackCap/` and `app/settings/cashback-cap-rules.tsx`, then remove each numbered host hook. Drop the three `cashback_cap*` tables (or wipe). Schema version can stay; `CREATE IF NOT EXISTS` is gone once the import is removed.

Storage / Cards host imports the **feature barrel** (`@/features/cashbackCap`) — the barrel does **not** export the Analysis report host (that would pull `listAnalysisLines` into Cards). UI screens import `features/cashbackCap/ui/*` (not the barrel — avoids pulling RN into storage). Analysis cap totals import `host/analysisReport` from the bridge.

## Tables

- `cashback_cap_rules` — card + period_kind + cap_minor
- `cashback_cap_rule_rates` — many % per rule
- `cashback_cap_period_overrides` — optional reversal override per rule + period_start_iso

## Out of scope (v1)

- Reversal as income/expense txn
- Excel masters import/export
- Category / merchant AND conditions
- Per-txn proportional allocation
- Edit reversal from statement screen
