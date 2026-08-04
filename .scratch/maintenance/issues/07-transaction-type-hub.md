# 07 — Transaction type hub in domain

**What to build:** One canonical transaction type union (`income` | `expense` | `transfer`) replaces duplicated type aliases across money, masters, and cashback modules. No runtime behaviour change.

**Blocked by:** 02 — Shared master list WHERE helper

**Status:** done

- [x] New `domain/transactions` module exports canonical `TransactionType`
- [x] Old aliases re-exported temporarily (expand phase) so callers migrate incrementally
- [x] Typecheck clean; all domain tests pass
- [x] No user-visible change
