# Budget / Wayfinder — clean-maintainable-code audit backlog

**Date:** 2026-08-26  
**Status:** ready-for-agent  
**Labels:** `maintenance`, `documentation`, `ready-for-agent`  
**Tracker:** local markdown (this folder)  
**Tickets:** `.scratch/budget-cmc-audit/issues/` (`01`–`04`)  
**Docs mirror:** `docs/superpowers/specs/2026-08-26-budget-cmc-audit.md`  
**Parent product spec:** `.scratch/budget-wayfinder/spec.md` (shipped Wayfinder)  
**Source:** Read-only `/clean-maintainable-code` audit of the whole Budget feature (2026-08-26). No product rewrite. Owner will pick tickets later.

**Authority:** Running **code + tests** win for what the phone does today. This spec wins for **what to document and what not to “clean up.”** Where this file and the 2026-08-20 Wayfinder spec disagree on chrome or spend tones, **this file + tests** win — the older Implementation Decisions are sediment.

---

## Problem Statement

Budget already works on the phone. A full clean-maintainable-code audit found **no money, leftover, overlay, or layering bug that must be fixed before the next Budget change**.

The owner is a non-coder. Future work is done by **new AI sessions** that have not seen this chat. Those agents can still:

- treat Budget as “not built” because an old IMPLEMENTATION line says “no charts/budgets”
- “correct” expense bars to 90% close because the 2026-08-20 spec Implementation Decisions still say that, even though user stories, code, and tests use 75 / 90 / over-cap
- merge Budget time boxes into Home or Analysis period engines because the near-duplicate audit predates Budget
- discard the feature and leave a dead tab slot or tab colour
- grow the Budget screen until a mid-file edit breaks the Categories X or Linked scroll filter
- start a tidy rewrite that stores leftover, prorates fill, or puts Add/Linked back on the card

The owner needs **one locked backlog** of every audit finding, including the things that must **stay as they are**, so they can plan small tickets later instead of asking an agent to “clean Budget.”

---

## Solution

Publish this spec and four tickets. **Do not start a Budget rewrite.** Product behaviour on the phone stays as shipped unless a later owner request says otherwise.

Work is split so the owner can pick later:

1. **Docs freeze** — make as-built truth impossible to miss (IMPLEMENTATION, Wayfinder spec sediment, discard list, keep-separate map, agent hazards).
2. **Host-hook tests** — lock every real splice point the way bill tracker does.
3. **Filter wiring tests** — extract the two Budget-screen-only rules (Categories X, Linked adds a hidden category) into the existing category-filter helper and test them.
4. **Agent map** — name the large Budget screen as a careful-edit file; shorten the ledger Budget cell; do **not** split the screen in that ticket.

Opportunistic copies (period-field well, `%` well vs Budget pill, pace grid vs Analysis matrix, FY-start-year formula) stay **catalogued**. Fold them only when already editing that file for a real request. They are not a cleanup session.

---

## User Stories

### A. Owner planning (why this spec exists)

1. As the owner, I want every audit finding written down in one place, so I can plan fixes later without repeating the audit.
2. As the owner, I want findings labelled **do now (docs/tests) / later (when already in the file) / never (do not “clean”)**, so an agent does not treat the whole list as one rewrite.
3. As the owner, I want this backlog to say Budget **already ships**, so nobody rebuilds Wayfinder from the 2026-08-20 tickets.
4. As the owner, I want tickets I can start one at a time, so a future session does not “finish the audit” by touching every Budget file.
5. As the owner, I want a 5-step check I can do on the phone after a ticket, so I know leftover, colours, and the Categories filter still work.
6. As a future AI agent, I want a parent spec that says **code wins** over older Wayfinder Implementation Decisions, so I do not regress spend bars.
7. As a future AI agent, I want the discard recipe to list every host splice, so deleting Budget does not leave a dead tab.
8. As a future AI agent, I want a keep-separate map for Budget vs Home vs Analysis dates, so I do not merge period engines.
9. As a future AI agent, I want leftover matching named as one rule, so I do not invent a second leftover engine in a card.
10. As a future AI agent, I want parked over-budget warning to stay unwired, so I do not add a Save popup “while cleaning.”

### B. Locks — product behaviour must not change in this backlog

11. As a Budget user, I want Groceries ₹15,000 with a Fruit ₹12,000 slice to still show ₹15,000 on Groceries, so the parent is the typed amount.
12. As a Budget user, I want leftover ₹3,000 on a last inner card **All other sub-categories (N)**, so unbudgeted subs stay visible without a stored leftover row.
13. As a Budget user, I want leftover to stay derived (no Edit), so I cannot “save” a card that does not exist in the database.
14. As a Budget user, I want expense/investment fill **under 75%** green, **75–90%** amber, **after 90%** red, and **over the amount** darker red, so on-track spend stays calm.
15. As a Budget user, I want Income bars flipped at the **90%** integer rule (far red, close amber, hit/over green), so a salary target is not painted like a spend cap.
16. As a Budget user, I want a partial first or last box to use the **full typed amount**, so the app never prorates stored fill.
17. As a Budget user, I want day / week / month / year boxes to keep matching Analysis grain bounds, so a Budget month is still a calendar month.
18. As a Budget user, I want quarter and half-year to follow Settings financial year (H1 = first six FY months, never calendar Jan–Jun), so April FY is Apr–Sep / Oct–Mar.
19. As a Budget user, I want week boxes Monday–Sunday, so they match the rest of the app.
20. As a Budget user, I want grain arrows to **hide** (not grey) when the neighbour box is outside saved-card dates, and never step into the future.
21. As a Budget user, I want the default Budget page to stay **category-first**, with a header grid/calendar ring that is session-only, so restarting the app does not remember the view.
22. As a Budget user, I want time view to stay collapsible wells with ok / warning / red **count pills**, so it does not become a second chip strip.
23. As a Budget user, I want category view grain chips Year → Day, filled when selected and coloured outline otherwise, green / amber / red from that bucket’s parent bar.
24. As a Budget user, I want one **Categories** chip on the Expense / Income / Investment row, opening a multi-select of categories that already have budgets on that tab.
25. As a Budget user, I want an empty Categories pick to mean **show all**, so I am not forced to tick every box.
26. As a Budget user, I want a category with both a green bucket and a red bucket to show **red** in the picker, so mixed progress uses the hottest tone.
27. As a Budget user, I want the picker boxes to show the category icon, one pick to show icon + name on the pill, and several picks to show **Categories** plus **one** count (not the number twice).
28. As a Budget user, I want an X on the Categories pill when any category is picked, and tapping the X to clear the filter without opening the sheet.
29. As a Budget user, I want time view to **hide** time wells that have none of the picked categories, and to **keep** empty collapsed wells when nothing is picked.
30. As a Budget user, I want Linked scroll to add the target category when a filter would hide it, then flash that card the same way Settings → Subcategories does.
31. As a Budget user, I want parent ⋮ to stay **Add sub-category** / **Linked (N)**, with no on-card + or Linked chips.
32. As a Budget user, I want tap on parent / sub / leftover to open the Analysis transaction sheet, with **Edit budget** only on stored cards.
33. As a Budget user, I want tap on **%** (not Day) to open the Budget · Spent · Safe pace matrix, without prorating stored fill.
34. As a Budget user, I want Add/Edit to stay one overlay with shared amount / date / select fields, dirty Keep/Discard, and a delete confirm.
35. As a Budget user, I want open-ended overlap to stay an **error** (no auto-end), and Save paths to stay **silent** (parked over-check unwired).
36. As a Budget user, I want the Analysis header **Budget** pill to stay the same 34px primary well, so cleaning Budget does not restyle Analysis.
37. As a Budget user, I want leftover inner cards to stay the Categories **Others** slate, so they do not look like named subs.
38. As a Budget user, I want amounts in integer paise and dates as ISO `YYYY-MM-DD`, with Settings format only on screen.

### C. Locks — architecture an agent must not “simplify”

39. As a future AI agent, I want Budget to stay a discardable feature folder (own domain / storage / UI + README hooks), so it is not moved into core ledger.
40. As a future AI agent, I want domain to stay free of SQLite, React, and UI, so leftover math cannot grow a screen import.
41. As a future AI agent, I want storage writes to stay Zod then write-assert then integer insert/update, so a “simpler save” does not skip rules.
42. As a future AI agent, I want the tab route to stay a thin wrapper around the Budget screen, so screens do not run raw DDL.
43. As a future AI agent, I want leftover line matching to stay one module used by fill, the transaction sheet, and the parked over-check, so cards do not grow a second match.
44. As a future AI agent, I want Home period, Analysis last-N, and Budget grain step to stay **three engines**, even though day/week/month/year boxes reuse Analysis bounds.
45. As a future AI agent, I want Budget quarter **not** to call Analysis quarter unless a later owner request says the labels must match (they do not today).
46. As a future AI agent, I want no Budget paint cache, so I do not invent a fourth cache next to Home / ledger / Cards.
47. As a future AI agent, I want Budget writes to reload the Budget page, and transaction writes to keep using existing paint invalidation, so Home is not rebuilt inside Budget.
48. As a future AI agent, I want view and category filter to stay **session-only** (not URL, not a new global store), unless the owner later asks to remember them.
49. As a future AI agent, I want overlays to stay Centered overlay / action-option sheet — never a system alert, never Modal under keyboard-aware scroll.
50. As a future AI agent, I want FilterChip emoji and nested X to stay **optional**, so Cards, Recurring, and bill-tracker title chips do not gain an X.
51. As a future AI agent, I want full backup to keep treating budgets as table cargo (foreign keys + parent-before-slice insert), not a second Zod write path on restore.
52. As a future AI agent, I want master-scope conversion to **delete all** budget rows after warning, not clone or re-point.
53. As a future AI agent, I want an Investment flag flip to **warn then move tab**, with kind live-joined, not stored on the budget row.
54. As a future AI agent, I want cascade deletes (category / sub / all-user) to stay inside the host write that already serializes SQLite, and **not** start a nested write queue.
55. As a future AI agent, I want prototypes to stay flow locks, not HTML to paste into Expo.
56. As a future AI agent, I want names to stay live-joined from masters, so I do not add category-name columns to budgets.

### D. Documentation sediment (ticket 01)

57. As the owner, I want IMPLEMENTATION’s “not built” list to stop saying **“Charts / budgets … no charts/budgets”**, so agents do not think Wayfinder is missing.
58. As the owner, I want that line to mean **no charts and no Budget Excel/PDF**, while the Budget **tab** stays shipped.
59. As a future AI agent, I want the 2026-08-20 Wayfinder spec Implementation Decisions to stop saying expense close is 90% (`spent * 10 >= fill * 9`) as if it were still the bar rule.
60. As a future AI agent, I want that older spec to state **expense/investment 75 / 90 / over-cap** and **income 90% flipped**, matching tests.
61. As a future AI agent, I want that older spec to stop implying parent % uses leftover fill — parent fill is the **typed** amount; leftover is the inner card.
62. As a future AI agent, I want that older spec to record as-built chrome that beat the first lock: **tab** not Analysis stack sheet; default **category** view; parent **⋮** not Linked under +.
63. As a future AI agent, I want a short as-built amendment at the top of the Wayfinder spec pointing at this backlog, so I read both.
64. As a future AI agent, I want the feature README discard list to name the tab layout file and the tab-colour map, so discard is follow-the-list.
65. As a future AI agent, I want the near-duplicate audit to gain a **keep separate** Budget section (document only — no merge pass).
66. As a future AI agent, I want that section to say: Budget grain step is a third period engine; leftover matching is not Analysis category spend; pace share is display-only not prorate; Cards due colours are not Budget fill %; Recurring chip counts are not Budget saved-row counts; Subcategories + ring is not Budget ⋮.
67. As a future AI agent, I want AGENTS hazards to include the Budget wrong-move table (leftover row, 75/90 vs income 90%, prorate, parked warning, merge periods, Filter X, Linked + filter).
68. As a future AI agent, I want UI.md / IMPLEMENTATION / README / ledger to keep agreeing that time view hides empty wells **only when a category filter is on**.
69. As the owner, I want the schema inventory audit (if still saying version 28) corrected when ticket 01 touches docs, or left with an explicit “stale; code is 29” note — not silently ignored.
70. As a future AI agent, I want comments that say “parent + leftover slice” to mean **stored sub rows**, not the derived leftover card, so flow counts are not double-counted.

### E. Host hooks and discard (ticket 02)

71. As a future AI agent, I want a host-hook test as strict as bill tracker’s: schema create import, migrate ensure, wipe table name, full-backup table key, Analysis Budget pill, Settings investment warning, Settings master-scope warning, tab route, tab bar key, tab colour.
72. As a future AI agent, I want the parked-over-check scan to include the transaction form and transaction storage, not only the four folders it walks today.
73. As a future AI agent, I want Settings screens to keep importing Budget copy from the feature barrel, and storage cascade deletes to stay explicit feature storage imports (documented discard seams).
74. As someone discarding Budget, I want following the README list plus dropping the folder and table to be enough — no surprise tab colour or layout name left undocumented.
75. As someone discarding Budget, I want shared FilterChip emoji/X to **stay** in the shared chip (harmless optional props) unless nothing in the app uses them after discard.

### F. Filter wiring tests (ticket 03)

76. As a future AI agent, I want “pill selected → attach clear” to live in the category-filter helper, so I do not re-implement it in the screen.
77. As a future AI agent, I want “Linked target hidden by filter → append that category id” to live in the same helper, so I do not bury it in the screen’s scroll function.
78. As a Budget user, I want those two behaviours to stay exactly as they are after the extract (X still does not open the sheet; Linked still opens a collapsed time box and flashes the card).
79. As a future AI agent, I want tests for: no X when nothing picked; X assigned when one or many picked; Linked with empty filter leaves filter empty; Linked to a filtered-out category appends that id; Linked to an already-picked category does not duplicate.
80. As a future AI agent, I want FilterChip nested-press tests to keep proving other chips still see the pill well as the label parent (bill-tracker title chip), so Budget’s X does not break Cards chrome.

### G. Agent map (ticket 04) — document, do not split

81. As a future AI agent, I want the Budget screen named on the god-file / extra-care list, so I read the whole overlay wiring before a mid-file edit.
82. As a future AI agent, I want the page-data hook named as the data owner (~460 lines), so I do not extract a second store “to clean it.”
83. As a future AI agent, I want the ledger Budget cell shortened to a map (door, discard README, leftover SSOT, 75/90, session filter, parked warning) plus a pointer to IMPLEMENTATION, so the ledger is not a changelog dump.
84. As a future AI agent, I want ticket 04 **not** to split the Budget screen into many files unless a later owner request is a real edit that needs a split with the same exports and tests.
85. As a Budget user, I want the load-error header to keep or restore **+** and the view ring (loading already keeps them), so an error state is not a dead page — only if ticket 04 or a later UI ticket includes that one-line chrome fix; it is not a restyle.

### H. Opportunistic folds (not a session — when already in the file)

86. As a future AI agent, I want the `%` well to share the Budget pill well tokens **only if I am already editing the fill row**, and I must not restyle the Analysis Budget pill when I do it.
87. As a future AI agent, I want the pace matrix to keep looking like the Analysis type KPI grid, and I must not make columns tappable or copy calendar dots unless the owner asks.
88. As a future AI agent, I want the period field to keep height 52, field border, and the same navy well as Home / Analysis; folding onto shared field chrome is allowed only while already editing that stepper.
89. As a future AI agent, I want FY-start-year in Budget boxes to call the existing dates helper if I am already in the box module, not as a dedicated tidy ticket.
90. As a future AI agent, I want unused Analysis compact range text on the Budget box object dropped only while already in the box module (the UI already formats dates via Settings).
91. As a future AI agent, I want duplicate ⋮ hit targets on the card vs category board left as copy-paste debt, not a new icon component, unless I am already unifying those headers.
92. As a future AI agent, I want clip min/max ISO helpers shared between project and pace only while already in those modules.
93. As a future AI agent, I want dirty-editor tests for grain / end / category added only if I am already in the dirty helper (the snapshot already includes those fields).
94. As a future AI agent, I want a misleading leftover-icon test name corrected only while already in paint tests.

### I. Never as “cleanup”

95. As the owner, I do not want leftover stored as a database row “to make Edit work.”
96. As the owner, I do not want Home, Analysis, and Budget period engines merged.
97. As the owner, I do not want a Budget Excel, PDF, or chart added from this backlog.
98. As the owner, I do not want save-path over-budget warnings wired from this backlog.
99. As the owner, I do not want on-card + / Linked restored, and I do not want the Analysis Budget pill restyled.
100. As the owner, I do not want a second chip kit, second overlay pad, second amount parser, new hex, or new npm package from this backlog.
101. As the owner, I do not want category filter or view persisted across app restart unless I ask later.
102. As the owner, I do not want nested-window navigation from the pace matrix unless I ask later.
103. As the owner, I do not want Bill ribbon or Cards hub changed to “match Budget chips.”
104. As a future AI agent, I do not want to run a merge pass from the near-duplicate audit.
105. As a future AI agent, I do not want to rewrite BudgetScreen, the editor, or project “to get under 500 lines” as a ticket of its own.

---

## Implementation Decisions

### What this spec is

- A **maintenance backlog** for a shipped feature. Tickets 01–04 are the only work. Original Wayfinder tickets 01–08 stay historical.
- No schema change. No new table. No new route. No new npm package.
- No new domain engine. Leftover, fill, tones, overlap, and pace stay on the existing project / write-assert / match / pace modules.

### Test seams (do not add a parallel engine)

Existing seams only:

- **Project** — fill, leftover inner card, spend 75/90, income 90%, not prorated. Tests already lock this. **Do not retune tones** to the old 90% expense paragraph.
- **Write-assert** — overlap, open-ended, sub cap. Untouched unless a ticket says otherwise (none do).
- **Match** — leftover line membership. Untouched.
- **Category-filter helper** — empty = all; hide empty time wells when a pick is on; trigger label / emoji / single count. Ticket 03 adds two functions here (clear-button attach, merge Linked category into the pick list) and tests them at this helper. That is the **only** new seam, and it sits in the module that already owns filter decisions.
- **Host-hook source scan** — ticket 02 extends the existing Budget host-hook test to the bill-tracker level of coverage, plus a wider parked-over-check walk.

Do not add screen-level snapshot tests. Do not test React layout. Do not introduce a second leftover matcher to make tests “easier.”

### Ticket 01 — docs freeze (do first)

Update as-built docs in the same change set:

- IMPLEMENTATION shipped Budget row stays. IMPLEMENTATION “not built” item about charts/budgets is reworded so it cannot mean “Budget tab missing.”
- Wayfinder spec gets a short **as-built lock** at the top: expense/investment 75 / 90 / over-cap; income 90% flipped; parent fill = typed amount; leftover = derived inner card; tab not stack sheet; default category view; ⋮ not on-card +/Linked; time view hides empty wells only when a category filter is on. Older Implementation Decision bullets that contradict this are struck or rewritten so an agent cannot prefer them.
- Feature README discard list adds tab layout + tab-colour map. Host-hook test (ticket 02) is allowed to land in the same session if the owner runs both.
- Near-duplicate audit: add a Budget **keep separate** section. Status remains **document only — do not implement a merge.**
- AGENTS extra-care / hazards: Budget wrong-move table.
- Optional: schema-inventory audit line that still says version 28 is marked stale (code is 29) if that file is touched.
- UI.md / ledger: only if a sentence still says empty time wells always stay after a category filter (they do not).

### Ticket 02 — host-hook tests

Mirror bill-tracker host-hook strictness for Budget: create statements import, migrate, wipe, backup table key, Analysis pill, Settings warnings, tab name, tab bar, tab colour. Widen the parked-over-check file walk so a future wire in the transaction form or transaction storage fails the test. Do not change product behaviour.

### Ticket 03 — filter wiring at the existing helper

Move two screen-local rules into the category-filter helper:

- When the Categories trigger is selected, the chip carries a clear action; when not selected, it does not.
- When focusing a Linked card, if the current pick list is non-empty and does not include that category, append the id; if the pick list is empty, leave it empty (empty still means all).

The screen only calls those helpers. Nested X still uses stop-propagation on the shared chip. No second chip kit.

### Ticket 04 — agent map, not a split

- Name the Budget screen (and the page-data hook) on the extra-care list: read the relevant overlay section fully; do not mid-file rewrite.
- Shorten the ledger Budget paragraph to a navigation map; point at IMPLEMENTATION for as-built chrome.
- Do **not** split the screen in this ticket.
- Optional one-line: load-error header keeps the same trailing actions as loading. No restyle.

### Opportunistic folds (never a standalone ticket)

Only while already editing that module for a real user request:

- `%` well shares Budget pill well tokens (must not change Analysis CTA min-height 34).
- Period stepper may compose shared field chrome (keep height 52, hide-not-grey, Settings date line).
- FY-start-year may call the dates helper already used by Home.
- Drop unused compact Analysis range on the box object.
- Share clip min/max between project and pace.
- Add dirty-editor cases for grain / end / category.
- Rename the leftover-icon paint test if it does not actually paint leftover.

### Chrome that looks duplicated and must stay

- Time view count pills vs category view FilterChips — different jobs.
- Budget period stepper vs Home period control — same hide-not-grey UX, different window math (saved-card dates, never future, no custom/all-time).
- Pace matrix vs Analysis KPI matrix — same panel language, different columns, not pressable.
- FilterChip tones green/amber/red vs Cards Paid/Due/Overdue — same kit, different meaning (fill % vs due status).

### Money and dates (unchanged)

- Engine: integer minor units only. No float rupees. No `/ 100` in comparisons.
- Spend tone: integer percent; under 75 under; 75–90 close; after 90 over; spent > fill exceeded.
- Income tone: `spent >= fill` cleared; `spent * 10 >= fill * 9` still under close; else behind.
- Display: Settings amount and date formats at the UI edge only.
- Product dates: ISO. Do not parse with `new Date(userString)`. Calendar construction from year/month/day noon is allowed inside the box module.

---

## Testing Decisions

A good test for this backlog proves **an agent cannot silently undo a lock**, not that a screen rendered.

- Prefer dummy-data tests on helpers already used as the seam (category-filter, host-hook source scan, parked-over-check scan, existing project tests left green).
- Do not snapshot the Budget screen. Do not add end-to-end device tests as a gate for docs tickets.
- Ticket 01 may add or extend a small assertion that IMPLEMENTATION no longer contains the old “no charts/budgets” phrase, **or** skip code tests and rely on review of the doc diff. Prefer a host-hook-style file read if one already exists; do not invent a docs-linter framework.
- Ticket 02 prior art: bill-tracker host-hook tests (schema, wipe, backup, route).
- Ticket 03 prior art: category-filter tests (emoji, single count, hide empty wells) and FilterChip nested-X tests (optional clear; other chips still own the well).
- Ticket 03 must not break bill-tracker title-chip well assertions (border radius / fill on the label parent).
- After any ticket: existing Budget engine tests stay green (project leftover, 75/90, income 90%, assertWrite, step hide, pace not on Day). Typecheck green.
- Do not test implementation details such as StyleSheet key names, except where chrome contracts already exist (Analysis Budget pill min-height 34; FilterChip well parent).

---

## Out of Scope

- Any product change not listed in tickets 01–04 (and the optional error-header trailing actions in 04).
- Wiring the parked over-budget warning.
- Prorating stored fill. Storing leftover. Auto-ending open cards.
- Merging Home / Analysis / Budget period engines.
- Budget Excel / PDF / charts. Budget paint cache. Account filter on Budget.
- Persisting view or category filter. URL state for Budget filters.
- Restyling Analysis Budget pill, leftover bars, Bill ribbon, or Cards hub.
- Restoring on-card + / Linked / GroupAddRing.
- Pace-matrix column navigation into nested windows.
- A dedicated “get under 500 lines” split of the Budget screen or page-data hook.
- A merge pass from the near-duplicate audit.
- Copying prototype HTML into the app.
- New hex, new chip kit, new overlay pad, new amount parser, new npm package.
- Schema version bump (not needed for this backlog).

---

## Further Notes

**Phone check after a future ticket (owner, 5 steps):**

1. Open Budget. Expense / Income / Investment still have counts. Categories is one chip.
2. Pick two categories — pill says Categories with a **single** 2 and an X. Time view hides wells that have neither category. Clear X — empty wells come back collapsed.
3. Groceries with Fruit slice: parent still shows the typed amount; leftover inner card still has no Edit.
4. A spend card under 75% is green; 75–90 amber; over 90 red; over the amount darker red. Income still flips at 90%.
5. Analysis header Budget pill still looks the same. Parent ⋮ is still Add sub / Linked. Save a transaction — no new over-budget popup.

**Severity (for planning, not for mixing into one PR):**

| Bucket | Tickets | Meaning |
|--------|---------|---------|
| P1 docs/tests | 01, 02, 03 | Stops the next agent from regressing tones, discard, or filter wiring |
| P2 map | 04 | Makes the large screen safer to edit; shortens the ledger |
| Debt | opportunistic list | Fold only when already in the file |

**Original Wayfinder spec** remains the product lock for leftover, grains, parked warning, and integer paise. This file is the **maintainability lock** and the **as-built amendment** for chrome and spend tones that shipped after that spec.

Prototype folders stay throwaway. Visual source remains UI.md + tokens.
