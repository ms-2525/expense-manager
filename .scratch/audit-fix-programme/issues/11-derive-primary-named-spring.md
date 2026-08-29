# 11 — Derive everyday blue + named switch spring

**What to build:** Changing the one everyday-blue hex recolors Save buttons **and** glows, Home tab glow, switch tick, and Settings Data border. The switch still **bounces** (owner Q5). The wide cash-flow calendar does not vanish before its close animation (use the shared overlay unmount wait). **The app must look the same** at the current hex — this is hygiene for a later restyle, not a restyle.

**Blocked by:** None — Q4 / Q5 already recorded. Do not re-ask.

**Status:** done

**Plan:** Task 9  
**Findings:** M12-05, M12-06

---

## Agent contract

**Gold:** role **names** stay (`accentBlue`, `settingsSectionAccents.data`, `switchGlyphOn`). They **alias / derive** from `primary`. Motion language stays fade / push / sheet **plus** one named `toggleSpring` exception.

**Do not:** convert the switch to fade (`withTiming`). Do not restyle screens. Do not add a colour library. Do not `import` `expo-screen-orientation`. Do not skip `useOverlayMount` on landscape unless you document OS `animationType="fade"` as the **one** native exception — prefer waiting `overlayExitDuration`.

---

## Files (this ticket only)

- `ui/theme/tokens.ts` — `const PRIMARY = '#1c6cff'` (or equivalent) then `primary`, `accentBlue`, `switchGlyphOn`, `primaryGlow`, `primaryA*` from that hex via a tiny hex→rgba in the **same** file. Same derive for `moneyPositive` → success ladder / heatmap; `moneyNegative` → danger ladder.
- `ui/analysis/AnalysisMatrix.tsx` — heatmap RGB from `moneyFlow`, not hardcoded
- `tailwind.config.js` — only if you already touch it; unused `className` is not the theme SSOT
- `ui/motion` — export `toggleSpring` `{ damping: 28, stiffness: 420 }`
- `ui/components/Toggle.tsx` — import that spring; do not keep a local duplicate
- `ui/analysis/AnalysisCalendarLandscape.tsx` — `useOverlayMount` (`ui/motion/useOverlayMount.ts`) so `visible=false` still waits
- `docs/UI.md` — Home tab / Settings Data follow `accentBlue` which **aliases** `primary`
- `AI_LEDGER.md` §5.1 — intended SSOT is **derived** (Q4 A). Sentence that `docs/COLOR-USAGE-AUDIT.md` is stale (hex lives in tokens)
- Tracker: M12-05, M12-06

---

## Acceptance criteria

- [x] Role names still exist (not flattened to only `primary` at call sites)
- [x] Glow / Home tab / switch tick / Settings Data border come from `primary` (one hex)
- [x] Switch still uses spring (damping 28 / stiffness 420) from `ui/motion`
- [x] Landscape calendar does not unmount immediately on close (or OS fade is documented as the native exception)
- [x] Phone looks the same at current blue
- [x] Tests or a unit test of the rgba helper. Typecheck

## Validation audit — Logic

- [x] No new design-system package
- [x] Heatmap not a second income/expense RGB

## Validation audit — UI

- [x] Spot-check: Save button, Home tab, Settings Data, PIN-style switch, wide calendar open/close
- [x] No new hex in `app/` or `ui/` screens
