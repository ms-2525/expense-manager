# 01 — Catch-up must not re-offer a posted occurrence

**What to build:** After Accept, Edit→Save, or Cancel on two (or more) catch-up rows for the **same template**, either order, about a second apart or faster, the user must see only the transactions they meant to create. A finished scheduled date must not come back in Recurring catch-up, and Accept must not write a second ledger row for that template + date.

**Blocked by:** None — can start immediately.

**Status:** resolved

**Code quality:** Follow **`/clean-maintainable-code`**. Domain owns pointer math. Storage owns posted-date reads and idempotent Accept. Catch-up screen only adds a real one-at-a-time lock.

---

## What to build (user-visible)

Same template, two pending rows (example: 1 Jan and 1 Feb):

1. Accept / Edit→Save / Cancel on one row, then the other (~1s later is enough).
2. Either order. Mixes allowed (save Feb then cancel Jan, edit both, etc.).
3. Finished dates do not reappear. Latest posted and the next-due pointer stay separate: the pointer may still sit on an **unfinished** earlier date, but must never land on a date already posted or skipped once nothing is left open.
4. Accepting a date that already has a recurring transaction for that template does not create another row.

---

## Acceptance criteria

- [x] Two catch-ups, Accept later date then earlier (or the reverse): two transactions, no third row, catch-up does not re-offer either date.
- [x] Save one date and Cancel the other, either order: one transaction, cancelled date stays gone, posted date does not come back.
- [x] Edit→Save is the same as Accept for the scheduled date (amount/notes may change; cursor still consumes that occurrence).
- [x] Oldest-first, wait for the first save to finish, then the next: still works (no regression).
- [x] Accept all / Cancel all still work.
- [x] A second Accept on the same template + scheduled date does not insert a duplicate transaction.
- [x] Two Accept taps cannot run at the same time on the catch-up screen (lock is not only React `busyKey`).
- [x] `docs/IMPLEMENTATION.md` §2.1 catch-up behaviour updated in the same change set.

## Answer

Shipped in this session. Pointer math is in `nextDueAfterResolve` (advance from latest posted/skipped when nothing is left open). Listing excludes `postedDates`. Accept is idempotent. Catch-up screen uses `createExclusiveActionLock`. Domain session test: later-first then earlier Accept does not re-list either date.

## Blocked by

- None — can start immediately.

## Comments

Root cause confirmed in session: `nextDueAfterResolve` treats the in-memory remaining list as truth. Accepting a later date first, then the earlier date with remaining empty, advances from the earlier date and re-points at the already-posted later date. Listing only uses `next_due_date` and does not exclude posted occurrence dates. Accept always `createTransaction`.
