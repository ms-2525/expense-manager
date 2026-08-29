# Budget — counted envelope, pace averages, and category drill

**Date:** 2026-08-29  
**Status:** ready-for-agent  
**Labels:** `enhancement`, `ready-for-agent`  
**Tracker:** local markdown (this folder)  
**Tickets:** `.scratch/budget-counted-pace-drill/issues/` (`01`–`03`)  
**Docs mirror:** `docs/superpowers/specs/2026-08-29-budget-counted-pace-drill.md`  
**Parent product spec:** `.scratch/budget-wayfinder/spec.md` (shipped Wayfinder)  
**CMC backlog (docs/tests only, not this work):** `.scratch/budget-cmc-audit/spec.md`  
**Source:** Owner grill 2026-08-28–29 (screenshot remaining inflated by credits; % pace; tap drill; day-sectioned list).

**Authority:** Running **code + tests** win for what the phone does today. **This spec** wins for the behaviour below. Where this file and the 2026-08-20 Wayfinder spec disagree on remaining, % matrix, tap, or Edit placement, **this file** wins.

**Seams (test at these — do not add a second money engine):**

1. **`project`** — still the only fill / leftover / remaining / % / tone engine. Counted envelope and calendar net live here.
2. **`budgetPaceRows`** — still the only pace matrix. Called from `project`. Averages and “this grain + smaller” live here.
3. **Existing Budget UI edges** — fill copy (brackets), % paint, parent ⋮, pace overlay footer, one new breakup overlay, then the existing Analysis transaction sheet in a **Budget-only** day-sectioned mode. Matching for lists stays leftover/`lineMatches*` (do not filter to counted lines).

---

## Problem Statement

On Budget, leftover **credits** (refunds / reversals) make the card look like the owner has **more** to spend than they typed. A ₹5,000 month envelope with net −₹2,654.65 showed Remaining ₹7,654.65. That is wrong: extra credit must not enlarge the envelope. A later real expense of ₹1,000 must still eat the ₹5,000.

The **%** sheet only showed **smaller** boxes, used “this week / today” spend (not an average of spend so far), hid **Day** cards from %, and painted the % in tappable blue instead of the fill-bar colours. Edit budget was buried on the transaction sheet; putting it on ⋮ was rejected — it belongs on the **%** sheet.

Tapping a parent jumped straight to a **flat, amount-sorted** list. The owner wants a **sub-category spent breakup** first (totals they can tap), then **every real posting** in that time box — including refunds that did not count toward Remaining — grouped **by day like the Transactions tab**, not a “counted-only” or amount-sorted pile.

---

## Solution

Keep leftover matching, grains, leftover inner card, and ⋮ Add/Linked. Change three user-visible behaviours:

1. **Envelope walk (all three tabs):** process matching postings **by date, then id** (no clock time). Running counted spend **never goes below 0**. Extra credit after counted hits 0 is ignored. The next expense (or income, on Income) counts in full. **Spent** on the card is that counted amount so Spent + Remaining = typed fill. If the **plain signed net** for the box is **negative and not equal to Spent**, show that net in **brackets under Spent**. **% and bar** use counted and the existing 75 / 90 / over-cap (expense/investment) and income behind / close / cleared colours — including the tappable % (no primary blue).

2. **% sheet:** this time box **plus** smaller ones (Day card = Day only). Budget = allowed average; Spent = counted so far ÷ elapsed (today included); Safe = remaining ÷ left (today included). **Edit budget** on that sheet for stored cards; leftover has no Edit. ⋮ does **not** gain Edit. Transaction-sheet Edit stays.

3. **Tap:** parent or **All other sub-categories** → sub list with each **plain net** total + **Show all transactions** or tap a sub. A **budgeted sub card** still opens the list directly. Lists are **all matching postings in the clip** (refunds included, transfers still out), newest day first, **Transactions-tab day pills** (date · weekday · that list’s day net). Analysis’s own drill sheet stays amount-sorted and ungrouped.

Ship in this chat as three tickets: envelope card → pace/Edit → breakup + day list. One agent; do not run 02 and 03 in parallel (both touch the Budget screen).

---

## User Stories

### A. Owner / envelope honesty

1. As the owner, I want Remaining never larger than the amount I typed, so leftover refunds cannot inflate my month budget.
2. As the owner, I want Spent on the card to be the same figure Remaining uses, so the two lines add up to the typed fill.
3. As the owner, I want a later expense after a credit pile to reduce Remaining, so a ₹1,000 spend after −₹2,654.65 net still uses the envelope.
4. As the owner, I want extra credit beyond cancelling spend to be ignored, so it cannot pay for the next expense.
5. As the owner, I want opening credits before any spend ignored for Remaining, so an inflow-first month does not grow the envelope.
6. As the owner, I want the same walk on Expense, Income, and Investment, so I do not keep three mental models.
7. As the owner, I want the true signed net in brackets under Spent when it is negative and not the Spent figure, so I still see the refund pile.
8. As the owner, I do not want brackets when net already equals Spent, so a normal month stays one money line.
9. As the owner, I want the % pill and fill bar to follow counted spend and the existing green / amber / red (and income) colours, so −54% blue does not appear while Remaining is the full envelope.
10. As the owner, I want leftover **All other sub-categories** to follow the same walk on its own matching lines, so a ₹0 leftover fill plus credits does not show Remaining ₹2,654.
11. As the owner, I want inactive cards unchanged (no spend, no %), so a card outside this box does not pick up counted from another box.

### B. Walk / date order

12. As the owner, I want postings ordered by **calendar date only**, so we do not invent a time field for Budget.
13. As the owner, I want two postings on the same date ordered by saved id, so the walk is stable.
14. As the owner, I want expense/investment “towards” to be the signed amount already on the line (spend +, refund −), so refunds reduce counted until 0.
15. As the owner, I want income “towards” to be the signed amount (income +, reversal −), so reversals reduce counted until 0.
16. As the owner, I want transfers still ignored, so wallet moves never fill a category envelope.
17. As the owner, I want only lines that already match leftover / parent / sub rules to enter the walk, so Fruit still does not fill Groceries leftover when Fruit has a slice.

### C. Pace / % sheet

18. As the owner, I want tapping % to explain pace, so I know a safe average for this box and smaller boxes.
19. As the owner, I want a **Month** row on a Month card (and the same for Week / Quarter / Half-year / Year), so I see this bucket, not only children.
20. As the owner, I want a **Day** card % to open with only Day, so every grain has a % popup.
21. As the owner, I want elapsed and remaining to **include today**, so 28 Aug in a 31-day August is 28 elapsed and 4 left.
22. As the owner, I want Budget column = typed fill shared across the whole box (day = fill÷days, week = fill×7÷days, month = fill÷calendar months in the clip; this-grain row = the fill itself when that grain is the card), so allowed average is honest.
23. As the owner, I want Spent column = counted so far ÷ elapsed of that grain, so it is not “what I spent this week only.”
24. As the owner, I want Safe = remaining (from counted) ÷ remaining of that grain, so I know what I can still average.
25. As the owner, I want Safe 0 when remaining is 0 or the box has already ended, so I am not told I can still spend.
26. As the owner, I want **Edit budget** on the % sheet for a stored parent or sub, so I do not hunt the transaction footer first.
27. As the owner, I do not want Edit on leftover %, so I cannot edit a derived card.
28. As the owner, I do not want Edit on the parent ⋮, so ⋮ stays Add sub-category and Linked only.
29. As the owner, I want Edit still on the transaction sheet for stored cards, so after I open the list I can still edit.
30. As the owner, I want the % label to stay tappable when a matrix exists, without turning primary blue, so progress colour is the truth.

### D. Tap / breakup / list

31. As the owner, I want tapping a **parent** to show each sub-category’s **plain net** in this box first, so I see how the category was spent before a list.
32. As the owner, I want **Show all transactions** on that breakup, so I can open every posting for the parent clip.
33. As the owner, I want tapping a sub row on that breakup to open that sub’s postings, so I can zoom in.
34. As the owner, I want tapping **All other sub-categories** to list those unbudgeted subs the same way, so leftover behaves like a category.
35. As the owner, I want tapping a **sub card that already has a budget** to skip breakup and open its list, so a named slice is one tap to the books.
36. As the owner, I want those lists to include **refunds and credits**, so I see what actually happened, not only counted spend.
37. As the owner, I want lists clipped to the **visible time box**, so August does not mix July.
38. As the owner, I want day **pills like the Transactions tab** (date, weekday, that day’s net for **this** list), so I can scan by date.
39. As the owner, I want newest day first, so the list matches the global tab habit.
40. As the owner, I do not want the date repeated on every card under a day header, so it matches the tab.
41. As the owner, I want day’s net computed from **this filtered list**, not the whole wallet, so a Groceries day net is Groceries only.
42. As the owner, I do not want Analysis hub / report drills restyled in this work, so only Budget’s list gains day groups.
43. As the owner, I want Load next to keep working on a long Budget list, so a busy month still pages.

### E. Chrome / reuse / discard

44. As a future agent, I want one `project` output for counted and raw net, so screens do not re-sum.
45. As a future agent, I want leftover matching unchanged, so Fruit / leftover tests stay the source of truth for **which** lines belong.
46. As a future agent, I want pace still produced by `project` via `budgetPaceRows`, so the matrix is not a second engine.
47. As a future agent, I want the breakup overlay to copy select-sheet pad and title, so it is not a one-off popup.
48. As a future agent, I want Show all to use the shared dashed field button, so we do not fork a second “view all.”
49. As a future agent, I want day headers to be the shared ledger day header, so Budget does not invent date pills.
50. As a future agent, I want Edit on % to be the same primary chip as today’s transaction-sheet Edit, in the overlay footer, so we do not fork a second form dock.
51. As a future agent, I want parked `wouldExceedBudgets` still unwired, so Save does not gain a warning from this spec.
52. As a future agent, I want IMPLEMENTATION and the Budget README updated in the same change set as each user-visible slice, so agents do not ship old remaining rules.
53. As a future agent, I want no Budget paint cache and no schema bump, so this stays a projection + UI change.
54. As the owner, I want the feature still discardable from `features/budget`, so host hooks do not grow a new core layer.

### F. Worked examples (acceptance narratives)

55. As the owner, with a ₹5,000 Expense month, only credits netting −₹2,654.65, I want Spent ₹0.00 of ₹5,000.00, a bracket line (−₹2,654.65), Remaining ₹5,000.00, and 0% green.
56. As the owner, after adding a ₹1,000 expense in that month, I want Spent ₹1,000.00 of ₹5,000.00, bracket (−₹1,654.65), Remaining ₹4,000.00, and 20% green.
57. As the owner, after expense ₹2,000 then refund ₹3,000 then expense ₹800, I want counted Spent ₹800 (not ₹0 from the whole-month net), so leftover refund does not fund the ₹800.
58. As the owner, on Income, income ₹5,000 then reversal ₹8,000 then income ₹2,000, I want counted ₹2,000 toward the target, with a negative net in brackets when that net is negative and differs.
59. As the owner, opening a parent with Mayank budgeted and six other subs, I want Mayank and each other sub’s **net** on the breakup, then lists that still show the refund rows.

---

## Implementation Decisions

- Discardable Budget feature only. No schema version bump. No new SQLite column. No transaction **time** on Budget lines. No new npm package. No second paint cache. No Edit on ⋮. No Analysis drill restyle.
- **Primary seam:** `project`. Matching stays leftover/`lineMatches*`. After matching lines in the clip, **sort by date then transaction id**, then walk:

```
counted = 0
rawNet = 0
for each matching line in date, then id order:
  rawNet += amountMinor
  counted = max(0, counted + amountMinor)
spentMinor = counted          // card Spent, %, bar, remaining
rawNetMinor = rawNet          // brackets only
remainingMinor = fill − counted
percent / tone from counted (existing 75/90/over-cap and income rules)
```

- Spend lines need a stable **transaction id** for same-day order (already on Analysis lines). Do not add clock time.
- Expense, investment, and income all use the same walk. Sign already on `amountMinor` is the towards/against. Transfers never enter matching.
- Brackets under Spent **only when** `rawNetMinor < 0` **and** `rawNetMinor !== spentMinor`. Copy is Settings money format inside parentheses. Muted subtext under the Spent / of fill line — not a second Remaining.
- **% paint:** always the existing tone colour helper (same as remaining / bar). Tappable when a pace matrix exists; do **not** switch to primary blue.
- **Pace:** matrix rows = **this card grain + strictly smaller** (Day → `[day]`; Week → day+week; Month → day+week+month; Quarter / half-year / year → day+week+month plus this grain). Drop “nested window raw spent.” Spent cell = counted shared across **elapsed** (today included); Safe = remaining shared across **remaining** (today included); Budget cell keeps whole-box share (this-grain row uses full fill when the row grain equals the card grain and that box is one unit, e.g. one month). Integer paise only; existing share helper. Inactive / missing clip → no rows (except Day active cards now have a Day row).
- **Edit:** % overlay footer, primary **Edit budget**, same as today’s transaction-sheet footer. Overlay `safeArea` false. Leftover: no footer. Parent ⋮ items unchanged (Add sub-category, Linked when 2+).
- **Tap:** parent and leftover → breakup overlay (select-sheet pad + title). Rows = subs that have postings or a stored slice in this clip; leftover breakup = unbudgeted subs only. Amount on each row = **plain signed net** of actual matching postings (not counted). Dashed **Show all transactions**. Then existing transaction sheet. Budgeted inner sub card → sheet only. Lists = leftover matching, **not** counted-only; sort **newest date first** (not amount-desc) for Budget. Day groups: shared `buildDaySections` + ledger day header; day totals from **this list’s** signed day deltas; omit per-card date label. Keep Load next. Render headers + cards inside the existing overlay scroll (do not nest a SectionList in the overlay scroller). Analysis hosts of the sheet stay flat amount-desc.
- Parked `wouldExceedBudgets` stays unwired. It already reads `remainingMinor` from `project`; update its tests if counted remaining changes a fixture. Do not wire Save warnings.
- Docs: user-visible slices update IMPLEMENTATION, feature README, and the ledger Budget cell in the same change set as the last ticket (or incrementally per ticket). Wayfinder spec gets a short as-built pointer to this file for remaining / % / tap.

---

## Testing Decisions

Test **external behaviour** with dummy lines at **`project`** (counted vs raw net, remaining, %, tone, leftover, income, same-day id order, extra credit then new expense). Test **`budgetPaceRows`** for this-grain + children, Day row, elapsed/remaining including today, averages from counted, Safe 0 when over or past. Test fill-copy: brackets only when raw net negative and different; remaining still “Remaining” / “Over by” from counted remaining. Test parent menu: still no Edit. Test Budget line filter: refunds present; not amount-desc for the Budget day list helper. Test breakup totals = signed net. Do not snapshot the whole Budget screen. Do not test React internals.

**Prior art:** `project.test.ts` (leftover, refund reduces spent, 75/90), `pace.test.ts`, `budgetFillCopy.test.ts`, `budgetParentMenu.test.ts`, `budgetCardLines.test.ts`, `ledgerDaySections.test.ts`.

Parked `wouldExceed` tests stay green or are updated to counted remaining — still not imported from Save.

---

## Out of Scope

Save-path over-budget warning · prorate fill on write · clock time on Budget walks · Edit on ⋮ · leftover Edit · Analysis drill day-grouping · account filter · transfer budgets · Budget paint cache · schema bump · Budget Excel/PDF/charts · merging Home / Analysis / Budget period engines · restyle of ⋮ Add/Linked · changing leftover **which-line** matching · wiring `wouldExceedBudgets`.

---

## Further Notes

Owner 5-step phone check after ticket 03:

1. Month ₹5,000 with credits netting negative → Spent ₹0, brackets, Remaining ₹5,000, % green 0 (not blue −54%).
2. Add ₹1,000 expense → Spent ₹1,000, Remaining ₹4,000, brackets still show the more-negative net.
3. Tap % → this grain + smaller; Day card opens; Edit budget on stored card; ⋮ has no Edit.
4. Tap parent → subs + totals → Show all / tap sub → refunds visible, day pills like Transactions.
5. Tap a budgeted sub card → list directly, day groups.

> Published from `/to-spec` after the 2026-08-29 Budget grill. Seams: `project` · `budgetPaceRows` · existing Budget UI edges (no second remaining engine).
