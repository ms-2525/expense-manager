# Snappiness — paint cache + invalidation (Strong path)

**Goal:** App feels snappier on Home, Cards, and related re-visits **without changing product behaviour**. Soft paint from memory is allowed; **stale-after-write is a ship blocker**.

**Source:** Architecture review (2026-08-04) — Strong candidates only: shared invalidation, Home money paint, Cards slim/paint, statement single walk.

**Contract (all tickets):**

| Event | Required behaviour |
|-------|--------------------|
| Warm re-open / tab return | Paint last good snapshot immediately (no full-screen spinner when cache hit) |
| Focus | Always revalidate from SQLite in the background; replace paint when done |
| Create / edit / delete transaction | Invalidate every paint that depends on touched accounts |
| Transfer | Invalidate **both** account legs |
| Full restore / wipe / bulk import that replaces books | Clear **all** paint caches |
| Revalidate finishes | Numbers match a cold load from SQLite |

**Temporary** old numbers for a short revalidate window are OK. **Permanent** wrong money after a write is not.

| # | Ticket | Blocked by | Status |
|---|--------|------------|--------|
| 01 | Shared paint invalidation seam | None | ready-for-agent |
| 02 | Home money paint + slim load | 01 | ready-for-agent |
| 03 | Cards hub slim load + paint | 01 | ready-for-agent |
| 04 | Cards statement one walk | 01, 03 | ready-for-agent |

**Frontier:** start with **01**. After 01, **02** and **03** can run in either order (or parallel). **04** waits on both **01** and **03**.

**Out of scope for this feature folder:** masters session cache, Analysis span cache, SMS context split, FlashList, materialized balance tables, schema bumps for performance.

**Related (done):** `.scratch/account-ledger-cache/` — ledger already soft-paints; ticket 01 must absorb that invalidation path without regressing it.
