# 03 — Settings Accounts: last-txn reconciled badge

**What to build:** Settings → Accounts list rows show the same last-txn reconciled signal Home already shows (when the newest txn on that account is reconciled). Completes the M5 remainder after Home CC badge shipped in the high epic.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Settings Accounts rows can show reconciled mark for last txn when data says so.
- [ ] Home AccountCard CC badge behaviour unchanged.
- [ ] Non-reconciled accounts unchanged (no false badge).
- [ ] Relevant tests / typecheck green.

## Explicit non-goals

- Redesigning Settings Accounts layout.
- Recalculating Cards due/cashback on Settings.
