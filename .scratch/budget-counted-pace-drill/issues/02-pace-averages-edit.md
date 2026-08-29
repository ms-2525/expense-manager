# 02 — Pace matrix + Edit on %

**What to build:** Tap **%** shows **this time box plus smaller ones** (Day card = Day only). Columns: allowed average, average counted so far over elapsed (today included), safe average of remaining over what’s left (today included). **Edit budget** on that sheet for stored cards. ⋮ does **not** gain Edit. Leftover has no Edit. Transaction-sheet Edit stays.

**Blocked by:** 01 — Counted envelope on the card

**Status:** done

**Parent spec:** `.scratch/budget-counted-pace-drill/spec.md` (stories 18–30, 47, 50)  
**Code standard:** `/clean-maintainable-code` — mandatory.

---

## Seams

**`budgetPaceRows` (only matrix engine):** still called from `project`. Rows = card grain + strictly smaller. Drop “spent in today’s nested window.” Spent cell = counted shared over **elapsed**; Safe = remaining shared over **remaining**; Budget cell = whole-box share; this-grain row uses the fill when that row is the card’s own box. Integer paise. Safe 0 when remaining ≤ 0 or the box has ended.

**% overlay:** existing pace sheet + overlay footer primary **Edit budget** (same chip as today’s transaction-sheet Edit; overlay already padded). Leftover: no footer. Parent ⋮ items unchanged.

---

## Acceptance criteria

- [x] Month card % includes Month, Week, and Day; Week includes Week + Day; Day includes Day only
- [x] Elapsed/remaining include today (28 Aug in 31-day August → 28 and 4)
- [x] Spent column is average of counted, not this-week-only raw
- [x] Safe uses remaining from ticket 01
- [x] Stored card: Edit on % opens the existing editor; leftover % has no Edit
- [x] ⋮ still Add sub-category / Linked only
- [x] Transaction sheet still has Edit for stored cards
- [x] IMPLEMENTATION / README: % matrix + Edit placement
- [x] `/clean-maintainable-code`; tests + typecheck green

---

## Validation audit — Logic

- [x] Pace tests: this-grain row, Day row, today-in-elapsed, averages from counted, Safe 0 over/past
- [x] Parent menu tests still have no Edit action

## Validation audit — UI

- [x] % overlay chrome = existing select-sheet pad + title + Analysis-style matrix; Edit in overlay footer
- [x] Day % opens; leftover % has no Edit; ⋮ unchanged
