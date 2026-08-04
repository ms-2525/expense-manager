# 02 — Home money paint + slim load

**What to build:** Home Overview feels instant when you return to the tab (or re-focus) after it has painted once this session: last balances / period summary stay on screen (Settings/ledger soft-paint style), then refresh from SQLite. First cold open may still load as today. After any transaction (or books replace) that touches money, Home must not keep a wrong snapshot forever — invalidate via ticket 01, then revalidate to match cold SQLite truth. Prefer a **slim** transaction projection for Home money aggregates (only fields needed for balances / period lines / last-txn dates) so refocus work stays light — **aggregate results must match** the current full-row path.

**Blocked by:** 01 — Shared paint invalidation seam

**Status:** ready-for-agent

## Acceptance criteria

- [ ] After Home has painted successfully once for the user, leaving and returning to Home does **not** show a full-screen spinner; last good overview stays visible while soft-refresh runs.
- [ ] First open in a process (no paint yet) still shows loading as appropriate.
- [ ] Focus always revalidates from SQLite; when fresh data arrives, balances and period stats update in place.
- [ ] Create / edit / delete expense, income, or transfer: after navigating back to Home (or refocus), settled balances match a cold reload for every involved account (both legs of a transfer).
- [ ] Shared invalidation from 01 is used; wipe / full restore / bulk import that replaces books does not leave a pre-replace Home paint as truth.
- [ ] Slim load path (if introduced) is covered by tests that assert **same balances and period aggregates** as the previous wide load for representative fixtures.
- [ ] Period control (mode, steppers, custom range) still pure client-side after data is loaded — no extra product rules.
- [ ] No change to Home layout, widgets, grouping, or period product behaviour beyond snappiness / paint.
- [ ] Unit or integration tests for Home paint seed / invalidate / revalidate contract; existing Home-related tests still pass.
- [ ] Typecheck green.

## Clean / maintainable

- Reuse soft-refresh patterns already used for ledger/Settings; do not invent a second freshness model.
- Domain running-balance / period helpers stay pure; only the storage→hook paint path deepens.
- If slim SELECT is risky in one window, ship paint-cache first with the existing load function, then slim in the same ticket only when equality tests are green.

## Explicit non-goals

- Persisted Home cache across process death
- Materialized balance table / schema version bump
- Cards hub (ticket 03)
- Global Transactions tab paint (optional later; not required here)
- Analysis cache
