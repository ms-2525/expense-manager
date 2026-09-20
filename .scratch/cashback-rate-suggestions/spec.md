# Cashback % suggestions on Add / Edit — locked spec

**Date:** 2026-09-20  
**Status:** ready-for-agent  
**Labels:** `enhancement`, `ready-for-agent`  
**Tracker:** local markdown (this folder)  
**Source:** Owner grilling (2026-09-19–20). Matrix alignment is a separate shipped fix — not this spec.  
**Tickets:** `.scratch/cashback-rate-suggestions/issues/` (`01`–`04`, `ready-for-agent`)  
**Agent workflow (every ticket):** `.scratch/cashback-rate-suggestions/AGENT-WORKFLOW.md`  
**Restore point:** commit `2d4b4b5` on `main`  
**Verify on this machine:** `npm.cmd test` and `npm.cmd run typecheck` (do not use `npm.ps1`)

---

## Locked — do not relitigate

- Match **account + category + subcategory + payee** (empty sub = other empty-sub spends; empty payee = other **no payee** spends).
- Chips sit **under** Cashback %, same family as SMS Add payee pills.
- Sort by **how often that % was used**, not by 5% vs 1%.
- Chip copy: **`5% (~70%)`** — cashback rate, then smaller usage share with a tilde.
- Usage share is of **all** matching spends (including no-rate). No-rate is **not** a chip.
- If **100%** of matching spends used **one** rate, **auto-fill** that rate (New / still-None only).
- Hide/show like SMS payee pills: a filled field hides chips; **None** shows them again. Clearing to None does **not** immediately auto-fill again for the same match.
- Edit does **not** overwrite a % already on the transaction.
- Button **immediately left of** the Cashback % gear opens a **popup** of the Cashback rates report for this account (Option A). Gear still opens Settings → Cashback rates.
- Transfers: field stays hidden; no chips, no button, no auto-fill.
- Recurring templates: **not** this version.
- Guided Add still does **not** auto-open the Cashback % sheet.
- Chips are **nominal** cashback % (the dropdown value). Reward-conversion pairs stay on the Analysis report, not on these chips.
- No schema change. No new npm package. No second cashback engine.

---

## Problem Statement

When adding or editing a spend, the owner has to remember which cashback % that card actually paid for this category / subcategory / payee. The Analysis **Cashback rates** report already shows that history, but it is in another tab. The Cashback % field only offers the master list of rates (the gear). So the owner either guesses, leaves it blank, or leaves the form to look it up.

## Solution

On Add / Edit transaction, once **account, category, subcategory, and payee** are known (empty sub and empty payee are real values, not “ignore this part”), the app looks at **all past spends** on that exact four-way match.

- Spents that have a % become tappable chips under Cashback %: **`1% (~70%)`**, then **`5% (~20%)`** if those were the shares of *all* matching spends. The remaining 10% with **no rate** is not a chip.
- If every matching spend used the same %, the field fills that % by itself.
- Tapping a chip fills the field and hides the chips (same as SMS payee pills). Choosing **None** again brings the chips back, without instantly re-filling a 100% rate.
- A new control **left of the settings gear** opens a popup of the **Cashback rates** report for this account so the owner can still inspect the full matrix without leaving the form.

---

## User Stories

1. As the owner adding a dining spend on HDFC, I want chips under Cashback % for the %s I have used on HDFC + Dining + (this sub) + (this payee), so I do not have to remember the rate.
2. As the owner, I want those chips ordered by how often I used each %, so the usual rate is first.
3. As the owner, I want `1% (~70%)` and `5% (~20%)` when that is my history, so I can see both the rate and how common it is.
4. As the owner, I do not want a chip for spends where I left cashback blank, even if that is 10% of the history, so I am not offered “no rate” as a pick.
5. As the owner, I want the (~70%) to be a smaller type than `1%`, so the rate is the thing I read first.
6. As the owner, I want tapping `1% (~70%)` to fill Cashback % with 1%, so I can save without opening the dropdown.
7. As the owner, I want the chips to hide after I pick one, like SMS payee pills, so the form stays tidy.
8. As the owner, I want the chips back if I set Cashback % to None, so I can pick again.
9. As the owner, I do not want a 100% one-rate auto-fill to slam back in the instant I choose None, so I can leave cashback empty when I mean to.
10. As the owner, I want changing account, category, subcategory, or payee to compute suggestions for the **new** match, including auto-fill if that new combo is 100% one rate, so the field follows what I just picked.
11. As the owner, if every matching spend on this card × cat × sub × payee used 5%, I want 5% filled for me on a **new** transaction, so I do not tap the only chip.
12. As the owner, if 90% used 5% and 10% had no rate, I want a `5% (~90%)` chip and **no** auto-fill, so a mixed history is not silently treated as certain.
13. As the owner, if I saved **0%** on purpose on that combo, I want a `0% (~N%)` chip when that is common, so explicit zero is not confused with blank.
14. As the owner with no category yet, I want no chips and no auto-fill, so empty form chrome stays quiet.
15. As the owner who has category + sub but no payee, I want suggestions from other spends that also have **no payee**, so merchant-less history still helps.
16. As the owner who has category but no subcategory, I want suggestions from other spends that also have **no subcategory**, so parent-only history still helps.
17. As the owner who then picks a payee, I want chips to switch to that payee’s history (not a mix of no-payee and that payee), so the match stays exact.
18. As the owner, I want only this **form account’s** history, so HDFC dining 5% does not suggest on SBI.
19. As the owner on a **transfer**, I want Cashback % still hidden, so transfers never get a rate.
20. As the owner **editing** a spend that already has 2%, I do not want the form to overwrite it with a suggested 5%, so saved history is not silently changed.
21. As the owner editing that spend, if I clear Cashback % to None, I want the chips for the current match, so I can pick a different rate.
22. As the owner copying a transaction, I want the copied % kept (not auto-replaced), so Copy stays honest.
23. As the owner adding from SMS, I want chips / auto-fill once category (and sub / payee as filled) match, so SMS Add gets the same help as blank New.
24. As the owner, I want picking 5% from the Cashback dropdown (not a chip) to hide the chips, and None to show them again, so dropdown and chips share one hide rule.
25. As the owner, I want the settings **gear** still to open Settings → Cashback rates (the master list), so I can add a new % pick.
26. As the owner, I want a control **immediately left of that gear** that opens the **Cashback rates report** for this account in a popup, so I can inspect the matrix without losing the draft.
27. As the owner in that popup, I want to close it and still be on New/Edit with the draft intact, so looking up a rate is not a navigation trap.
28. As the owner, I do not want that popup nested as a second system Modal under the form keyboard scroll, so Android does not crash.
29. As the owner, I want chips to use the same pill family as SMS payee suggestions (not a new chip kit), so the form looks like one product.
30. As the owner with reward conversion on, I want form chips still to be **5% / 1%** (nominal), not split by `5%*0.25` vs `5%*1.00`, so the dropdown and the chips speak the same number.
31. As the owner on Recurring templates, I accept no chips in this version, so this change stays on posted Add/Edit only.
32. As the owner on guided New, I do not want the Cashback sheet auto-opened, so the existing skip of payment mode / payee / tags / cashback stays.
33. As the owner with no matching history, I want no chips and no auto-fill, so empty history is silent.
34. As the owner, I want usage percents to be whole numbers with a tilde (`~70%`), so the chip stays short.
35. As a future agent, I want one pure suggest function that UI does not re-implement, so share math cannot drift between the form and tests.

---

## Seams (test here — one engine)

**Highest seam (the one that must exist):** a pure **cashback % suggest** function.

Input: past spends as `{ accountId, categoryId, subcategoryId | null, payeeId | null, percentBp | null }` (`null` percent = no rate / `cashback_rate_set` off), plus the form match `{ accountId, categoryId, subcategoryId | null, payeeId | null }`.

Output:

- `pills`: `{ percentBp, usageSharePct }[]` sorted by usageSharePct desc, then percentBp desc. Omit no-rate. Include stored 0%.
- `autoFillPercentBp`: the only `percentBp` when **every** matching spend has that same stored rate (no blanks in the match). Otherwise `null`.

Usage share = `round(count_of_this_% / count_of_all_matching_spends × 100)` with the same half-away-from-zero money rounding the app already uses. Denominator **includes** no-rate spends. If denominator is 0, no pills.

UI, storage, and the popup **must call this**. Do not re-sum in a screen.

**Second seam (policy, sibling of SMS payee match):** when the form shows pills, when it auto-fills, when it ignores auto-fill after None. Same idea as SMS payee: a filled field hides chips; None shows them; a “cleared this match” lock stops instant re-fill; changing the match key clears that lock.

**Not a third engine:** the popup is the existing Cashback rates **report** (matrix), scoped to this account — not a second matrix builder.

---

## Implementation Decisions

- **Layers:** Pure suggest lives in **domain** (transaction / cashback usage — not a new top-level architecture, not `features/*`). This is core form behaviour, not a discardable experiment. Storage only **lists** the past spends for the form account (or filters an existing analysis-line list). UI renders chips and the popup and applies the policy hook. `app/` stays thin.
- **No schema / no new table.** History is existing transactions (`cashback_percent_bp` + `cashback_rate_set`). Blank ≠ 0%.
- **Match key:** form **account** (the primary pot on the form) + category + subcategory + payee. Missing category → empty result. `null` sub matches only `null` sub. `null` payee matches only `null` payee.
- **Transfers excluded** from history and UI (they never store a %).
- **Nominal % only** on chips (dropdown identity). Do not key chips by reward point value.
- **Auto-fill policy (state machine):**

```
matchKey = account + category + sub + payee
pillsVisible = (cashback field is None) AND pills.length > 0
mayAutoFill = (cashback field is None) AND autoFillPercentBp != null
              AND userClearedForKey !== matchKey
              AND this is not an Edit/copy seed that already has a %

on matchKey change: userClearedForKey = null; if mayAutoFill then fill
on user None: userClearedForKey = matchKey; do not fill; show pills
on chip or dropdown pick: fill; hide pills (field no longer None)
```

- **Chip chrome:** SMS payee pills (`FilterChip` family under the field, wrap row, same pull-up gap). Rate uses the chip’s normal type; `(~70%)` is smaller muted type on the same chip. Do not invent a third chip kit. Do not use the FilterChip **count badge** for usage (that badge is a count, not `~70%`).
- **Title control:** Field label / select title grows a **leading** icon button **immediately left of** the manage gear (generic chrome — cashback is the first consumer). Icon should read as “cashback rates report” (same price-tag family the Analysis cashback rates doorway already uses). Accessibility: opens the report; gear remains “Manage cashback rates”.
- **Popup:** `CenteredOverlay` / overlay host (never a `Modal` under keyboard-aware scroll). Body = existing Cashback rates report for **this account** (Categories / Payees toggle stays). Period for the popup = **all history on that account** (same universe as suggestions). Close returns to the form; draft kept. Dismiss keyboard before open.
- **Load:** do not recompute balances. Do not invent a paint cache. A dedicated list of cashback-suggest rows for the account is enough; keep it off the UI thread’s render path (load in the form’s existing data hook / focus reload, like other options).
- **God files:** Transaction form meta / SelectField / FieldLabel — surgical props only; do not mid-file rewrite TransactionForm.
- **Docs in the last ticket:** `docs/IMPLEMENTATION.md` (form Cashback % row + master gears), `AI_LEDGER.md` (hazard: suggest engine + hide/show like payee; do not auto-fill after None), `AGENTS.md` if a hazard belongs there.

---

## Testing Decisions

Good tests assert **observable results** of the suggest function and of the hide/show/auto-fill policy — not React internals, not SQL text.

**Exhaustive (logic):** every branch of the suggest function — empty input, no category, wrong account, empty sub vs named sub, empty payee vs named payee, blank vs 0%, one rate 100% → autoFill, mixed rates, no-rate only, share rounding (7/10 → 70), sort order, transfers not in the fixture, two 5% with different point values still one 5% chip.

**Exhaustive (UI/UX at component/hook level, not device drivers):** default (no chips), chips when None, hide after pick, show after None, auto-fill when 100%, no re-auto-fill after None until match key changes, Edit with existing % not overwritten, transfer hides the field, leading report button present, overlay open/close. Keyboard/a11y labels on chip, report button, gear.

**Not exhaustive:** OverlayHost internals, SQLite engine, FilterChip framework.

**Prior art:** SMS payee match hook tests; `SmsPayeeMatchPills`; cashback rates report domain tests; `formatPercentLabel` tests; SelectField / FieldLabel gear tests; CenteredOverlay form-sheet tests.

**Track 2:** numbered owner taps on Add and Edit after implementation (last ticket).

**This machine:** Jest via `node node_modules/jest/bin/jest.js` if `npx.ps1` is blocked; typecheck via `node node_modules/typescript/bin/tsc --noEmit` or `npm.cmd run typecheck`.

---

## Out of Scope

- Recurring template Cashback % chips / auto-fill
- Auto-opening Cashback % in guided Add
- Navigating away to the Analysis tab (Option B was rejected)
- Bulk Apply cashback %
- Suggesting from **all accounts** mixed together
- Splitting chips by reward point value
- A “no rate” / blank chip
- Overwriting Edit / Copy when a % is already set
- New schema, new master, new npm dependency
- A discardable `features/*` folder for this (core form behaviour)
- Changing the Cashback rates **report** matrix math (already shipped)

---

## Further Notes

- Owner is a non-coder. Ticket reports must include a short plain-English “what to try on the phone”.
- Follow **`clean-maintainable-code`** (ledger, reuse, Before Checklist, graph rebuild after source edits) and **`comprehensive-test-coverage`** (logic + UI/UX exhaustive on Track 1; Track 2 walkthrough on the last ticket).
- Gold-standard siblings: SMS payee pills + `useSmsPayeeMatch` policy; Cashback rates report for the popup; FieldLabel gear row; `CenteredOverlay` + `selectSheetStyles.sheet`; `formatPercentLabel` for the rate text.
- The four-way match is **exact**. Do not fall back to “category only” when payee is empty — empty payee is the **no payee** bucket.
