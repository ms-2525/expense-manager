# 03 — Search covers real history (pool + account scope)

**What to build:** Transaction search (Home, Global, account ledger doorway, and link mode) matches against a honest history pool. The UI must not ask for more rows than storage will return, and an account-scoped doorway must search that account’s transactions — not “global recent ∩ account filter.”

**Blocked by:** None — can start immediately.

**Status:** done

## Acceptance criteria

- [x] Search UI pool size and storage limit are aligned (no silent clamp below what the screen requests).
- [x] Prefactor inside this ticket: a dedicated search read (or raised, documented search limit) — do not paper over with a magic constant alone if account history still truncates.
- [x] Opening search with an account preselected can find older transactions for that account that exist on the ledger but are outside global “recent.”
- [x] Browse and link modes still use the shared domain match brain (notes + T-id text; structured filters in the sheet).
- [x] Empty / loading / error behaviour unchanged in spirit; results still use shared ledger cards.
- [x] Unit tests cover limit alignment and account-scoped inclusion of older rows (fixtures).
- [x] Relevant tests / typecheck green.

## Explicit non-goals

- Full SQL-side filter engine for every filter chip (in-memory match on a correct pool is OK for this ticket).
- Tag filters (ticket 04).
- Deleting the orphaned link-search overlay (follow-up).
