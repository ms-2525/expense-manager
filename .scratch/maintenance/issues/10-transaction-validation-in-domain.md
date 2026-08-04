# 10 — Move transaction validation to domain

**What to build:** Income/expense/transfer business rules (amount roles, account pairing, type invariants) are testable in domain without SQLite. Storage calls domain validation at the write boundary; error messages stay the same for users.

**Blocked by:** 07 — Transaction type hub in domain

**Status:** done

- [x] Transaction input validation rules live in `domain/transactions` (or equivalent)
- [x] Storage create/update calls domain validator; Zod shape parsing can stay at storage seam
- [x] Validation cases covered by domain unit tests (moved or duplicated from storage tests)
- [x] Storage integration tests still pass end-to-end
- [x] `npm test` and `npm run typecheck` pass
