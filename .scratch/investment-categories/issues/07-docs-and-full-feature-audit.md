# 07 — As-built docs + full feature audit (logic and UI)

**What to build:** Ship documentation that matches reality, then run a **full** product audit of investment categories as a non-coder would use the app. Fix any gaps found. This is the release gate for the feature slice set.

**Blocked by:** 03 — Home Investment 2×2; 04 — Analysis Investment flow; 05 — Form Inv badge; 06 — Excel + full backup.

**Status:** done

**Parent design:** design spec quality stories + full locks table  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` (mandatory).

### Agent delivery notes (best output)

- Update **`docs/IMPLEMENTATION.md`** for user-visible behaviour (category Investment flag; Home 2×2; Analysis Investment flow; form Inv badge; Excel/backup).  
- Touch **`docs/UI.md`** only if a lasting chrome pattern needs documenting (prefer tokens only).  
- Do **not** document out-of-scope items as shipped (income investment, investment accounts, dedicated Investment report).  
- Full audit checklist below — treat failures as bugs to fix in this ticket (or reopen the owning ticket if huge; prefer fix here if small).  
- Run full `npm test` and `npm run typecheck`.  
- Confirm restore tag story still documented: feature started from `pre-investment-categories`.

### Full audit checklist (owner-usable)

**Logic**

- [ ] Settings: toggle Investment on expense; badge; Others blocked; K2 kind change
- [ ] Form: expense + Inv badge; save as expense; balance moves as expense always did
- [ ] Home: 2×2; Expense excludes investment; Investment shows SIP-like spends; toggle rebuckets (F1)
- [ ] Analysis: Investment chip; Expense vs Investment agree with Home for same window
- [ ] E1: Expense + Investment = former all-expense for same data
- [ ] R1: negative expense on investment category reduces Investment, not Income
- [ ] Delete investment category → Others → counts as normal expense again
- [ ] Excel + old full backup paths still good

**UI**

- [ ] Orange investment accent consistent Home/Analysis
- [ ] Home 2×2 compact on small screens
- [ ] Analysis chip clear; no spurious Investment-only gallery tile
- [ ] Settings + form badges consistent and readable
- [ ] No random new colors or layout systems

### Acceptance criteria

- [x] IMPLEMENTATION.md updated for shipped behaviour
- [x] Full audit checklist completed; defects fixed or explicitly listed with follow-ups
- [x] `npm test` and `npm run typecheck` green
- [x] **Milestone audit — logic:** Entire checklist above signed off
- [x] **Milestone audit — UI:** Entire UI checklist above signed off
- [x] Brief “how to demo for the owner” (5 steps) written at bottom of this file or in IMPLEMENTATION

### How to demo (owner — 5 steps)

1. **Settings → Categories → +** create “SIP” (Expense) → turn **Investment** on → Save. List shows orange **Investment** badge.
2. **Add transaction** (Expense) → category **SIP** shows trailing **Inv** → save amount.
3. **Home** → swipe period-flow summary: amount under **Investment** (not Expense). Account card same 2×2.
4. **Analysis → Categories** (or any flow report) → chip **Investment** shows SIP spend; **Expense** excludes it.
5. Optional: Excel masters export has Investment Yes/No; full backup restore of older file keeps flag off without crash.

**Restore point:** git tag `pre-investment-categories`.

### Done means

Feature is demoable end-to-end for a non-coder and docs match the app. Tag `pre-investment-categories` remains the pre-feature restore point.
