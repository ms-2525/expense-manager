# 15 — Extract account ledger hook

**What to build:** Account ledger screen supports By month, month detail, Recent, Load more, period totals, and scroll-to-top exactly as today — but browse state, section building, and pagination live in a dedicated hook.

**Blocked by:** 13 — Split ledger read path

**Status:** ready-for-agent

- [ ] `useAccountLedger` (or equivalent) owns browse mode, month/recent pagination, section grouping
- [ ] Uses domain `ledgerPeriodStats` for day/month totals
- [ ] Ledger screen is header + list + hook wiring (target well under 400 lines)
- [ ] All ledger modes verified on device
- [ ] `npm test` and `npm run typecheck` pass
