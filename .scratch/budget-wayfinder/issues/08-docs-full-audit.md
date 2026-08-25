# 08 — As-built docs + full spec walk (logic and UI)

**What to build:** Documentation that matches what shipped, then a **full** walk of the spec stories (1–100 plus 89a / 94a / 94b) as a non-coder would use the app. Fix gaps here (or reopen the owning ticket only if huge). This is the release gate. Parked Save warning must still be **unwired**.

**Blocked by:** 07 — Linked N sheet

**Status:** ready-for-agent

**Parent spec:** `.scratch/budget-wayfinder/spec.md` (stories 1–100 + 89a, 94a, 94b)  
**Code standard:** `/clean-maintainable-code` + issues README agent checklist — mandatory.

---

## Clean-maintainable-code (this ticket)

**Before:** Diff host hooks vs feature README. Read `docs/IMPLEMENTATION.md` style for other features. Do not document unbuilt Save warnings as shipped.

**During:** Update as-built docs + `AI_LEDGER.md` short feature row + hook list. Surgical fixes only for audit failures. **No restyle.** **No extra helpers “while we’re here.”** Remove any dead code / unused exports / duplicate fill-row / second editor that slipped in.

**Do not repeat:** a second copy of the numbered stories in IMPLEMENTATION — describe shipped behaviour, point at the spec for the lock.

**After:** `npm test` + `npm run typecheck`. Sign every audit box. Write a 5-step owner demo at the bottom of this file.

---

## Docs to update

- `docs/IMPLEMENTATION.md` — user-visible Budget: Analysis pill, page, leftover rule, grains, parked warning
- `AI_LEDGER.md` — feature row + host hooks (keep short)
- `features/budget/README.md` — complete integration-point list (discard recipe)
- `docs/UI.md` — only if a lasting chrome pattern is new (prefer “reused Analysis pill + header +”)

---

## Acceptance criteria

- [ ] IMPLEMENTATION + AI_LEDGER + feature README match running code
- [ ] README lists **only** real host hooks; discarding Budget is follow-the-list
- [ ] Full logic + UI checklists below signed; defects fixed
- [ ] `npm test` and `npm run typecheck` green
- [ ] Dead duplicates removed if found (second editor, second fill-row, unused wouldExceed wiring)
- [ ] Owner demo (5 steps) written below

---

## Validation audit — Logic (all spec stories)

Walk with real or fixture data. Check each group:

**Door / chrome (1–13)**

- [ ] Analysis Budget **pill**; new page; Back to Analysis; ignores Analysis chips
- [ ] Tabs Expense / Income / Investment; default Expense; no Transfer tab
- [ ] Expense vs Investment vs Income category filters correct
- [ ] One header **+**; empty Add same editor; no body Add when cards exist

**Add (14–22)**

- [ ] Categories limited to current tab; grains include half-year
- [ ] Amount control = rest of app (paise)
- [ ] Start required, end optional; defaults: box start + blank end
- [ ] End before start / non-positive amount fail with a clear notice

**Time boxes (23–31)**

- [ ] Collapsible sections; own arrows; default current box
- [ ] ok / warning / red counts (active parents **and** inner subs); inactive omitted
- [ ] Month calendar; week Monday; Q/HY/Year = Settings FY; H1/H2 from FY start

**Repeat / partial (32–37)**

- [ ] Amount repeats each box; open-ended forever
- [ ] Exact start/end; first/last clip spend, **not** prorated fill

**Several cards (38–48)**

- [ ] Month + Year together; non-overlapping Month amounts
- [ ] Overlap fails; same-day overlap fails; 30 Jun / 1 Jul allowed
- [ ] Open-ended second card = error, **no auto end**
- [ ] Linked N under +; sheet; per-grain arrows; dashed outside range

**Cards / % / sort (49–58)**

- [ ] Spent, remain/over, integer %, bar; Start/End two lines
- [ ] Blue under / amber ≥90% / red over
- [ ] Income: far red / close amber / hit-or-over green (90% integer, flipped)
- [ ] % = floor(spent×100/fill); inactive —; sort by %; empty sections remain available

**Residual leftover (59–68)**

- [ ] No slices = whole category
- [ ] 15k + Fruit 12k → leftover 3k; Fruit-only; unbudgeted + no-sub in leftover
- [ ] Fruit fills Year without Fruit slice, not Month leftover if Month has Fruit
- [ ] Caption Unallocated of typed; refunds reduce matching card; transfers ignored
- [ ] Amounts follow Settings format (including `integer` = no commas, still 2 decimals)
- [ ] Dates follow Settings date format

**Subs (69–83)**

- [ ] Parent + same editor; no Fruit without parent; copy grain/dates; no auto Year slice
- [ ] Sum ≤ parent; equal allowed; over fails with leftover rupees; lower parent blocked
- [ ] Leftover 0 + other spend = parent over; July Fruit isolated from April card
- [ ] Inner cards with bars; delete Fruit returns spend to leftover

**Edit/delete (84–89a)**

- [ ] One editor; tap card; grain + category locked on edit
- [ ] Delete confirms; delete Month keeps Year; parent delete removes subs; edit dates re-check overlap
- [ ] Dirty Back/Cancel = Keep editing / Discard

**Settings masters (90–94b)**

- [ ] Category delete: budget rows gone; txs → Others
- [ ] Sub delete: sub budgets gone; leftover grows; txs stay on parent
- [ ] Rename shows new name without re-adding
- [ ] Investment on/off: warn if budgets exist; cards stay and **move tab**; no warn if none
- [ ] Global ↔ per-account: warn then **delete all** budget rows; switch still completes; no per-account duplicates

**Save does not warn (95–97)**

- [ ] Over-budget transaction still saves
- [ ] No warning on Add/Edit/SMS/recurring/Excel
- [ ] `wouldExceedBudgets` exists, tested, **unwired**

**Discard / backup (98–100)**

- [ ] Full backup round-trips budgets
- [ ] Almost all code in the feature folder
- [ ] Host hooks only those listed in README

**Guardrails**

- [ ] Engine integer paise; leftover fill for parent % / remaining / 90% close
- [ ] Half-year not calendar Jan–Jun (spot-check a non-April FY if Settings allow)
- [ ] No Budget paint cache; no prototype HTML in the app

## Validation audit — UI (chrome + consistency)

- [ ] Pill / header + / FilterChipStrip / EmptyState / fields / overlays / WarningDialog / unsaved-leave all **reused**, not forked
- [ ] `confirmPaint`; no solid filled CTAs; `listAnalysisLines` for spend; no Budget paint cache
- [ ] One editor, one fill-row, one project, one assertWrite
- [ ] Sub group looks like Settings Subcategories (without dragging)
- [ ] Linked under +; Start/End two lines; section ok/warning/red
- [ ] Dashed not-active; no new hex; tokens only
- [ ] OverlayHost everywhere; no nested Modal under keyboard scroll
- [ ] Analysis reports **not** restyled
- [ ] No account chip on Budget
- [ ] Dead code / duplicate helpers from 01–07 removed if found

---

## How to demo (owner — 5 steps)

1. Open **Analysis**. Tap the **Budget** pill (right of the title). You land on Budget, not a Settings page. Back returns to Analysis. Changing Analysis months does not change Budget.
2. Stay on **Expense**. Tap header **+**. Pick Groceries, Month, ₹15,000. Leave end blank. Save. The Month section shows a card with Start / End on two lines, a % and a bar.
3. Tap the **+** on that Groceries card (not the header). Pick Fruit, ₹12,000. Save. Fruit is its own inner card. Groceries leftover is ₹3,000 (**Other · Unallocated of ₹15,000**). Fruit spend only fills Fruit.
4. Add a Groceries **Year** card too. **Linked 2** appears under the Groceries **+**. Open it — Month and Year both list. Set an overlapping second Month: you get an error, the first card does **not** get an end date for you.
5. Settings: flip Investment on Groceries — you get a warning, then the card moves to the Investment tab. Switch Categories Global ↔ Account-wise — you get a warning, then **all** budgets are removed. Add a spend over the leftover: the transaction still saves (no Budget popup).
5. …
