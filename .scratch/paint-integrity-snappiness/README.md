# Paint integrity + snappiness (P0 / P1)

**Goal:** Soft session paint stays honest after money writes (no permanent stale-after-write via in-flight revalidate), close inventory holes, give Global Transactions the same soft-paint contract, and record revalidate cost so deeper optimisations stay gated by numbers.

**Contract (inherits snappiness-paint-cache):**

| Event | Required behaviour |
|-------|--------------------|
| Warm re-open | Soft-paint last good snapshot when cache hit |
| Focus | Always revalidate from SQLite |
| Money / books write | Invalidate paints; bump paint **generation/epoch** |
| In-flight revalidate after write | Must **not** write paint or settle UI with pre-write numbers; retry load when epoch advanced |
| Create account | Invalidate paints so Home/Cards cannot stick without the new account |
| Full restore / wipe / bulk import | Clear all paints + bump epoch |

| # | Ticket | Blocked by | Status |
|---|--------|------------|--------|
| 01 | Paint write-back generation / epoch guard | None | done |
| 02 | Close invalidation inventory (create account) | None | done |
| 03 | Global Transactions session paint | 01 | done |
| 04 | Revalidate cost baseline | None | done |

**Frontier:** 01, 02, 04 in any order. **03** after **01**.

**Out of scope (P2 explore):** materialized balances, slim ledger projection, Analysis paint, masters paint, FlashList.
