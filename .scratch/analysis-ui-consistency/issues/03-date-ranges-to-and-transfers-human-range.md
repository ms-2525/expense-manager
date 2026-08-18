# 03 — Analysis date ranges say “to”; Transfers shows a human window

**What to build:** Analysis period **range** lines say **to** (same word as Home / Cards / Search). The jumped-away window hint and Trends “newest to oldest” use **to**, not an arrow. Transfers shows the same human window as other reports — never raw `2026-08-01 – 2026-08-31`.

**Blocked by:** None — can start immediately (parallel with 01).

**Status:** done

**Parent:** `.scratch/analysis-ui-consistency/spec.md`  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` (mandatory).

### Agent delivery notes

- Change Analysis period `range` glue from en-dash to **` to `** in the period-window builder (month / week / quarter / year / custom multi-day).
- Change the window-navigator helper (oldest … newest) from `→` to **` to `**.
- Compact period **labels** (for example week `1 Aug–3 Aug`, custom `1 Aug–3 Aug`) may stay compact. Do not force Settings date format onto Analysis titles (English `d MMM` stays).
- Transfers report subtitle: use the existing window-range label already computed for Analysis (Cashback already does this). Do not concatenate raw `startIso` / `endIso`.
- Trends chart subtitle: “Newest to oldest”.
- Extend existing period tests: `range` contains ` to ` and does not contain ` – `. Assert the window-navigator helper joins with ` to `.
- Update the `formatIsoRangeForDisplay` comment that still says Analysis uses `–` / `→` until un-parked.

### Do not touch

- Home / Search / Cards range helpers (already say **to**).
- Period start/end ISO, grain math, FY quarter/year bounds.
- Settings date-format rewrite of Analysis titles (out of spec).

### Acceptance criteria

- [x] `buildAnalysisWindow` / `buildCustomAnalysisWindow` `range` strings use ` to ` for multi-day spans
- [x] Single-day ranges stay a single date (no extra “to”)
- [x] Window-navigator helper joins oldest and newest with ` to `
- [x] Transfers subtitle uses the human window-range label, not ISO dates
- [x] Trends subtitle says “Newest to oldest”
- [x] Existing Analysis period tests updated + new glue assertions green
- [x] `npm test -- domain/analysis` (or the existing analysis test files) + `npm run typecheck`

### After this ticket — logic audit

- [x] `startIso` / `endIso` / periodCount / offset unchanged for the same grain
- [x] Custom 360-day reject still throws
- [x] Transfer list data still comes from `buildTransferList` / `analysis.transferList` — only the subtitle string changed
- [x] No change to cash-flow sign or All-accounts transfer = 0 rule

### After this ticket — UI audit

- [x] Categories / Compare / Trends: period range lines say **to**
- [x] Step the period back: reset hint uses **to** between period names
- [x] Deep-link or open Transfers (hidden from gallery): subtitle is human, no `YYYY-MM-DD`
- [x] Nearby regression: Top / Accounts still show their period label + range

### Done means

Owner never sees an Analysis-only en-dash range or computer dates on Transfers.
