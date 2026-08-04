# 04 — Move calculator state machine out of domain

**What to build:** Tapping Amount on any form still opens the full-screen calculator with identical behaviour. Domain keeps only safe evaluation and minor-unit rounding; keypad interaction state lives in UI.

**Blocked by:** 01 — Jest Reanimated test seam

**Status:** done

- [x] Calculator digit/op/backspace/clear/toggle-sign reducers live under UI, not domain
- [ ] Domain retains evaluate-chain, parse-entry, and round-to-minor helpers only
- [ ] Domain money barrel no longer exports UI keypad state reducers
- [ ] Amount calculator screen works identically on device
- [ ] Reducer tests live with UI; eval tests stay in domain
- [ ] `npm test` and `npm run typecheck` pass
