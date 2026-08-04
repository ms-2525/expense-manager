# 04 — Revalidate cost baseline (Home / ledger / Cards)

**What to build:** A repeatable way to time focus revalidate / cold open for Home money load, account ledger load, and Cards hub load. Optional dev-only timers plus a short baseline note so P2 work stays gated by numbers.

**Blocked by:** None — can start immediately.

**Status:** done

## Acceptance criteria

- [x] Shared helper can wrap async loads and log elapsed ms in development when enabled.
- [x] Home overview, account ledger, and Cards hub loads use the helper (no-op when disabled).
- [x] Feature folder documents how to enable timing and where to record a device baseline.
- [x] No product UX change when timing is off.
- [x] Typecheck green.

## Explicit non-goals

- Shipping always-on performance telemetry
- Materialized balances implementation
