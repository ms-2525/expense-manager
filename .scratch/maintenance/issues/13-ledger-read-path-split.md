# 13 — Split ledger read path (storage rows vs display lines)

**What to build:** Account ledger shows identical lines, running balances, and counterparty names. Storage returns raw ledger rows; a read-model assembler above storage adds names, icons, and display fields.

**Blocked by:** 10 — Move transaction validation to domain

**Status:** ready-for-agent

- [ ] Storage exposes raw account ledger rows (transactions + tag ids, no master name joins)
- [ ] Assembler module builds display ledger lines (batch master lookups, counterparty names)
- [ ] Ledger screen uses new path; behaviour matches today
- [ ] Ledger-related tests updated or split between storage and assembler
- [ ] `npm test` and `npm run typecheck` pass
