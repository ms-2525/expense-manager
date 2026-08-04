# 05 — Global Transactions SMS header

**What to build:** Global Transactions tab header matches Home / account ledger for SMS: show `SmsHeaderIconButton` on Android (same pattern), so users are not missing the inbox doorway only on that tab.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

## Acceptance criteria

- [ ] `app/(tabs)/transactions.tsx` header includes SMS affordance on Android (parity with Home / ledger).
- [ ] Add + Search remain.
- [ ] iOS unchanged (no SMS) unless product already shows SMS elsewhere on iOS.
- [ ] Relevant tests / typecheck green.

## Explicit non-goals

- Home period → ledger handoff (ticket 06).
- Changing Global list paging / paint.
