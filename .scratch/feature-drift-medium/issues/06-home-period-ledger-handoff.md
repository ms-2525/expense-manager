# 06 — Home period I/E/T → matching ledger window

**What to build:** When the user taps period income / expense / transfer (or the period summary that today dumps into the months hub), land on a ledger/search window that matches the Home period numbers — not an unscoped months hub that will disagree with the card.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Documented deep-link: Home period range → account month and/or recent/search with the same ISO bounds (pick one coherent product path and stick to it).
- [ ] Numbers the user saw on Home can be reconciled on the destination (same period filter).
- [ ] Non-period taps (account body → ledger) unchanged.
- [ ] Unit or focused navigation/helper test for the period → route mapping.
- [ ] Relevant tests / typecheck green.

## Explicit non-goals

- Redesigning Home summary cards.
- Analysis period chrome unification (low follow-up).
- Raising analysis drill row cap.
