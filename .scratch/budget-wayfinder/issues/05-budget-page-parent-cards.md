# 05 — Analysis pill + Budget page + one editor + category cards

**What to build:** The first thing the owner can tap. Analysis header **Budget pill** opens a Budget page. Expense / Income / Investment chips, header outline **+**, collapsible time-box sections with own arrows and **ok / warning / red** counts, **one** Add/Edit sheet, category cards with bar / integer % / Start+End lines / dashed not-active. Numbers come from **`project` + `sortCards`**. **No sub slices yet** (ticket 06). **No Linked sheet yet** (ticket 07).

**Blocked by:** 04 — Save and load budgets + Settings delete + backup

**Status:** ready-for-agent

**Parent spec:** `.scratch/budget-wayfinder/spec.md` (stories 1–58, 67–68, 84–89)  
**Code standard:** `/clean-maintainable-code` + issues README agent checklist — mandatory.  
**Chrome lock:** prototype look via **existing app components + tokens**, not HTML paste.

---

## Clean-maintainable-code (this ticket)

**Before:** Read `AI_LEDGER.md` §4–5. Reuse Analysis header, `FilterChipStrip`, `HeaderIconButton`, `EmptyState`, `AmountField`, `DateField`, `FormFooter`, `CenteredOverlay`, `WarningDialog`, `useNoticeDialog`, `UnsavedChangesDialog` / `useUnsavedLeaveGuard`, `Screen`, `GradientSurface`, `listAnalysisLines`, `confirmPaint` (no `filled`), `SheetEnterShell` + `useEnterTransitionReady` if this is a stack sheet, `useSoftRefreshLoading`. **Consolidation gate:** if you are about to copy a chip/header/field, reuse it.

**During:** Thin Expo route. Screen body in `features/budget/ui`. **One** `BudgetEditor` overlay for create **and** edit (subs added in 06 still must use this same editor — design the props now so 06 does not fork). **One** fill-row used for the category card (06 will reuse it for inner subs — extract now, do not wait and duplicate). Edit locks **grain + category**. Dirty dismiss = Keep editing / Discard. Delete = confirm then destroy.

**Do not repeat:** a second Add in the body when cards exist; Add vs Edit screens; a Budget amount formatter; Analysis last-N state; a paint cache; nested `Modal` under keyboard scroll; title-sized “Budget” in the Analysis header; Excel Download-template chip as the door.

**After:** Typecheck + tests. Optional thin tests that error codes map to notice copy. Walk the UI audit as a user. Do not copy prototype HTML.

---

## Chrome lock (must match existing app, not a new look)

| Element | Must be |
|---------|---------|
| Analysis door | Right of Analysis title; **pill** like Analysis account/type chips (pill radius, 1.5 primary border, primarySoft, sm medium). Not 2xl title text. |
| Budget page header | Back ring (no eyebrow) + title Budget + right `HeaderIconButton` **`add-outline`** |
| Tabs | `FilterChipStrip` Expense (red) / Income (green) / Investment (orange/amber existing tone). Default Expense. No Transfer tab. |
| Empty | Shared `EmptyState`; empty-state Add opens the **same** editor |
| Lived-in | **No** full-width body Add |
| Editor | Overlay (`CenteredOverlay` / OverlayHost). AmountField + DateField + FormFooter. Edit: grain + category **locked**. Dirty Back/Cancel/dismiss = Keep editing / Discard. Delete confirms (`WarningDialog`) then destroys — not on the card face. |
| Sections | One section per grain that exists; own `< >`; default current box; empty sections may stay collapsed |
| Section header | Three counts of **active** cards: ok (blue) / warning (amber) / red — **not** a total. Inactive omitted. |
| Card | Spent, remaining or over by, integer %, fill bar, **Start** and **End** on **separate lines** (Settings date format; blank end = “No end”) |
| Amounts | Settings amount format + currency symbol (all three presets still 2 decimals; key `integer` ≠ whole rupees) |
| Sort | From `sortCards` (expense/investment high % first; income low first; inactive last) |
| Not-active | Visible, muted, **dashed 1.5** strong-stroke border, **no bar**, % = **—**, still tappable |
| Notices | `WarningDialog` / `useNoticeDialog`; name category + rupees |
| Tabs filter | Expense = non-investment expense categories; Investment = investment-marked expense; Income = income |

Add defaults: start = first day of current box for the chosen grain; end blank. Grain picker includes Half-year. Save calls storage (assertWrite). Tap card to edit. Overlap / open-ended / bad dates / non-positive amount → coded notice, no silent fail.

Budget **ignores** Analysis period / account / type chips.

---

## Acceptance criteria

- [ ] Analysis Budget pill opens `/budget` (or equivalent); Back returns to Analysis
- [ ] Header + / empty Add / tap card all open **one** editor
- [ ] Category create / edit / delete persist; sections, arrows, counts, bars, %, sort, dashed, Start/End work
- [ ] Display uses Settings amount + date formats; engine values unchanged
- [ ] Thin route; feature UI folder; tokens only; overlay host; no nested Modal
- [ ] Fill-row extracted so ticket 06 can reuse it without a copy
- [ ] Editor API ready to lock parent/grain for a sub (06) without a second form
- [ ] Edit cannot change category or grain; dirty leave uses existing unsaved dialog; delete confirms
- [ ] Income bars: far = red, 90%–under = amber, hit/over = green; section ok still counts cleared income
- [ ] `/clean-maintainable-code` followed; tests and typecheck green

---

## Validation audit — Logic

- [ ] Card spent / remaining / % / tone equal `project` for the visible box (dummy or fixture txs)
- [ ] Month calendar vs Year FY vs Week Monday vs Half-year from Settings FY
- [ ] Arrows change **that** section only
- [ ] Repeating amount: same card fills each month while in force
- [ ] Partial first/last box not prorated
- [ ] Overlap / open-ended / end-before-start / amount-not-positive show the right notice and **do not write**
- [ ] Open-ended second Month does not auto-end the first
- [ ] 30 Jun then 1 Jul saves
- [ ] Expense tab omits investment categories; Investment omits lifestyle; Income omits expense
- [ ] Transfers never appear as spend; refunds reduce spent
- [ ] Income: <90% red behind; ≥90% still under amber close; at/over green cleared
- [ ] Edit of grain or category is impossible (fields locked / omitted)
- [ ] Dirty dismiss does not save; Keep editing restores the overlay
- [ ] Delete without confirm does not remove the row; confirm then parent-only delete leaves Year if Month deleted
- [ ] Inactive omitted from ok/warning/red counts
- [ ] Changing Settings amount or date format changes **paint only** on next open
- [ ] No account filter; Analysis chips do not change Budget
- [ ] Save transaction while over still succeeds (no warning)

## Validation audit — UI

- [ ] Budget control is a **pill**, not title-sized, not Excel template chip
- [ ] Header + is the same 40px outline ring as Home / manage lists (`add-outline`)
- [ ] No full-width Add in the body when a card exists
- [ ] One editor only (create and edit)
- [ ] Start and End are two lines
- [ ] Section shows ok / warning / red, not “3 budgets”
- [ ] Not-active uses dashed border, not opacity-only grey
- [ ] Empty state uses shared EmptyState
- [ ] Overlay, not `Alert.alert`; not Modal inside KeyboardAwareScroll
- [ ] `UnsavedChangesDialog` + `WarningDialog` + `confirmPaint`; no solid filled CTAs
- [ ] Budget stack route waits for enter (`SheetEnterShell` / `useEnterTransitionReady`) before SQLite if it is a sheet-style push
- [ ] No new hex; FilterChipStrip reused; AmountField/DateField reused
- [ ] Prototype HTML not pasted; look matches app chrome
- [ ] No Linked chip yet (07); no inner sub cards yet (06)
