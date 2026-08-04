# 01 — Account ledger memory cache + soft revalidate

**What to build:** Opening an account months hub, month ledger, or recent list again after a recent visit paints **immediately** from an in-memory cache (Settings-style), then soft-refreshes from SQLite. First open of an account can still wait on the full ledger load. After create/update/delete of a transaction (or full wipe), cached ledgers for touched accounts are dropped so the next paint is not wrong for long.

**Blocked by:** None — can start immediately.

**Status:** done

---

## Acceptance criteria

- [x] Re-opening the same account’s months / month / recent shows last ledger UI without a full-screen spinner when a memory cache entry exists.  
- [x] Focus still reloads from DB in the background; UI updates when fresh data arrives.  
- [x] First visit (no cache) still shows loading as today.  
- [x] create / update / delete transaction invalidates cache for all involved account ids (outflow + inflow).  
- [x] Account update/delete invalidates that account’s cache.  
- [x] Full local wipe clears the ledger cache.  
- [x] No production dependency on Settings snapshot code beyond the same *pattern*.  
- [x] Unit tests for cache read/write/invalidate/clear.  
- [x] Existing ledger behaviour tests still pass.

## Clean / maintainable

- KISS: module-level map + hook seed/write only — no Redux, no TTL framework.  
- SoC: cache lives next to storage read model or UI accounts; invalidate from transaction write path.  
- Do not change `getAccountLedger` SQL semantics in this ticket.  
- Do not build month-scoped queries here (future work).

## Explicit non-goals

- Faster first-ever load of huge histories  
- Disk/persisted cache  
- Global transactions tab cache  
