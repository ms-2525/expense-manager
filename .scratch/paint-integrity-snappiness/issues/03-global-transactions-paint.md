# 03 — Global Transactions tab session paint

**What to build:** Leaving and returning to the Transactions tab soft-paints the last good recent list (no full-screen spinner on warm hit), always revalidates on focus, and drops correctly after transaction create/edit/delete (and clear-all paths). Uses the epoch guard so in-flight revalidate cannot re-poison the list.

**Blocked by:** 01 — Paint write-back generation / epoch guard.

**Status:** done

## Acceptance criteria

- [x] Session paint stores last recent rows + presentation + limit/hasMore enough to soft-paint the list.
- [x] Any account-scoped paint invalidation and clear-all drop global recent paint for that user / all users respectively.
- [x] Tab seeds from paint on mount/focus when present; always revalidates; epoch-stale loads do not write paint.
- [x] Unit tests for cache read/write/invalidate/epoch.
- [x] Typecheck / relevant tests green.

## Explicit non-goals

- Search screen paint
- Changing page size product rules
