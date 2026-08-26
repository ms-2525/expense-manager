# 03 — Category-filter wiring helpers + tests

**What to build:** The two Budget-screen-only filter rules move into the existing category-filter helper and get dummy-data tests. Phone behaviour stays the same.

**Blocked by:** None. Easier after **01** (docs already say empty = all, hide empty wells, one count, X).

**Status:** ready-for-agent

**Parent spec:** `.scratch/budget-cmc-audit/spec.md` (stories 76–80, 24–30)  
**Code standard:** `/clean-maintainable-code` + issues README agent checklist — mandatory.  
**Prior art:** category-filter tests (emoji, single count, hide empty wells); FilterChip nested-X tests; bill-tracker title-chip well parent.

---

## Clean-maintainable-code (this ticket)

**Before:** Read the category-filter helper and how the Budget screen assigns `onClear` and appends a category on Linked focus. Read FilterChip nested X (stop-propagation; optional `onClear`). Do not invent a second chip kit.

**During:** Add two small functions to the **existing** filter helper. The screen calls them. No new module. No visual restyle.

**Do not repeat:** do not reimplement hide-empty-wells (already there). Do not put clear logic inside FilterChip. Do not persist the filter.

**After:** category-filter tests + FilterChip / bill-tracker chip tests + `npm test` + typecheck. Owner 5-step check in the parent spec (steps 1–2 at minimum).

---

## Rules to extract (behaviour unchanged)

**Clear attach**

- If no category is picked, the Categories trigger has no clear action.
- If one or more live ids are picked, the trigger is selected and carries a clear action (label for assistive tech: clear category filter).
- Clear sets the pick list to empty (empty = show all). It does not open the sheet (nested press + stop-propagation stays on the shared chip).

**Linked merge**

- If the pick list is empty, focusing a Linked card leaves it empty (empty still means all).
- If the pick list is non-empty and does not include that card’s category, append the id.
- If it already includes that category, do not duplicate.

Time view still hides wells that have none of the (resolved) picks. Linked still opens a collapsed time box and flashes the card — that scroll/highlight stays on the screen; only the pick-list merge moves.

---

## Acceptance criteria

- [ ] Helper tests cover: no clear when empty; clear attached when one pick; clear attached when several; Linked empty filter unchanged; Linked hidden category appended; Linked already-picked not duplicated
- [ ] Screen uses the helpers (no leftover inline copy of the same if/append)
- [ ] FilterChip optional X still absent on Cards / Recurring / bill-tracker title chips
- [ ] Bill-tracker title-chip test still sees the well as the label parent
- [ ] Hide-empty-wells tests still pass
- [ ] `npm test` and `npm run typecheck` green

---

## Validation audit — Logic

- [ ] Empty pick list still means all boards / all time wells (including empty collapsed wells)
- [ ] Active pick list still drops time wells with no matching parent category
- [ ] Stale ids still drop via the existing resolve helper
- [ ] Linked merge cannot introduce an id that resolve would immediately drop unless that category is on the tab (append only the card’s category id; resolve still runs on paint)

## Validation audit — UI

- [ ] Categories pill: one pick = icon + name + X; several = Categories + one count + X
- [ ] Tapping X clears; tapping the rest of the pill still opens the sheet
- [ ] Linked from a filtered-out category shows that card; highlight still matches Subcategories
- [ ] Analysis Budget pill unchanged
- [ ] Owner parent-spec steps 1–2 done
