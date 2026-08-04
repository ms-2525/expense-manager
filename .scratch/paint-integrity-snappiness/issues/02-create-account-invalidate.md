# 02 — Close paint invalidation inventory (create account)

**What to build:** Creating an account no longer leaves Home/Cards soft paint showing a world without that account. Shared invalidation inventory documents create-account so later agents do not miss it.

**Blocked by:** None — can start immediately.

**Status:** done

## Acceptance criteria

- [x] Successful create-account invalidates paints for that account (Home + Cards + ledger key for the id).
- [x] Write-entry inventory comment lists create-account alongside existing paths.
- [x] Test or existing suite covers that Home paint is cleared after create when paint was seeded.
- [x] Typecheck / relevant tests green.

## Explicit non-goals

- Epoch guard (ticket 01) — independent
- Reorder/archive presentation edge cases beyond create-account
