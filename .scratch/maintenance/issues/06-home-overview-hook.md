# 06 — Extract home overview data hook

**What to build:** Home screen looks and behaves the same — period picker, account cards, balances — but loading, period filtering, and balance aggregation live in a dedicated hook instead of inline in the tab screen.

**Blocked by:** 01 — Jest Reanimated test seam

**Status:** done

- [x] `useHomeOverview` (or equivalent) owns account load, period stat lines, and period-range filtering
- [ ] Period aggregation uses domain `homePeriod` helpers; inline screen logic reduced materially
- [ ] Home tab screen is primarily layout + hook wiring (target well under 400 lines)
- [ ] Period options and account cards unchanged on device
- [ ] `npm test` and `npm run typecheck` pass
