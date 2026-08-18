# 08 — Un-park Analysis leftovers in the ledger and style docs

**What to build:** After the visual tickets, the AI map and as-built docs no longer say Analysis is parked for leftover blue, leftover icon sizes, or en-dash date ranges. They describe what shipped.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07 — all visual tickets done and audited.

**Status:** done

**Parent:** `.scratch/analysis-ui-consistency/spec.md`  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` (mandatory).

### Agent delivery notes

- Update `AI_LEDGER.md`: remove or rewrite “Analysis leftover light rgba / leftover sizes / `–` `→` until un-parked.” Record a short modification-log row for this un-park.
- Update `docs/IMPLEMENTATION.md` Analysis row if it still describes E/I/T gallery copy or en-dash-only ranges.
- Update `docs/UI.md`: Analysis date-range glue is **to**; leftover icon-size exception is gone (calendar 36px wells stay as the documented exception if they remain).
- Update `formatIsoRangeForDisplay` comment only if ticket 03 did not already.
- Keep the locked calendar Type KPI matrix and “do not merge Home vs Analysis period engines” rules.
- Do not rewrite the owner-facing Word guide unless a phone label you changed appears there (gallery cash-flow blurb / Inc Exp Inv Trf). If it does, rebuild with `python scripts/build-user-guide.py`.

### Do not touch

- Product behaviour. This ticket is docs only unless a comment in tokens still lies.

### Acceptance criteria

- [x] Ledger no longer tells future AIs to leave Analysis leftover `61, 139, 255` or leftover sizes parked
- [x] Ledger / UI guide say Analysis ranges use **to**
- [x] IMPLEMENTATION Analysis blurb matches the live gallery / calendar
- [x] Modification log row added
- [x] `npm test` + `npm run typecheck` green (full suite — final ticket)

### After this ticket — logic audit

- [x] No runtime code changes except comments that were still stale
- [x] Hard locks still written down: Type KPI matrix, period engines separate, no PDF

### After this ticket — UI audit

- [x] Re-skim hub + one report + calendar against the updated UI.md bullets
- [x] Confirm no doc still teaches E / I / T on the cash-flow tile
- [x] Nearby regression: none expected (docs-only)

### Done means

A future AI session reading the ledger will treat Analysis as un-parked and copy official tokens, not the leftover prototype blues.
