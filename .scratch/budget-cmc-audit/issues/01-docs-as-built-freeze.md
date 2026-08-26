# 01 — Docs freeze (as-built truth + keep-separate + hazards)

**What to build:** Documentation that matches the phone, so a future agent cannot “fix” Budget back to the 2026-08-20 Implementation Decisions or treat Wayfinder as not built. **No product code.** No restyle.

**Blocked by:** None — can start immediately. Safe to run in parallel with **02**.

**Status:** ready-for-agent

**Parent spec:** `.scratch/budget-cmc-audit/spec.md` (stories 57–70, plus locks 11–56)  
**Code standard:** `/clean-maintainable-code` + issues README agent checklist — mandatory.

---

## Clean-maintainable-code (this ticket)

**Before:** Diff `docs/IMPLEMENTATION.md` Budget shipped row vs §9 “not built” item 6. Read Wayfinder spec Implementation Decisions vs `project` tests (75/90 vs 90%). Read feature README discard list vs real host imports. Read near-duplicate audit header: **document only — do not merge.**

**During:** Docs only. Strike or rewrite contradicting bullets. Do not retune `spendTone`. Do not edit Budget UI.

**Do not repeat:** do not paste the 100 Wayfinder stories into IMPLEMENTATION; do not dump the whole audit into `AI_LEDGER.md` (that shorten is ticket **04**).

**After:** `npm test` + `npm run typecheck` (must stay green with no code change, or only comment-string fixes). Fill the audit below.

---

## Docs to update

- `docs/IMPLEMENTATION.md` — §9 item 6 “Charts / budgets” must not mean the Budget tab is missing. Keep “no charts / no Budget Excel-PDF.” Shipped Budget row stays.
- `.scratch/budget-wayfinder/spec.md` — add a short **as-built lock (2026-08-26)** at the top pointing at this CMC spec. Rewrite Implementation Decisions that still say expense close is 90% and parent % uses leftover fill. Record as-built chrome: tab (not Analysis stack sheet), default category view, parent ⋮ (not Linked under +), time view hides empty wells only when a category filter is on.
- `docs/superpowers/specs/2026-08-20-budget-wayfinder.md` — same as-built pointer (short); do not fork a second story list.
- `features/budget/README.md` — discard list adds tab layout + tab-colour map. “Parent + leftover slice” counts mean **stored sub rows**, not the derived leftover card.
- `docs/NEAR-DUPLICATE-LOGIC-AUDIT.md` — new **keep separate** Budget section (Home vs Analysis vs Budget grain step; leftover vs Analysis lines; pace share vs prorate; Cards due colours vs fill %; Recurring counts vs saved-row counts; Subcategories + vs Budget ⋮). Status remains document-only.
- `AGENTS.md` — Budget rows on the hazards table (leftover row, 75/90 vs income 90%, prorate, parked warning, merge periods, Filter X, Linked + filter, discard misses tab colour).
- `docs/UI.md` / `AI_LEDGER.md` — only if a sentence still says empty time wells always remain after a category filter, or still describes Linked under parent +. **Do not** rewrite the ledger cell in this ticket (ticket 04).
- Optional: `docs/AI-LEDGER-SYNC-AUDIT.md` if it still says schema version 28 — mark stale; code is 29.

---

## Acceptance criteria

- [ ] IMPLEMENTATION §9 cannot be read as “Budget tab not built”
- [ ] Wayfinder spec as-built lock: expense/investment **75 / 90 / over-cap**; income **90% flipped**; parent fill = **typed** amount; leftover = **derived inner card**
- [ ] Wayfinder spec as-built chrome: **tab**, default **category** view, **⋮** menu, filter hides empty time wells
- [ ] Older 90% expense / leftover-fill-as-parent-% bullets cannot win over the as-built lock
- [ ] README discard list includes tab layout + tab-colour map
- [ ] Near-duplicate audit has a Budget keep-separate section and still says **do not merge**
- [ ] AGENTS hazards include the Budget wrong-move table
- [ ] This CMC spec stays the backlog pointer
- [ ] `npm test` and `npm run typecheck` green
- [ ] No Budget UI/domain/storage behaviour change

---

## Validation audit — Logic

- [ ] `project` tests still lock 75/90 spend and leftover inner card (not edited to match old spec)
- [ ] Parked `wouldExceedBudgets` still unwired
- [ ] No schema / CRUD / paint-cache change
- [ ] Near-duplicate new section classifies Budget grain step as **keep separate**, not “safe to consolidate”

## Validation audit — UI

- [ ] No screen, chip, overlay, or colour change on the phone
- [ ] Prototype HTML not copied
- [ ] Analysis Budget pill not restyled
- [ ] Owner does not need the 5-step phone check (docs only)
