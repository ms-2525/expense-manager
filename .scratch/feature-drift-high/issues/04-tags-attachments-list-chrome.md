# 04 — Tags + attachment marks on ledger cards; Tags in filters

**What to build:** Users can see tags on shared ledger cards (account, global, search) and filter by tags in the search filter sheet. Rows that have file attachments show a small mark on the card (same family as link / reconciled markers). One shared card chrome — no per-screen forks.

**Blocked by:** None — can start immediately.

**Status:** done

## Acceptance criteria

- [x] Ledger cards show tag pills (or an equivalent compact tag chip) when the row has tags; overflow stays readable (don’t explode the card).
- [x] Search filter sheet includes a Tags multi-select section; Apply filters results via the shared search match brain.
- [x] Search candidate / match types carry what the brain needs for tag filtering (ids or equivalent).
- [x] Cards show an attachment presence mark when the txn has attachments; list/search enrichment supplies the flag.
- [x] When attachment presence is shown on painted lists, attachment create/delete invalidates the paints those lists use (so soft paint can’t lie).
- [x] Account / global / search cards stay on the shared card component — no third card implementation.
- [x] Unit tests: tag filter match; pill helper with tags; attachment flag wiring as needed.
- [x] Relevant tests / typecheck green.

## Explicit non-goals

- Analysis field parity for reconciled/cashback/source (ticket 05) — but shared tag pills should automatically benefit analysis once 05 passes tag names through.
- Redesigning filter sheet layout beyond adding Tags.
- Attachment freemium / viewer changes.
