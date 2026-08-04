# 02 — One enrich path + one tag-junction loader

**What to build:** Stop copying master-enrichment and `loadTagIdsForMany` across account ledger, global recent, and analysis. One exported tag-junction loader; one shared enrich helper (or deepen the existing global enrich) so list surfaces do not drift when a new field is added.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Single exported `loadTagIdsForMany` (or equivalent) used by ledger / global / analysis — no duplicate private copy in `analysis.ts`.
- [ ] Master name/icon maps for list enrichment go through one shared path (existing `masterLookups` + one enrich orchestrator is fine).
- [ ] Account ledger, global recent, and analysis still show the same enriched fields they have today (no field regression).
- [ ] Unit/integration tests still pass for ledger, global list, analysis load.
- [ ] Relevant tests / typecheck green.

## Explicit non-goals

- New UI chrome.
- Changing analysis aggregation math.
- Full SQL search engine.
