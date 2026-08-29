# Ticket 11 / Plan Task 9 — Derive everyday blue + named switch spring

**Repo:** Expense Manager (Expo SDK 57). Stay in-place on `main`. Tickets 01–10 are uncommitted in this tree — do not revert them.

**Do not git commit.**

**Do not re-ask Q4 / Q5.** Owner already chose Option A for both.

## Read first

1. `AUDIT_PROGRESS.md` — skip Fixed IDs. Ticket 10 is done. M12-05 and M12-06 are Open.
2. `AGENTS.md` + `AI_LEDGER.md`
3. `.scratch/audit-fix-programme/issues/11-derive-primary-named-spring.md`
4. This brief

## Finding IDs

**Must close:** M12-05, M12-06 only.

## What to build (plain language)

Changing the **one** everyday-blue hex must recolor Save buttons **and** glows, Home tab glow, switch tick, and Settings Data border. Role **names** stay (`accentBlue`, `settingsSectionAccents.data`, `switchGlyphOn`) but they **derive from** `primary`. The switch still **bounces** — export `toggleSpring { damping: 28, stiffness: 420 }` from `ui/motion`; `Toggle` imports it. Do **not** convert the switch to fade/`withTiming`. Wide cash-flow calendar must not vanish before its close animation (`useOverlayMount`). **The app must look the same at the current hex** — hygiene for a later restyle, not a restyle.

## Gold

| Need | Gold |
|------|------|
| Overlay unmount wait | `useOverlayMount` in `ui/motion/useOverlayMount.ts` — CenteredOverlay already: keep mounted through `overlayExitDuration`; `showContent` mirrors `visible` |
| Role names | Keep `accentBlue`, `settingsSectionAccents.data`, `switchGlyphOn` at call sites. Do not flatten screens to only `primary`. |
| Motion | Fade / push / sheet stay. Toggle spring is the **one named exception**. |

## Current forks (start here)

### M12-05 `ui/theme/tokens.ts`

Today `colors` is one object with the same `#1c6cff` typed many times:

- `primary: '#1c6cff'`
- `accentBlue: '#1c6cff'`
- `switchGlyphOn: '#1c6cff'`
- `primaryGlow` / `primarySoft` / `accentBlueSoft` / `primaryA08`…`primaryA92` re-type `rgba(28, 108, 255, …)`
- `settingsSectionAccents.data.border: 'rgba(28, 108, 255, 0.35)'` (same 0.35 as `primaryGlow`)

**Required shape:**

```ts
const PRIMARY = '#1c6cff'; // keep this exact hex — pixel-identical
// tiny hex→rgba helper in THIS file. Do not add a colour library.
accentBlue: PRIMARY,
switchGlyphOn: PRIMARY,
primaryGlow: rgbaFromHex(PRIMARY, 0.35),
// primaryA08…primaryA92 + primarySoft + accentBlueSoft from the same helper
```

Same pattern:

- `moneyPositive` (`#3dde7a`) → `successA*` / `successSoft` / income heatmap RGB
- `moneyNegative` (`#ff7a8a`) → `dangerA*` / `dangerSoft` / expense heatmap RGB

`moneyFlow.income.border` etc. currently re-type those rgba strings — point them at the derived ladder (`successA40`, `dangerA40`, `slateA*`) so they are not a second copy.

**Heatmap:** `ui/analysis/AnalysisMatrix.tsx` `heatBackground` hardcodes `rgba(61, 222, 122, …)` and `rgba(255, 122, 138, …)` (also transfer 127,139,164 and investment 246,128,2). Move income/expense RGB onto `moneyFlow` (plan mandate). Transfer/investment should use the same helper against existing `moneyFlow.transfer` / orange tokens — **zero hardcoded RGB left in the screen**. Keep the existing alpha formula (`0.05 + t * 0.22`, `toFixed(3)`).

**Leave alone (not Q4):** `switchTrackOn: '#4a8ae8'` (fourth blue — track, not tick). Custom-scope chip `#7ec4ff`. Do not “fix” those in this ticket.

**`tailwind.config.js`:** only touch if you already must; unused `className` is not theme SSOT. Do not treat Tailwind as the colour source.

**Pixel-identical lock:** helper output for current hex must match today’s strings (spaces after commas; alphas like `0.35`, `0.08`, `0.40`). Unit-test: (1) current PRIMARY → current `primaryGlow` string; (2) a different hex would change glow rgba.

### M12-06 motion

1. Export `{ damping: 28, stiffness: 420 }` from `ui/motion` as **`toggleSpring`**. Natural home: `ui/motion/tokens.ts` (or a tiny sibling) + re-export from `ui/motion/index.ts`. Update the index comment: three languages **plus this named exception**. `ui/components/Toggle.tsx` imports `toggleSpring`; delete local `SPRING`. Keep `withSpring` — do **not** convert to `withTiming`.
2. `ui/analysis/AnalysisCalendarLandscape.tsx` currently `if (!visible) return null` then `<Modal visible animationType="fade">` — unmounts immediately. Use `useOverlayMount(visible)` like CenteredOverlay: `if (!mounted) return null`; pass `showContent` into Modal `visible`. Do **not** `import` / `require` `expo-screen-orientation`. Prefer waiting `overlayExitDuration` over documenting OS fade as the native exception.

## Do not

- Restyle screens / change the current hex
- Add a colour library
- Import `expo-screen-orientation`
- Convert the switch to fade
- Flatten role names at call sites
- Re-open ticket 10, last-paint, Save lock, Analysis Hide archived
- Dump report §7 into the ledger

## Tests (TDD)

Failing tests first:

1. `rgbaFromHex` / derive helper: current `#1c6cff` → `rgba(28, 108, 255, 0.35)` (and a couple of ladder rungs). A different hex changes the rgba.
2. `colors.accentBlue === colors.primary`, `colors.switchGlyphOn === colors.primary`, `settingsSectionAccents.data.border` equals `colors.primaryGlow` (or the same derived 0.35 from that hex).
3. `toggleSpring` is `{ damping: 28, stiffness: 420 }`; Toggle source imports it (no local SPRING object).
4. Landscape: `useOverlayMount` is used; does not `return null` solely on `!visible` before the wait. Existing overlay-mount behaviour is the gold.

Then `npm run typecheck` and `npm test`.

## Docs

- `docs/UI.md` — Home tab / Settings Data follow `accentBlue` which **aliases** `primary`
- `AI_LEDGER.md` §5.1 — intended colour SSOT is **derived** (Q4 A). One sentence that `docs/COLOR-USAGE-AUDIT.md` is stale (hex lives in tokens; remaining fork was inside tokens)
- `AUDIT_PROGRESS.md` — M12-05, M12-06 **Fixed** only
- Fill Validation audit on issue 11

## Report

Write full report to `.superpowers/sdd/briefs/task-09-ticket-11-report.md`

Return ONLY: Status, no commits, one-line test summary, concerns, report path.
