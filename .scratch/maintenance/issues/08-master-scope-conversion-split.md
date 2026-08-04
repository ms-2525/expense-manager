# 08 — Split master scope conversion module

**What to build:** Global ↔ Account-wise master scope conversion behaves exactly as today. The 1,000+ line conversion module becomes an orchestrator plus smaller clone/merge modules per master shape — easier to review, test, and extend.

**Blocked by:** 02 — Shared master list WHERE helper

**Status:** ready-for-agent

- [ ] Conversion orchestrator delegates to direction-specific modules (simple name masters, categories+subs, cashback)
- [ ] Shared owner-account SQL helper extracted once
- [ ] All existing `masterScopeConversion` tests pass without behaviour change
- [ ] `npm test` and `npm run typecheck` pass
