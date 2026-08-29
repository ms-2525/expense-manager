# Ticket 11 / Plan Task 9 — Derive everyday blue + named switch spring

**Status:** DONE  
**Commits:** none (owner forbids)  
**Date:** 2026-08-28

## What shipped

Must-close IDs: **M12-05, M12-06**.

| ID | Change |
|----|--------|
| M12-05 | `const PRIMARY = '#1c6cff'` + `rgbaFromHex` in `ui/theme/tokens.ts`. `accentBlue` / `switchGlyphOn` alias `PRIMARY`. Glow, `primarySoft`, `accentBlueSoft`, `primaryA*`, `btnPrimaryBorder`, and Settings Data border derive from that hex. Same helper for `moneyPositive` → success ladder / income heat; `moneyNegative` → danger ladder / expense heat. `moneyFlow` borders are `successA40` / `dangerA40` / `slateA40`. Analysis matrix heatmap uses those solids + `accentOrange` (no hardcoded RGB in the screen). Role **names** stay at call sites. Current hex is unchanged. |
| M12-06 | `toggleSpring` is the full HEAD `SPRING` moved into `ui/motion`: `{ damping: 28, stiffness: 420, mass: 0.4, overshootClamping: false }`. `Toggle` imports it (local `SPRING` deleted); still `withSpring`. Landscape cash-flow calendar uses `useOverlayMount`: `if (!mounted) return null`; Modal `visible={showContent}` so close waits `overlayExitDuration`. |

## Gold copied

- Overlay unmount wait: `useOverlayMount` (CenteredOverlay family).
- Role names: `accentBlue`, `settingsSectionAccents.data`, `switchGlyphOn` kept at call sites.
- Motion: fade / push / sheet stay; toggle spring is the named exception.

## Tests (TDD)

Failing tests first, then production:

- `ui/theme/__tests__/tokens.test.ts` — `rgbaFromHex('#1c6cff', 0.35)` → `rgba(28, 108, 255, 0.35)` (plus 0.08 / 0.40); other hex changes rgba; aliases; Data border = `primaryGlow`; moneyFlow borders are ladder rungs.
- `ui/motion/__tests__/toggleSpring.test.ts` — export shape; Toggle imports it, no local `SPRING`.
- `ui/analysis/__tests__/calendarLandscapeMount.test.ts` — `useOverlayMount`; does not `return null` solely on `!visible`.
- `ui/analysis/__tests__/matrixHeatPaint.test.ts` — no hardcoded income/expense/transfer/investment RGB.

## Verification

- Targeted tests: pass
- `npm run typecheck`: pass
- `npm test`: **344 suites / 2157 tests pass**

## Docs

- `docs/UI.md` — Home tab / Settings Data / switch tick follow `accentBlue` / `switchGlyphOn` which **alias** `primary`.
- `AI_LEDGER.md` §5.1 — intended colour SSOT is **derived** (Q4 A). `docs/COLOR-USAGE-AUDIT.md` marked stale (hex lives in tokens; remaining fork was inside tokens). `toggleSpring` on the motion row.
- `AUDIT_PROGRESS.md` — M12-05, M12-06 **Fixed** only.
- Issue 11 validation checkboxes filled.
- No report §7 dump into the ledger.

## Self-review vs brief

- No colour library. No `expo-screen-orientation` import. Switch not converted to fade/`withTiming`.
- Role names not flattened to only `primary` at call sites. Current blue hex unchanged. No screen restyle.
- `switchTrackOn` `#4a8ae8` and custom-scope chip `#7ec4ff` left alone.
- Tickets 01–10 not reverted. No second Save lock, no second paint cache.
- Tailwind not treated as theme SSOT.

## Concerns

1. ~~**Toggle spring mass:** local `SPRING` also had `mass: 0.4` and `overshootClamping: false`.~~ **Fixed below** — full object restored.
2. **No on-device UI pass** (Expo app, no browser). Pixel-identical lock is the helper + alias tests at the current hex.
3. A few non-everyday rgba copies remain on purpose (`accentOrangeSoft`, Settings Display border, card-gradient slate) — not Q4.

## Follow-up — restore full `toggleSpring` (pre-review)

Q5 A was “move SPRING into `ui/motion`”, not strip keys. `toggleSpring` now exports the HEAD object:

```
{ damping: 28, stiffness: 420, mass: 0.4, overshootClamping: false }
```

Still `withSpring`. Test updated to expect the full object. Ledger §5.1 motion row matches.

```
PASS ui/motion/__tests__/toggleSpring.test.ts
  toggleSpring
    √ is the named switch spring moved from Toggle (full object) (2 ms)
    √ Toggle imports toggleSpring and has no local SPRING object (1 ms)

Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
```
