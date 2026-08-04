# 03 — Cards hub slim load + paint

**What to build:** Cards tab hub returns quickly with last good card status rows when revisiting in-session, then soft-refreshes. Loading credit-card status for the hub must not walk each card’s **full wide ledger** one-after-another with fields the status engine does not need. Use a **slim** transaction shape matching what the credit-card status domain already consumes, loaded efficiently (one multi-account query and/or parallel slim reads). Hub numbers and badges must match today’s domain output for the same books. After money writes that touch a card account, hub paint is invalidated (ticket 01) so status cannot stick forever wrong.

**Blocked by:** 01 — Shared paint invalidation seam

**Status:** ready-for-agent

## Acceptance criteria

- [ ] After Cards hub has painted once, leaving and returning does not full-screen-spinner when a paint exists; soft-revalidate updates rows when SQLite returns.
- [ ] Hub load no longer depends on sequential full-history wide reads per card for fields unused by status (e.g. tags / sms body not required for status inputs).
- [ ] For the same accounts + txs + today, hub active/archived lists and status presentation match pre-change domain results (tests or golden fixtures on the status builder inputs).
- [ ] Create/edit/delete (including transfer involving a card) invalidates Cards paint for touched accounts via the shared seam; after revalidate, hub matches cold load.
- [ ] Incomplete / archived / missing billing-day behaviour unchanged (product rules stay in domain).
- [ ] Wipe / restore / bulk books replace clears Cards paint via shared clear-all or equivalent.
- [ ] Unit tests for slim load / cache invalidate; existing credit-card status domain tests still pass.
- [ ] Typecheck green.

## Clean / maintainable

- Keep `buildCreditCardStatus` pure; deepen only the storage adapter + hub hook paint.
- Prefer one deep “load cards status” interface over N shallow helpers at the UI layer.
- Do not change Cards hub UI chrome or filter chips product behaviour in this ticket.

## Explicit non-goals

- Statement detail double-fetch fix (ticket 04)
- Schema / statement tables
- Home paint (ticket 02)
- Changing FIFO / CF / window math in domain
