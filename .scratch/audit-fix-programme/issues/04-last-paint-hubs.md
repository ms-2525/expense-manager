# 04 — Last-paint Analysis, Budget, Cards

**What to build:** Analysis, Budget, and Cards (hub + card/tracker detail + cycle log) keep the last successful paint when a reload fails, and show inline error + Try again. Full-screen `LoadErrorState` only when there is nothing to show. Cards hub already has a tracker-fail banner — **extend**, do not replace.

**Blocked by:** **03** — `listRefreshPaint` (or the Accounts-shaped gate) must exist.

**Status:** done

**Plan:** Task 3 remaining hubs  
**Findings:** M5-02, M6-02, M7-04, M7-05

---

## Agent contract

**Gold:** ticket **03** helper + Settings Accounts inline error. Cards hub `cardsHubPaintGate` (ledger tiles can show while trackers load) — do not flatten that into a single spinner.

**Do not:** invent a tracker paint cache. Tracker writes stay on `notifyBillTrackerBooksChanged`. Do not change Analysis archived rules (ticket **09**). Do not set data to `null` in `catch`.

---

## Files (this ticket only)

- Analysis hub/hook (`useAnalysis` / Analysis tab): keep last matrix/totals; inline error; full-screen only before first paint / no accounts
- Budget tab (`features/budget` host): keep last bars; same gate
- Cards hub (`app/(tabs)/cards.tsx` + `cardsHubPaintGate`): last credit-card tiles + inline error; `showCardsError` full-screen only when no tiles
- Card detail, tracker detail, cycle log: keep last list; full-screen only when nothing to show. Ledger statement already has `error && !ledger` — match that
- IMPLEMENTATION + ledger for **these** screens. Tracker: M5-02, M6-02, M7-04, M7-05

---

## Acceptance criteria

- [x] Analysis refresh fail: last numbers stay; error + Try again visible
- [x] Budget refresh fail: last bars stay; error + Try again
- [x] Cards hub refresh fail: last tiles stay; error + Try again; tracker-fail banner still works
- [x] Card/tracker detail + cycle log: do not hide an already-shown list behind full-screen error
- [x] First visit with no data + error still uses `LoadErrorState`
- [x] Tests for paint gates you touch; `npm run typecheck` + targeted tests

## Validation audit — Logic

- [x] Consumes ticket 03 helper (no third paint function)
- [x] `catch` does not wipe last good state
- [x] No `invalidatePaints*` from tracker writes

## Validation audit — UI

- [x] Inline error chrome matches Accounts / Transactions (ticket 03)
- [x] No restyle of hub chips or Cards cycle
