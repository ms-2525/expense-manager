# 02 — Statement list header respects read-only (no Add)

**What to build:** On a credit-card statement transaction list (view-only), the header no longer offers Add (or SMS shortcuts that imply create). Empty state and header agree: this screen is for reviewing the statement, not creating transactions.

**Blocked by:** None — can start immediately.

**Status:** done

## Acceptance criteria

- [x] When the statement list is read-only, header does not show Add transaction.
- [x] SMS / other create affordances in that header are gated the same way (or omitted) so they don’t contradict read-only.
- [x] Account ledger / recent / month paths that allow add still show Add + search as today.
- [x] Empty state on statement remains without an “Add transaction” CTA.
- [x] Relevant tests / typecheck green.

## Explicit non-goals

- Redesigning statement chrome or totals.
- Changing statement date windows or cashback math.
