# Prompt to paste in a new chat

Copy everything under the line.

---

Implement the **Budget / Wayfinder** feature **end to end** in this Expo Expense Manager app.

Follow **`/clean-maintainable-code`** on every change (read `AI_LEDGER.md` first, reuse existing chrome, smallest surgical edits, no forks, no extra npm packages, no new hex, no second paint cache).

## What to follow (do not invent a parallel design)

1. Canonical spec: `.scratch/budget-wayfinder/spec.md` (including grill locks: leftover 15k/12k, income 90% flipped, Settings switch warnings, editor locks).
2. Tickets **in order**: `.scratch/budget-wayfinder/issues/` — start at **01**, finish **08**. README has the DRY reuse table.
3. Docs mirror: `docs/superpowers/specs/2026-08-20-budget-wayfinder.md`
4. Chrome lock: `prototype/budget-wayfinder/` is **look only**. **Do not copy HTML** into the app.
5. App rules: `AGENTS.md` + `AI_LEDGER.md` + `docs/UI.md` + `ui/theme/tokens.ts`.

## How to work

- One ticket at a time. Ticket N is not started until ticket N−1 is done (02 and 03 may run in parallel after 01; 04 waits for both).
- **After every ticket:** complete that file’s **Validation audit — Logic** and **Validation audit — UI**. Failures are bugs in **this** ticket. Do not start the next ticket until both audits are checked off.
- Engine **before** UI (tickets 01–04, then 05–07, then 08 docs). Dummy tests on `project` / `assertWrite` / parked `wouldExceedBudgets` must pass before screens.
- Reuse: SMS Autofill folder shape; `listAnalysisLines`; `HeaderIconButton` `add-outline`; Analysis **scope-chip** geometry for the Budget pill (not `FilterChipStrip` for that door); `FilterChipStrip` for Expense/Income/Investment tabs; `AmountField` / `DateField` / `FormFooter`; `CenteredOverlay` + `OverlayHost` (never nested `Modal` under keyboard scroll); `WarningDialog` / `useNoticeDialog` / `confirmPaint` (no solid `filled`); `UnsavedChangesDialog`; `SheetEnterShell` + `useEnterTransitionReady` if Budget is a stack sheet; integer paise via `domain/money`; dates via `domain/dates`.
- One `project`, one `assertWrite`, one editor, one fill-row. Residual leftover is derived; do not store leftover. Do not wire `wouldExceedBudgets` to Save.
- When it ships, update `docs/IMPLEMENTATION.md` + `AI_LEDGER.md` in ticket **08**. Run `npm test` and `npm run typecheck` before claiming any ticket done.

Start with **ticket 01** only. Then 02, and so on, until 08’s full spec walk is signed.

---
