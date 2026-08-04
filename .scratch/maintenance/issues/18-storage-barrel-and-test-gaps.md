# 18 — Storage barrel split and test gap closure

**What to build:** Public import paths stay stable (`@/storage/local` still works). Internally, masters and ledger modules have narrower barrels. Critical untested paths gain coverage.

**Blocked by:** 13 — Split ledger read path; 08 — Split master scope conversion module; 14 — Split transaction form; 15 — Extract account ledger hook

**Status:** ready-for-agent

- [ ] Sub-barrels for masters and ledger; top-level index re-exports (expand–contract — no caller breakage)
- [ ] New tests: cashback CRUD (Account-wise scope), scope conversion G→I/I→G for category/tag/payee, `useMasterScopeGate`, `sortLedgerInputs` time ordering, `deleteAccount` cascade
- [ ] All existing tests pass
- [ ] `npm test` and `npm run typecheck` pass
- [ ] Update `docs/IMPLEMENTATION.md` only if documented seams change
