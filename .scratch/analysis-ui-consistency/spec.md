# Analysis UI consistency — locked spec

**Date:** 2026-08-18  
**Status:** ready-for-agent  
**Tracker:** local markdown (this folder)  
**Tickets:** `issues/`

This spec un-parks the Analysis tab so it uses the same visual language as Home, ledger, Cards, and Settings. It does **not** add reports, charts, or PDF export.

---

## Problem Statement

Analysis already answers “where did the money go?” with the same books as Home. The numbers are trusted. The chrome is not.

On Home, Cards, Search, and Settings, action blue is one colour, date spans say **to**, type labels say **Exp / Inv / Inc / Trf**, and overlays pin Cancel / Apply. Analysis still shows a leftover lighter blue on filter chips, en-dash date spans, raw ISO dates on Transfers, letter codes **I / E / T**, and a custom-range sheet whose buttons can scroll away. The tab feels like a leftover prototype sitting next to a finished app.

There is no Analysis PDF or print report. Excel lives under Settings. This work is in-app chrome only.

## Solution

Bring Analysis chrome onto the existing design tokens and shared primitives, report by report, without touching aggregation, cash-flow rules, or the locked calendar Type KPI matrix.

When this is done:

- Filter chips and selected pills use the official action blue (`#1c6cff` / `28, 108, 255`).
- Period ranges say **to** (same word as Home / Cards / Search).
- Transfers shows a human window, never `2026-08-01 – 2026-08-31`.
- Accounts mini-bars say **Inc / Exp / Inv / Trf**.
- The cash-flow gallery tile describes Type vs Cash flow, not **E / I / T**.
- Custom-range Cancel / Apply stay pinned like Search filters.
- Leftover icon sizes and raw `fontWeight` map onto existing type / icon tokens.
- Calendar cells, landscape hosting, and the Type KPI matrix stay structurally unchanged.

## User Stories

1. As a user, I want Analysis filter chips to use the same blue as Home and Cards, so the tab does not look like a different app.
2. As a user, I want the All-types chip and the All-accounts chip to share that official blue, so “default” filters read as one family.
3. As a user, I want Expense / Income / Transfer chips to keep their money colours, so type is still scannable at a glance.
4. As a user, I want the Investment chip to stay orange, so it does not sit with lifestyle expense red.
5. As a user, I want the Category chip to stay purple and the period-count chip to stay orange, so those filters stay distinct.
6. As a user, I want period steppers on Analysis to match Home’s chevron size, so the period field feels like the same control.
7. As a user, I want the period calendar glyph to match DateField, so I recognise “change the window” instantly.
8. As a user, I want the period down-caret to use the official chevron size, so it does not look undersized next to Home.
9. As a user, I want Cancel and Apply on the custom-range sheet to stay visible when the keyboard is open, so I can finish a range without hunting for buttons.
10. As a user, I want those buttons to be the same amber Cancel and green Apply as Home / Search, so I do not learn a third overlay.
11. As a user, I want month / week / quarter / year ranges on Analysis to say **to**, so I do not see an en-dash only on this tab.
12. As a user, I want a custom range subtitle to say **to**, so grain windows and custom windows match.
13. As a user, I want the “jumped away from now” hint to use **to** between period names, so the window navigator matches everyday ranges.
14. As a user, I want Trends “newest to oldest” to use the word **to**, so arrows are not a second grammar.
15. As a user, I want Transfers to show the same human window as Cashback / Top, so I never see storage ISO dates.
16. As a user, I want Accounts mini-bars labelled Inc / Exp / Inv / Trf, so letter codes do not read as gibberish (same as catch-up / Excel).
17. As a user, I want Accounts Income / Expense / Investment / Transfer amounts unchanged, so only the four short labels change.
18. As a user, I want the cash-flow gallery tile to mention Type and Cash flow, so it matches the live calendar.
19. As a user, I do not want that tile to say E / I / T per day, so the gallery does not teach a dead code.
20. As a user, I want hub category expand carets to be the same chevrons as the Categories matrix, so expand / collapse looks like one product.
21. As a user, I want tapping a leaf category or a subcategory to still open the transaction sheet, so caret chrome does not break drill.
22. As a user, I want Investments Inflow / Outflow amounts to keep using MoneyText, so Settings amount format still applies.
23. As a user, I want Investments view pills (Outflows / Inflows / Net) to use official type tokens, so they do not look like a web mock.
24. As a user, I want those pills to stay separate from calendar Type / Cash flow pills, so two different jobs do not share one control.
25. As a user, I want Compare period chips to keep the official selected-blue border, so they match Investments selected pills.
26. As a user, I want calendar day amounts to use the official micro type size, so leftover hardcoded 10px is gone without changing density.
27. As a user, I want calendar month arrows to keep their 36px wells, so the month navigator does not become a header ring.
28. As a user, I want the Type KPI matrix to stay a 3×3 fold, so Inflow / Outflow / Net × Income / Expense / Investment is unchanged.
29. As a user, I want tapping a Type column to still open that type’s month sheet, so chrome cleanup does not break drill.
30. As a user, I want landscape calendar to keep hosting the transaction list in the wide pane, so Android does not nest a second overlay.
31. As a user, I want portrait calendar days to stay ungrouped digits, so landscape is still the only grouped view.
32. As a user, I want empty Analysis states to stay on the shared empty card, so a quiet month still explains what to do next.
33. As a user, I want load failure to stay “Could not load…” + Try again, so Analysis errors match Home.
34. As a user, I want transaction rows in sheets, Top, Transfers, and Cashback to stay ledger cards, so a tap still opens the same detail.
35. As a user, I want Analysis amounts to stay unsigned MoneyText unless signed is passed, so this pass does not flip polarity rules.
36. As a user, I want calendar month chips to stay unsigned, so this pass does not reopen a parked money-sign ticket.
37. As a user, I want Payees / Modes / Tags to stay on the shared filter chips, so that report is not restyled.
38. As a user, I want View all categories to stay the dashed field, so hub and archive / Load next stay one family.
39. As a user, I want report gallery cards to stay flat Home-style wells, so they do not become Settings gradient tiles.
40. As a user, I want Analysis to stay dark-navy only, so leftover blues are not a light-theme break.
41. As a future AI, I want the ledger to stop calling Analysis “parked” for leftover blue / sizes / date glue, so the next session does not skip this tab.
42. As a user, I do not want a PDF or print Analysis report, so this work does not invent export chrome.

## Implementation Decisions

### Product

- Un-park Analysis chrome only. No new reports, no PDF, no Excel-from-Analysis, no Settings date-format rewrite of Analysis titles (that remains a later parity item).
- Keep Home vs Analysis period **engines** separate. Only visual tokens and date-span wording change.
- Keep calendar Type KPI matrix locked. Do not revert to three cards. Do not merge with the Categories matrix.
- Keep calendar Type / Cash-flow pills separate from Investments Outflows / Inflows / Net pills.
- Do not swap money KPIs onto count wells (those are integer wells).
- Do not restyle Analysis panels into Settings gradient tiles. Flat `surface` + strong stroke + compact radius stays the Home-widget language.
- Analysis `MoneyText` stays unsigned unless `signed` is passed.

### Scope chrome

- Account + All-types chip borders use official action-blue RGB (`28, 108, 255`), not leftover `61, 139, 255`.
- Period field steppers and calendar glyph use the official icon-size tokens already used on Home / DateField.
- Custom-range Cancel / Apply move into the shared overlay footer slot (same as Search filters). Date fields stay in the scroll body.
- Do not extract a shared Home+Analysis period-field component in this spec.

### Dates

- Analysis period `range` strings join with the word **to**.
- Window navigator (`oldest` … `newest`) joins with **to**, not an arrow.
- Trends subtitle “Newest to oldest” uses the word **to**.
- Compact period **labels** (for example `1 Aug–3 Aug` on a week chip) may stay compact; the human **range** line is what must say **to**.
- Transfers subtitle uses the existing window-range label, never raw ISO `YYYY-MM-DD`.

### Calendar (special handling)

- Map leftover day-amount size `10` to the official extra-small type token (same px).
- Map leftover month-nav / landscape icons to official icon-size tokens.
- Map the one-off grey wash to the existing transfer-soft wash.
- Do **not** change cell padding, week min-heights, 12px inset, portrait vs landscape grouping, or landscape list hosting.

### Reports

- Accounts mini-bar labels: **Inc / Exp / Inv / Trf**. Full words on the stat cells stay.
- Cash-flow gallery description: Type vs Cash flow (no E / I / T).
- Investments: replace raw `fontWeight: '700'` with the official bold font token; selected-pill border stays official blue.
- Hub expand carets: same vector chevrons as the Categories matrix.
- Categories matrix expand chevrons: official chevron size. Sort carets may stay denser.
- Report stack bottom pad: official spacing token, not a magic `24`.

### Docs

- After the visual tickets land, update the AI ledger, as-built implementation notes, and UI guide so Analysis is no longer described as parked for leftover blue / leftover sizes / en-dash ranges.

### Schema / APIs

- No schema change. No storage API change. No new dependencies.

## Testing Decisions

A good test here asserts **user-visible copy or a named token contract**, not React Native layout. Do not snapshot whole screens. Do not assert aggregation totals unless a ticket accidentally touches math (it must not).

### Seams (existing first)

1. **Highest seam — period range wording:** `buildAnalysisWindow` / `buildCustomAnalysisWindow` already return `range` strings. Extend the existing Analysis period tests to assert the word **to** and reject an en-dash glue on `range`. Also assert the window-navigator helper joins with **to**.
2. **Gallery copy seam:** the report catalog already has a unit test. Add one assertion that the cash-flow tile description does not say `E / I / T` and does mention Type / Cash flow.
3. **No new render seam** for chips, icons, or overlay footer. Those are token swaps. Verify with typecheck + targeted UI tests only if a tiny helper is extracted.

### Prior art

- `domain/analysis/__tests__/analysis.test.ts` — window / custom range.
- `ui/analysis/__tests__/analysisReports.test.ts` — catalog titles and chrome flags.
- `ui/analysis/__tests__/calendarChrome.test.ts` — wash / line colours (update only if a wash constant changes).

### After every ticket

1. **Logic audit:** aggregation, cash-flow sign, sheet paging, landscape hosting, and Type KPI press targets still behave as before. If a ticket did not touch those files, say so.
2. **UI audit:** open the surfaces named on the ticket (hub, named report, calendar, overlay). Confirm the listed visual change and hunt one nearby regression (empty state, other chip, other report).
3. Run the ticket’s targeted tests plus `npm run typecheck` when types or public helpers changed. Run `npm test` on the docs / final ticket.

## Out of Scope

- Merging Home and Analysis period engines.
- Settings date-format on Analysis titles / matrix headers (English `d MMM` stays).
- Signing Analysis amounts or calendar month chips.
- Reverting or merging the calendar Type KPI matrix.
- Merging calendar pills with Investments pills.
- Restyling gallery cards as Settings gradient rows.
- New chart library.
- PDF / print / export-this-report.
- Cashback rate-list reuse of the ranked-list component (optional later; not required to un-park).
- Drive-by restyle of Home, Cards, or Settings.
- Rewriting `useAnalysis` or domain aggregation.

## Further Notes

- This is an Expo / React Native app. There is no web Analysis page and no print stylesheet.
- Owner is a non-coder. Tickets must name the phone surface and the “do not break” rule in plain language.
- After the last ticket, Analysis leftover-blue / leftover-size / en-dash notes in the AI ledger must be removed or rewritten as done.
