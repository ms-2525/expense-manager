# Budget / Wayfinder — locked spec

**Date:** 2026-08-20  
**Status:** ready-for-agent  
**Labels:** `enhancement`, `ready-for-agent`  
**Tracker:** local markdown (this folder)  
**Tickets:** `.scratch/budget-wayfinder/issues/` (`01`–`08`, `ready-for-agent`)  
**Docs mirror:** `docs/superpowers/specs/2026-08-20-budget-wayfinder.md`  
**Source:** Owner grilling freeze + prototype review + 2026-08-25 grill (income 90%, Settings switch warnings, editor locks)  
**Follow-on (docs/tests backlog, not a rewrite):** `.scratch/budget-cmc-audit/spec.md` — as-built tones, discard hooks, keep-separate map. **Code + tests win** if an Implementation Decision below still says expense 90% close or parent % uses leftover fill.

---

## Problem Statement

The user can record income, expense, and investment-marked expense, and can see where money went in Analysis, but there is no place to say “Groceries should be ₹15,000 this calendar month” (or this week, quarter, half-year, or financial year) and then see a fill bar of postings against that number.

They need a **wayfinder**, not a lock: set an amount for a category, optionally split it into sub-category slices, for a chosen time box, with a start date and optional end date. The same category may have more than one wayfinder (month and year, or month now and a different month amount later). Analysis is only the door. The rest of the books (Home, ledger, Save) stay as they are in this version.

When they split Groceries ₹15,000 into Fruit ₹12,000, Fruit must count **only Fruit**, and the leftover ₹3,000 must be everything else in Groceries until they add another slice. They must not have to hunt Settings, and the screens must look like the rest of the app.

They also need the work to live in a **discardable folder**, like SMS Autofill, so Budget can be deleted later without rewriting the app.

---

## Solution

A right-aligned **Budget** pill on the Analysis header (same chip family as Analysis account / type pills) opens a **new Budget page**. Analysis reports, period chips, and account chips stay as they are. Budget does not follow the Analysis window.

The Budget page has tabs **Expense · Income · Investment**, a header outline **+** (same ring as Home / Transactions / manage lists), and collapsible **sections per time box** (day / week / month / quarter / half-year / year), each with its own `< >` arrows. Each section header shows **ok / warning / red** counts of active cards, not a single total.

Each **budget card** is: category + time box + typed amount in integer minor units + start date + optional end date. The amount **repeats every box** while the card is in force. Month is a **calendar month**. Week is **Monday–Sunday**. Quarter, half-year, and year follow **Settings financial year**.

Sub-category slices live **inside** the parent group (same shape as Settings → Subcategories: outer category box, each sub its own inner card with its own bar). They copy that card’s time box and dates. Sum of slice amounts cannot exceed the parent’s typed amount.

**Residual leftover:** if Groceries is ₹15,000 and Fruit is ₹12,000, Fruit counts only Fruit. Groceries fill / % / remaining use the typed **₹15,000** (every Groceries posting in that box). Leftover **₹3,000** (unbudgeted subs + no-sub) is a last inner card **All other sub-categories (N)** — only when that parent has one or more sub slices. N is how many of that category’s sub-categories have no slice on that card. Adding Veg moves Veg spend out of leftover and shrinks leftover. A Fruit posting does **not** fill leftover on a Groceries card that already has a Fruit slice. It **does** fill a Groceries Year card that has no Fruit slice. Leftover is derived (not a stored row). Tap it for leftover postings; there is no Edit (nothing stored).

Cards show spent, remaining (or over by), integer **%**, and a fill bar, **sorted by that %**. Start and End are **separate lines**. **Linked N** sits under the parent **+**. Not-active cards stay visible with a **dashed** border, no bar, **—** for %.

**One** Add/Edit sheet is used for new category budgets, new sub slices, and edits. Header +, empty-state Add, parent-group +, and tap-card all open it.

Save paths do **not** warn in this version. A parked “would this posting go over?” helper exists unwired.

**Build order is mandatory:** persist + isolated calculation engine + dummy-data tests **first**; UI **after** those tests pass.

---

## User Stories

### Door and chrome

1. As a user, I want a **Budget** pill on the right of the Analysis header (same chip family as Analysis account / type pills — not a title-sized word, not a second Excel “Download template” kit), so I can open wayfinders without hunting Settings.
2. As a user, I want tapping Budget to open a **new page**, so Analysis reports stay as they are.
3. As a user, I want Back from Budget to return to Analysis, so I do not lose my place.
4. As a user, I want Budget to ignore Analysis period, account, and type chips, so a Groceries monthly amount does not change when Analysis is on “last 4 months.”
5. As a user, I want three top tabs **Expense · Income · Investment** (filter-chip family: expense red, income green, investment orange), so lifestyle spend, income targets, and investment outflows are not mixed.
6. As a user, I want Expense to list only non-investment expense categories, so SIP-style categories do not sit in lifestyle Groceries.
7. As a user, I want Investment to list only expense categories marked Investment, so the tab matches Analysis investment meaning.
8. As a user, I want Income to list only income categories, so salary targets are not spend caps.
9. As a user, I want the default tab to be **Expense**, so the first open matches everyday spend.
10. As a user, I do not want a Transfer tab or transfer budgets, so internal moves never look like spend.
11. As a user, I want one **Add** control: the circular outline **+** in the Budget header (same ring as Home, Transactions, Recurring, and Settings manage lists), so I am not hunting a second Add in the body or inside every section.
12. As a user, I want the empty-state **Add budget** chip, if shown, to open that **same** editor, so empty and lived-in screens do not grow two Add implementations.
13. As a user, I do not want a full-width Add button in the Budget body when cards already exist, so the page matches other manage screens.

### Adding a budget

14. As a user, I want Add to offer only categories for the **current tab**, so I cannot put salary on the Expense tab.
15. As a user, I want to choose a time box: Day, Week, Month, Quarter, Half-year, Year, so I can set Groceries per month and also per financial year.
16. As a user, I want to type an amount with the same amount control as the rest of the app, so rupees and paise stay in integer minor units.
17. As a user, I want a **required start date**, so I know when the repeating amount begins.
18. As a user, I want an **optional end date**, so a rule can run forever or stop on a date I choose.
19. As a user, I want Add to default start to the **first day of the current box** for the time box I picked (Month → 1st of this calendar month; Week → this Monday; Day → today; Year / quarter / half-year → that FY box start), so I rarely type a date.
20. As a user, I want Add to default end to **blank** (no end), so a normal monthly Groceries card keeps going until I stop it.
21. As a user, I want save of Add to fail with a clear notice if end is before start, so I can fix the dates.
22. As a user, I want save of Add to fail if the amount is not a positive money amount, so a zero card is not a wayfinder.

### Time boxes and arrows

23. As a user, I want the page grouped into **collapsible sections** by time box, so all Month cards sit together.
24. As a user, I want each section header to show **three counts** of active cards in that box (parents **and** inner subs): **ok** (under-target / income cleared, blue), **warning** (close / 90%, amber), **red** (over, or income behind) — not a single total. Inactive (dashed) cards are omitted from the three counts.
25. As a user, I want each section to have its own period label and `< >` arrows, so I can look at July months without moving the Year section.
26. As a user, I want each section to default to the **current** box (this calendar month, this week, this FY, …), so first open is useful.
27. As a user, I want **Month** to mean the calendar month only (August is 1–31 Aug), so it does not follow financial year.
28. As a user, I want **Week** to mean Monday–Sunday, so it matches Analysis weeks.
29. As a user, I want **Quarter, Half-year, and Year** to follow Settings **financial year** (default April), so Year is FY, not January–December.
30. As a user, I want half-year 1 to be the first six months of that FY (April–September if FY starts April), so H1/H2 are not calendar halves.
31. As a user, I want stepping a Month section to a past calendar month to show that month’s fill on every Month card that is in force then, so I can review last month.

### Repeating amount, start, end, partial boxes

32. As a user, I want Groceries Month ₹15,000 from 1 Apr 2026 to 31 Mar 2027 to mean **₹15,000 every calendar month** in that span, so I do not type twelve cards.
33. As a user, I want a card with no end date to keep repeating forever, so I do not have to renew it each year.
34. As a user, I want start and end kept **exactly** as typed (no snap to the 1st), so a mid-month start is honest.
35. As a user, I want the **first** box of a card to count only postings **on or after start**, against the **full** fill amount (not prorated), so a 15 Aug start still has a ₹15,000 August leftover filled only by 15–31 Aug.
36. As a user, I want the **last** box of a card to count only postings **on or before end**, against the **full** fill amount, so a 15 Mar end still has a ₹15,000 March leftover filled only by 1–15 Mar.
37. As a user, I want middle boxes to use the full time box (whole calendar month, whole FY, …), so only the edges are partial.

### Several cards for one category

38. As a user, I want Groceries Month and Groceries Year at the same time, so I can wayfind the month and the year.
39. As a user, I want two Groceries Month cards with **non-overlapping** dates (₹15,000 Apr–Jun, ₹20,000 from 1 Jul), so I can raise the monthly number later.
40. As a user, I want overlapping same-category + same-time-box ranges to **fail save** with a notice, so spend is never counted against two Month Groceries amounts for the same day.
41. As a user, I want 30 Jun then 1 Jul to be allowed, so I can change the amount on a month boundary.
42. As a user, I want the same calendar day on both an end and a start to count as overlap, so a day is never owned by two Month cards.
43. As a user, when I try to add a second Groceries Month while the first has **no end** (runs forever), I want an **error** and **no automatic end date written**, so I decide the end myself and then add the second card.
44. As a user, I want a **Linked N** chip when a category has two or more cards, so I can see every Groceries wayfinder in one place.
45. As a user, I want that chip **under** the parent group **+** ring (not beside the title), so the + stays the first trailing action like Settings → Subcategories.
46. As a user, I want linked to open a **sheet** (not a nested phone dialog under a keyboard list), so the app does not crash on Android.
47. As a user, I want each linked row to follow **that time box’s section arrows**, so July on Month and the Year section’s FY are both visible.
48. As a user, I want a linked row whose dates do not cover the visible box to show **not active** (muted, **dashed** border, no bar, **—** for %), so I still see the card exists.

### Cards, bars, percent, sort

49. As a user, I want each budget to be a **card** with spent, remaining (or over by), an integer **%**, and a fill bar, so I can scan progress.
50. As a user, I want **Start** and **End** on **separate lines** on every card (Settings date format; End = “No end” when blank), so the range is readable.
51. As a user, I want expense/investment fill **under 75%** to be **green**, so on-track spend is calm.
52. As a user, I want fill at **75% through 90%** (integer % on the card) to be **amber**, so I see I am close.
53. As a user, I want fill **after 90%** to be **red**. Remaining stays Remaining until spend is over the amount; then remaining is over by ₹X, bar full, and the bar / % use a **darker red** (`accentRed`) than the 91–100% red.
54. As a user, I want **Income** bars flipped (target, not cap), still using the **90% integer rule**: `spent >= fill` = **cleared** (green); `spent * 10 >= fill * 9` but still under = **close** (amber); else **behind** (red). Example: Salary ₹80,000 → ₹20,000 red, ₹75,000 amber, ₹80,000+ green. Section **ok / warning / red** counts still mean those three tones (income cleared counts as **ok** even though the bar is green).
55. As a user, I want an integer **%** on every category and sub-category card (`floor(spent × 100 / fill amount)`, may exceed 100 when over), so I can compare envelopes without doing the division myself. Inactive cards show **—**, not 0%.
56. As a user, I want cards in a section **sorted by that %**: Expense and Investment **highest first** (most used / most over at the top); Income **lowest first** (furthest behind at the top). Tie-break: name A→Z. Inactive cards after active ones. Named sub cards sort **inside** their parent the same way. The leftover **All other sub-categories** card is always **last**.
57. As a user, when I arrow to a box **outside** a card’s start–end, I want the card **still visible**, muted, **dotted/dashed border**, **no bar**, **—** for %, and still tappable, so I can edit dates without hunting Add. Do **not** use opacity-only grey on a solid border.
58. As a user, I want empty sections to stay available (collapsed is fine) so I can still understand the time boxes exist.

### Residual leftover (category vs sub)

59. As a user, when Groceries has **no sub slices**, I want spent on that Groceries card to include **every Groceries posting in that box from all accounts** (Fruit, Veg, and no sub), so the parent is the whole envelope until I split it. There is **no** leftover inner card until I add a sub slice.
60. As a user, when Groceries is ₹15,000 and Fruit is ₹12,000, I want the Groceries **fill / % / remaining** to use the typed **₹15,000** (all Groceries postings), and a last inner card **All other sub-categories (N)** to use leftover **₹3,000** (typed parent minus sum of slices on **that** card), so 12k is only Fruit and 3k is all other Groceries until I add another slice. N is how many Groceries sub-categories have no slice on that card.
61. As a user, I want leftover spent to count **only** Groceries postings that are **not** already owned by a slice on that card (no sub, plus any sub that has no slice yet).
62. As a user, I want a Fruit card to count only Fruit postings in that box, so the slice is honest.
63. As a user, I want a Fruit posting to fill every matching **Fruit** card, and to fill leftover on a **Groceries** card **only when that Groceries card has no Fruit slice**. Month with Fruit + Year without Fruit: Fruit spend moves Month Fruit, Month Groceries (envelope), and Year Groceries, not Month leftover.
64. As a user, I want leftover fill shown on that last inner card (`of` leftover amount). The parent **of** line is the typed ₹15,000. Do **not** use an Unallocated caption on the parent.
65. As a user, I want refunds (negative expense) to **reduce** spent on the card they match, so a Fruit return gives Fruit room back and an unallocated return gives leftover room back.
66. As a user, I want transfers to never fill a budget, so moving money between my accounts is not spend.
67. As a user, I want every Budget amount I type or see (card spent/remaining, Add/Edit, leftover in an error) to use **Settings → amount format** and my currency symbol, same as Home: **Indian (lakhs)** `12,34,567.89`, **USA / International** `1,234,567.89`, or **No comma separator** `1234567.89`. All three still show two decimal places. Changing that setting must change Budget on the next paint — the saved number does not change.
68. As a user, I want every **visible date** on Budget (card start/end, section range under the arrows, linked rows, notices) to use **Settings → Date & time format** (`DD-MM-YYYY` / `DD-MMM-YYYY` / `YYYY-MM-DD` / `MM-DD-YYYY`). Storage stays ISO. Grain nicknames (Aug 26, Q1, H1, This week) may stay short labels.

### Sub-categories

69. As a user, I want a **+** ring on the **parent group card** (same 36px primary-soft ring as Settings → Subcategories), so I set Fruit from Groceries Month, not from a global list with its own dates. That + opens the **same** Add/Edit sheet with the parent locked.
70. As a user, I cannot add a Fruit budget until a Groceries card exists, so a slice always has a parent envelope.
71. As a user, I want Fruit to **copy** that card’s time box. Start and end stay **inside** that card’s dates (calendar limited). Fruit may be **tighter**. If Groceries has **no end**, Fruit may have an end or stay blank. If Groceries has an end, Fruit cannot run past it (blank Fruit end means the Groceries end).
72. As a user, I do not want Fruit·Month to auto-create Fruit·Year, so yearly slices are a conscious choice on the Year card.
73. As a user, I want the **sum of all sub amounts on that parent card** to be **≤ the parent typed amount**, so Groceries ₹15,000 cannot hold Fruit ₹20,000.
74. As a user, I want Fruit ₹2,000 then Veg ₹13,000 to save (2+13=15), so I can allocate the whole envelope.
75. As a user, I want Veg ₹14,000 after Fruit ₹2,000 to fail, with a notice of how much is left under Groceries, so I know the max I may type.
76. As a user, I want lowering Groceries below the sum of its slices to **fail** until I reduce or delete the slices, so Fruit is never silently cut.
77. As a user, I want a sub **without** its own slice (Vegetables, Dairy, or Groceries with no sub) to fill the parent **leftover**, so I do not have to budget every slice.
78. As a user, when I add a Veg slice, I want Veg spend to **leave** the leftover and fill Veg only, and I want leftover amount to become parent minus Fruit minus Veg.
79. As a user, if I give Fruit the **whole** Groceries amount (leftover ₹0), I want Vegetables and no-sub spend to show as **over** on the leftover inner card (not as extra room on leftover ₹0). The Groceries parent still uses typed ₹15,000. Other subs still do **not** fill the Fruit card.
80. As a user, if I have two Groceries Month cards (Apr–Jun and Jul–), I want Fruit on the July card to stay **inside July’s** dates, cap against **July’s** amount, and reserve Fruit only on **July**, so the two envelopes stay separate.
81. As a user, I want each sub-category to have its **own fill bar** (same tones as the parent), so Fruit progress is not a text-only row.
82. As a user, I want sub-category budgets drawn as **inner cards inside the parent group** (Settings → Subcategories: outer category box, each sub its own card), so the hierarchy matches the rest of the app.
83. As a user, when I delete a Fruit slice, I want Fruit spend to return to Groceries leftover, so leftover grows again.

### Edit and delete a card

84. As a user, I want **one** Add/Edit sheet for category create, sub create, and edit, so the app does not grow three lookalike forms. Header +, empty-state Add, parent-group +, and tap-card all open that sheet. On **edit**, **grain and category are locked** (to budget Dining, delete Groceries and Add). Amount, start, and end stay editable. On a **sub**, parent and grain stay locked; dates stay editable **inside** the parent window.
85. As a user, I want to tap a card (parent or inner sub card) to open that editor, so I change amount, start, or end, or delete **that** card, without an Edit button on the card.
86. As a user, I want Delete on that editor (danger action) to **confirm first** with the existing warning dialog. Parent delete copy must say sub slices will go too. Destroy is not a second kit on the card face, and is not silent.
87. As a user, I want deleting Groceries·Month to leave Groceries·Year in place, so linked cards are independent.
88. As a user, I want deleting a parent card to delete its sub cards, so Fruit cannot orphan.
89. As a user, I want overlap checks to run again when I edit dates, so I cannot create a forever overlap by clearing an end date.
89a. As a user, if I typed in the editor and tap Back / Cancel / dismiss, I want **Keep editing / Discard** (same unsaved-leave dialog as Add transaction), so a typed amount is not lost.

### Settings masters

90. As a user, when I delete a **category** in Settings, I want those budget cards (and their sub cards) to **disappear**, so Budget does not show a dead name.
91. As a user, I want that category’s postings to keep the existing Settings behaviour (**move to Others**), so the books do not lose spend.
92. As a user, when I delete a **sub-category** in Settings, I want only that sub’s budget cards to disappear, so Groceries remains and leftover on Groceries grows by that slice.
93. As a user, I want those postings to keep the existing behaviour (**sub cleared, still on the parent category**), so Fruit spend stays on Groceries and then fills leftover.
94. As a user, when I **rename** a category or sub, I want Budget cards to show the **new name**, so I do not re-add the budget.
94a. As a user, when I turn **Investment** on or off for a category that already has budget cards, I want Settings to **warn first**, then keep those cards. They **move tab** on the next Budget paint (Expense ↔ Investment). Kind is not stored on the budget — it is joined live, like rename. No warning if that category has no budgets.
94b. As a user, when I switch Categories **Global ↔ per-account**, I want Settings to **warn first** that existing budgets will be **removed**, then **delete every budget row** (ids would otherwise dangle). I add budgets again after the switch. Do **not** duplicate one Groceries card per account. Do **not** block the Settings switch.

### What Save does not do (this version)

95. As a user, I can still save a transaction when a budget is over, so Budget is a wayfinder, not a lock.
96. As a user, I do **not** want a warning popup on Add, Edit, SMS save, recurring Accept, or Excel import in this version, so Budget stays off the Save path.
97. As a future user, I want the “would this posting go over?” rule to already exist in the Budget folder (unused), so later it can warn on **every write**, using the **transaction date**, if any matching parent leftover or sub **would be** over after the save, with Keep editing / Save anyway, and no income warning. Matching uses the residual rule (Fruit hits the Fruit slice, not Month leftover, when Month has Fruit).

### Discard and backup

98. As a user, I want Budget saved with **full backup / restore**, so a reinstall does not drop my amounts.
99. As a maintainer, I want almost all Budget code in one discardable feature folder, with a README listing the few host hooks, so I can delete the feature later.
100. As a maintainer, I want those hooks to be only: Analysis title pill, schema/migration, wipe, category/sub delete, full backup columns, master-scope conversion (delete budget rows), and Settings Investment-toggle confirm when budgets exist.

---

## Implementation Decisions

### Architecture

- Treat Budget as a **discardable feature** in the same shape as SMS Autofill: own domain, storage, UI, README with integration points.
- **Do not** put parse rules or fill math in Analysis cards, transaction form, or a second paint cache.
- **Do not** follow Analysis window state. Budget sections own their grain + offset.
- Domain must not import storage, UI, app, or React. Storage must not import UI.
- Reuse existing app chrome: ISO dates + display formatter; integer minor units + amount formatter; category kind + investment flag; warning/notice dialogs; amount/date fields; overlay host (never nest a phone Modal under keyboard scroll); in-screen header right slot; Analysis scope-chip geometry for the door pill; header outline-plus ring for Add; filter chips for Expense / Income / Investment; Subcategories group-card layout for parent + inner subs; dashed field border for not-active; shared empty state.
- Spent is computed from existing transactions at read time. **Do not** invent a Budget paint cache. Transaction writes already invalidate paints; Budget just reloads.

### Guardrails (do not “simplify”)

**Integer minor units only — no floats (storage/math vs Settings display)**

These are **two layers**. Do not mix them.

1. **Books (engine, SQLite, sub cap, remaining, 90% close):** always integer **minor units** (paise). Reuse the money domain. Never IEEE float rupees, never `/ 100` for a comparison, never `toFixed` in the engine.
   - Sub cap: `sum(subAmountMinor) <= parentAmountMinor` as integers.
   - Parent leftover / fill: `fillAmountMinor = parentAmountMinor − sum(slice amounts on that card)`.
   - Remaining: `fillAmountMinor − spentMinor` (integer subtract; negative means over).
   - Close (≥90%, not over): `spentMinor * 10 >= fillAmountMinor * 9` and `spentMinor <= fillAmountMinor`. Do **not** use `spent / amount >= 0.9`.
   - On-screen **%**: when active and `fillAmountMinor > 0`, `floor(spentMinor * 100 / fillAmountMinor)` (integer; may be `> 100`). Leftover `0` with other spend → over, bar full, do not divide by zero. Inactive → no %. Do **not** `spent / amount * 100` in IEEE float.
   - Stored parent amount stays the number the user typed. Leftover is derived at project time.
   - Write schema: integer minor units.
2. **What the user types and sees:** the profile **amount display format** + currency symbol, same as Home and Analysis.
   - Settings presets: Indian (lakhs commas), USA / International (western commas), no comma separators (storage key `integer`). **All three still use 2 decimal places.** The key `integer` is **not** “whole rupees only.”
   - Engine never branches on that preset. UI formats at the edge.

Do not invent a Budget-only formatter.

**Half-year keys off Settings FY start month only**

- H1 = FY months 0–5, H2 = FY months 6–11, measured from FY start month. If FY starts April: **H1 = Apr–Sep**, **H2 = Oct–Mar**. Never calendar Jan–Jun / Jul–Dec.
- Offset 0 = the FY half that **contains today**. Offset 1 = the previous FY half (may be H2 of the previous FY). Example: FY starts April, today 20 Aug 2026 → current H1 = 1 Apr 2026–30 Sep 2026; previous = 1 Oct 2025–31 Mar 2026.
- Tests must include a **non-April** FY start (e.g. July) so H1/H2 cannot silently be calendar halves.

### Build order (mandatory)

1. Schema + feature storage create statements + write schemas.
2. **Isolated calculation engine** (pure) + write assertions (pure).
3. Tests with **dummy data** on that engine (no UI).
4. Thin storage CRUD that calls those assertions.
5. Category/sub delete + wipe + full backup hooks.
6. UI last: Budget page, cards, sections, one Add/Edit sheet, linked sheet, Analysis pill.

### Test seam (one primary seam)

Prefer **one** high seam: a pure function that **projects** budget cards for a visible box.

Inputs:

- Budget definitions (id, category id, optional sub id, optional parent budget id, grain, typed amount minor, start ISO, end ISO or open).
- Transaction lines already shaped for reporting (date, type, amount minor, category id, sub id, investment flag). Reuse the existing Analysis line shape if it already carries those fields; do not invent a second line type unless a field is missing.
- Visible window: grain + start ISO + end ISO.
- Financial-year start month.

Outputs per definition:

- `active` | `not_active`
- `spentMinor` (net; refunds reduce). Parent spent **excludes** lines whose sub has a slice on **this** parent card.
- `fillAmountMinor` (parent leftover, or sub amount)
- `totalAmountMinor` (typed amount; parent caption uses this)
- `remainingMinor` (`fillAmountMinor − spent`; negative means over)
- `percent` integer or `null` when not active
- bar tone: `under` | `close` | `over` for expense/investment; income uses `behind` | `close` | `cleared` (same 90% integer split: `spent >= fill` → cleared; `spent * 10 >= fill * 9` and still under → close; else behind)
- clip window actually used (intersection of visible box with start/end)

A pure **sort helper** next to project (not a second engine) orders parents, and kids inside a parent, by percent: expense/investment descending, income ascending; `null` last; name A→Z tie-break.

A second pure function **asserts writes** (called by storage, testable without SQLite):

- amount > 0
- end ≥ start when end is set
- parent exists when sub is set; sub grain/dates match parent
- sum of sibling sub amounts ≤ parent typed amount (**integer** minor units)
- lowering parent below that sum fails
- same category + same grain + overlapping inclusive dates fails (missing end = open)
- open-ended card blocks a second same category+grain card; **does not** auto-write an end

Parked (implemented, **not wired** to Save): `wouldExceedBudgets` on a candidate posting + current definitions + lines, using the **posting date** and the **residual match rule**. Unit-test it; do not call it from Add/Edit/SMS/recurring/Excel in this spec.

### Residual matching (from the throwaway prototype)

This is the locked engine rule. Typed parent amount is stored; leftover is derived.

```
fillAmount(parent) = parent.typedAmount − sum(slices on THAT parent)

parent line matches when:
  category / kind match
  AND line.subcategory is NOT a slice on THIS parent
  (no-sub lines always match the parent leftover)

sub line matches when:
  category / kind match AND line.subcategory = that slice

Fruit on Month does not reserve Fruit on Year.
Leftover 0 + leftover spend → over (do not divide by zero).
```

### Time-box math

- Day / week / month / quarter / year bounds should match Analysis grain bounds (week starts Monday; quarter and year use FY start month).
- **Half-year is new:** H1 = FY months 0–5, H2 = FY months 6–11 from Settings FY start month. Do not reuse a calendar Jan–Jun half.
- Visible section window is **one** box (not last-N). Arrows change offset only.

### Spend matching

- Parent card, Expense tab: expense lines, that category, not investment-marked.
- Parent card, Investment tab: expense lines, that category, investment-marked.
- Parent card, Income tab: income lines, that category.
- Sub card: same as parent tab, plus subcategory match.
- Parent residual: drop any line whose subcategory equals a slice on **this parent card**. Keep no-sub lines and lines for subs that have no slice yet.
- Include all accounts. Exclude transfers.
- Expense amount is form-signed (spend positive, refund negative). Sum is net spent. Income sum is net received.

### Persistence

- One table for budget cards (parent rows and sub rows). Amount integer minor units. Dates ISO. End nullable.
- Bump schema version with additive create-if-not-exists (same style as other additive feature tables). Hard CHECK changes still follow the schema comments (may need a dev wipe).
- Validate at the write boundary.
- Wipe local data must drop the table.
- Full backup must round-trip the table (same pattern as SMS Autofill tables).
- On category delete, delete budget rows for that category and its subs **inside the existing delete write**.
- On sub-category delete, delete budget rows for that sub id **inside the existing delete write**.
- Master-scope conversion (category family Global ↔ Account-wise): **delete every budget row** for that user **inside the existing conversion write**. Warn first in Settings (count of budgets). Do not re-point or duplicate cards per account.
- Investment flag is **not** stored on budget rows. Cards follow the live category flag (tab filter). Settings warns before flipping the flag if any budget rows exist for that category; then save as today.
- Names are not stored; paint always joins live category/sub names (rename just works).

### UI (after engine tests)

- Analysis tab header: title Analysis, right = **Budget** pill matching Analysis scope chips (pill, 1.5 primary border, soft well, small medium label). Not title-sized text. Not Excel’s Download-template chip.
- Budget drill-in: back ring (no eyebrow) + title Budget + right = outline **+**. **No** full-width Add button in the body when cards exist.
- Tabs: filter chips Expense / Income / Investment (money-flow / investment orange tones).
- **One** editor overlay (create category, create sub, edit either). Header +, empty-state Add, parent-group +, and tap card all open it. Edit locks grain + category. Dirty dismiss = `UnsavedChangesDialog` / `useUnsavedLeaveGuard`. Delete confirms via `WarningDialog` then destroys.
- Parent+subs: copy Subcategories group card — outer category box, each sub its own inner card with the **same fill row** (emoji, name, %, spent/of leftover, remain, bar, Start/End lines). Do not invent a text-only sub list.
- Parent leftover caption: **Other · Unallocated of {typed amount}** when leftover ≠ typed amount.
- **Linked N** under the group +.
- Section headers: three tone pills (ok / warning / red), not a total.
- Not-active: dashed 1.5 strong-stroke border, muted type, no bar, % = —. Still tappable.
- Dates: Settings date display format. Amounts: Settings amount display format.
- Thin route only; screen body lives in the feature UI folder.
- Linked = overlay sheet, existing field components, existing stacked action chips.
- Error notices = existing warning/notice dialogs, not system alerts.
- No account chip. No Save warning.

**DRY:** one editor, one fill-row used for parent header and inner sub card, one `project` + one `assertWrite`. Do not fork Add vs Edit screens or a separate Sub-categories form.

### Host touchpoints (README must list)

1. Analysis title pill + thin Budget route.
2. Schema version + create statements import.
3. Database migrate ensure.
4. Wipe table list.
5. Category delete + sub-category delete.
6. Full backup table columns / restore order.
7. Master-scope conversion: delete all budget rows + Settings warning.
8. Settings Investment toggle: warning when that category has budgets (then save; cards move tab).
9. As-built inventory + AI ledger feature row when it ships.

Reuse (do not fork): `listAnalysisLines` for spend lines; `useNoticeDialog`; `WarningDialog` + `confirmPaint` (no solid `filled` CTAs); `UnsavedChangesDialog` / `useUnsavedLeaveGuard`; `SheetEnterShell` + `useEnterTransitionReady` if Budget is a stack sheet; `useSoftRefreshLoading` on re-focus; `KeyboardAwareScroll` descendant-only.

---

## Testing Decisions

**Good tests** assert **external behaviour** of the engine and write assertions: given definitions + dummy lines + a window, spent / remaining / tone / active / leftover fill. Given a write payload + existing cards, save allowed or coded failure. Do not test React layout, SQLite internals, or private helpers.

**Primary module under test:** the Budget domain engine (project + assert + parked would-exceed + sort helper). Dummy data only; no device.

**Must cover:**

- Month calendar vs Year FY vs Week Monday.
- Half-year FY halves for **April and a non-April** FY start; offset 0 = half containing today.
- Sub cap, leftover fill, remaining, and 90% close use integer minor units only (paise equality; no `/ 100`). Close tone uses `spent * 10 >= fill * 9`, not float division.
- Repeating amount across months.
- Partial first/last box, full middle box, **not prorated**.
- Open-ended overlap **error**, no auto end.
- Adjacent 30 Jun / 1 Jul allowed; same-day overlap fails.
- Parent with **no** slices: spent = all category postings against typed amount.
- Groceries ₹15,000 + Fruit ₹12,000: leftover fill = ₹3,000; leftover spent = Veg + no-sub only; Fruit spent = Fruit only.
- Adding a Veg slice moves Veg spend out of leftover and shrinks leftover.
- Leftover ₹0 + other spend → parent over; do not divide by zero.
- One Fruit posting fills Fruit Month; does **not** fill Groceries Month leftover if Month has a Fruit slice; **does** fill Groceries Year if Year has no Fruit slice.
- Deleting the Fruit slice returns Fruit spend to leftover.
- Fruit ₹20,000 vs Groceries ₹15,000 fails; leftover max in the failure.
- Sum of slices = parent allowed; over sum fails.
- Lower parent below slice sum fails.
- Refund reduces spent on the matching card.
- Transfer ignored.
- Income tones: behind (red, under 90%) / close (amber, ≥90% and still under) / cleared (green, at or over). Same `spent * 10 >= fill * 9` as expense.
- Outside range → not_active, spent 0, percent null.
- Percent = `floor(spent * 100 / fillAmount)` integer; parent fillAmount is leftover; overshoot > 100; inactive null.
- Sort helper: expense highest % first; income lowest % first; inactive last.
- wouldExceed uses **transaction date** and residual matching, not today (even though unwired).

**Prior art:** Analysis aggregation tests (grains, FY, dummy lines); credit-card status domain tests (pure engine); SMS Autofill domain tests (discardable feature); masters storage tests (delete reassign). Feature tests live under the feature folder.

**Later (UI phase, not engine phase):** thin tests that the overlap/sub-cap errors map to notice copy are optional. Do not block engine on screenshots.

---

## Out of Scope

- Warning or block on Add Transaction, Edit, SMS Helper save, recurring Accept, Excel import (parked; engine helper only).
- Account filter on Budget.
- Following Analysis last-N / custom range / type chip.
- Prorating the amount for a partial first/last box.
- Auto-ending an open-ended card when a later card is added.
- Copying a sub limit onto every parent time box.
- Independent sub dates or sub time box different from the parent card.
- A Fruit-only budget with **no** parent Groceries card.
- Transfer budgets.
- Calendar-year Year/Quarter/Half (FY from Settings only, except Month which is calendar).
- Rollover of unused amount into the next box.
- Charts, PDF, Excel export of budgets.
- A second global state library or a Budget paint cache.
- Restyling Analysis reports.
- Freemium paywall for Budget.
- Copying throwaway prototype HTML into the Expo app.

---

## Further Notes

- PRD listed budgets as not Phase A. This spec is an owner pull-forward, discardable like SMS Autofill.
- User-visible ship requires the as-built inventory updated in the same change set. AI ledger gets a short feature row + hook list.
- Owner is a non-coder: notices must name the category and the max leftover rupees, not “constraint violation.”
- Suggested engine error codes (map to copy in UI later): `overlap_open_ended`, `overlap_range`, `end_before_start`, `amount_not_positive`, `sub_without_parent`, `sub_sum_exceeds_parent`, `parent_below_sub_sum`.
- Throwaway prototype at `prototype/budget-wayfinder/` is flow + chrome lock only. Do not copy it into production.
- If this spec and running code disagree after implementation, **code wins for what ships**; this spec wins for what was asked until the inventory is updated.

---

## Comments

> Re-published from `/to-spec` after prototype review. Residual leftover is now locked: Groceries ₹15,000 + Fruit ₹12,000 → Fruit-only 12k, leftover 3k for everything else until another slice is added.
>
> Seams unchanged: one pure **project** function + one pure **write-assert** function + parked **wouldExceed** (residual matching). Sort helper sits next to project. UI after dummy-data tests pass.
>
> Chrome lock: Analysis Budget **pill**, header outline **+**, one Add/Edit sheet, Subcategories group cards, Start/End on two lines, Linked N under +, section ok/warning/red counts, dashed not-active, Settings date + amount formats.
>
> Grill lock 2026-08-25: Income 90% flipped (far red / close amber / hit green). Investment switch warns then moves tab. Master-scope warns then **deletes all** budget rows (no re-point). Edit locks category+grain. Dirty editor Keep/Discard. Delete confirms. Tickets 01–08 must name ledger hooks.
>
> Guardrails: integer minor units only; parent % / remaining / 90% close use leftover fill amount; half-year strictly from Settings FY start month; Settings key `integer` means no grouping commas, still 2 decimals.
