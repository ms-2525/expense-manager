# 01 — Shared paint invalidation seam

**What to build:** One place that owns “which in-memory paints are dirty” after money or books change. Today only account-ledger paint is invalidated on write; Home/Cards/global will hang off this same seam later. After this ticket, **existing** ledger (and any Settings snapshot clear-on-wipe behaviour) still work exactly as now — just routed through the shared invalidation module so later tickets cannot miss a write path.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

## Acceptance criteria

- [ ] A single invalidation module (or equivalent deep module) can: invalidate by account ids, clear all paints, and is safe to call from storage write paths.
- [ ] Existing account-ledger memory cache invalidation on transaction create/update/delete goes through this module (no behaviour change for ledger soft paint).
- [ ] Account update/delete that already invalidated ledger still does so via the shared module.
- [ ] Full local wipe clears paints via the shared module (ledger cache empty after wipe).
- [ ] Bulk paths that replace books (at least: full backup restore, excel transaction commit if it writes many txs) either clear-all paints or invalidate every touched account — no silent keep of pre-import paint.
- [ ] Unit tests: write-shaped fixtures prove invalidate-by-account and clear-all; ledger cache tests still pass.
- [ ] No new user-visible product features; no change to numbers, screens, or navigation when only this ticket lands.
- [ ] Typecheck / existing relevant tests green.

## Clean / maintainable

- KISS: no Redux, no TTL framework, no disk cache.
- SoC: invalidation lives next to storage / paint modules; UI hooks only seed and revalidate.
- Expand–contract: existing ledger cache API may remain as a thin adapter over the shared module.
- Inventory write entry points once in tests or a short comment in the module so ticket 02/03 cannot miss SMS save, recurring accept, etc.

## Explicit non-goals

- Home or Cards paint caches (tickets 02–03)
- Slim SQL projections
- Changing how balances are computed
- UI chrome / list virtualization
