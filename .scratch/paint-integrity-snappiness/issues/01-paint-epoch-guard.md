# 01 — Paint write-back generation / epoch guard

**What to build:** Soft paint can never be re-poisoned by a slow revalidate that started before a money write. After invalidate or clear-all, any in-flight load that still finishes must not write session paint and must not replace settled UI with pre-write numbers. Covers ledger, Home, and Cards hub paints under the same generation contract.

**Blocked by:** None — can start immediately.

**Status:** done

## Acceptance criteria

- [x] Shared paint generation/epoch bumps on every invalidate-by-account and clear-all.
- [x] Paint write helpers refuse to store when the caller’s captured epoch is stale.
- [x] Home, Cards hub, and account ledger (and statement path that writes ledger paint) capture epoch at load start; on stale epoch they retry revalidate (bounded) instead of applying old books.
- [x] Unit tests prove: seed paint → start “load” epoch → invalidate → write with old epoch is no-op; write with current epoch succeeds.
- [x] No product feature change; no permanent wrong money after a write.
- [x] Typecheck / relevant tests green.

## Explicit non-goals

- Global Transactions paint (ticket 03)
- Materialized balances or SQL shape changes
