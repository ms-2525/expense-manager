# 03 — Move presentation out of domain

**What to build:** Domain modules contain rules and pure transforms only. User-facing copy, settings labels, and UI color roles live in the presentation/UI layer. Screens show identical text and colours after the move.

**Blocked by:** 01 — Jest Reanimated test seam

**Status:** done

- [x] Master scope warning dialog strings moved out of domain (Global ↔ Individual conversion warnings)
- [ ] Settings display labels (master type names, amount/time format labels) moved to UI/presentation module
- [ ] `MoneyColorRole` and colour-role fields on formatted money types moved to UI layer; numeric formatting stays in domain
- [ ] Domain package has no user-facing English strings
- [ ] `npm test` and `npm run typecheck` pass
