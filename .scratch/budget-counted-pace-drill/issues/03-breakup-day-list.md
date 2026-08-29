# 03 — Breakup then day-sectioned transaction list

**What to build:** Tap a **parent** or **All other sub-categories** shows each sub’s **plain net** in this time box, **Show all transactions**, or tap a sub for that sub’s books. A **budgeted sub card** still opens the list directly. Lists are **every matching posting** in the clip (refunds included, not counted-only), newest day first, **Transactions-tab day pills** (date · weekday · this list’s day net). Analysis’s own drills stay as they are.

**Blocked by:** 01 — Counted envelope on the card

**Status:** done

**Parent spec:** `.scratch/budget-counted-pace-drill/spec.md` (stories 31–43, 47–49, 59)  
**Code standard:** `/clean-maintainable-code` — mandatory.

---

## Seams

**Matching:** leftover / parent envelope / sub — same as fill. Do **not** drop credits that the counted walk ignored.

**Breakup overlay:** select-sheet pad + title. Amounts = signed net of actual postings. Leftover breakup = unbudgeted subs only. Dashed Show all. Then the existing transaction sheet.

**Budget list chrome only:** newest date first; shared day-section builder + ledger day header; day totals from **this** list; no date on cards under a header; Load next stays. Headers + cards inside the overlay scroll — do not nest a virtualized day list in that scroller. Analysis hosts of the sheet remain flat amount-desc.

---

## Acceptance criteria

- [x] Parent tap → sub totals (plain net, refunds in the numbers) → Show all or tap sub
- [x] Leftover tap → unbudgeted subs the same way
- [x] Budgeted sub card → list, no breakup
- [x] List includes refunds; empty counted month with credits is not an empty list
- [x] Day pills match Transactions tab; newest day first; day net is this list only
- [x] Analysis hub/report transaction sheet unchanged
- [x] IMPLEMENTATION, Budget README, ledger Budget cell: tap + day list
- [x] `/clean-maintainable-code`; tests + typecheck green

---

## Validation audit — Logic

- [x] Card-line filter tests: refunds included; Budget list order is date (newest first), not amount-desc
- [x] Breakup totals = signed net helper tests
- [x] Day-section builder reused; day totals from filtered lines

## Validation audit — UI

- [x] Breakup overlay matches select-sheet pad/title; Show all is the dashed field
- [x] Day headers are the shared ledger day header (not a local date pill)
- [ ] Owner phone check in the parent spec (all five steps) after this ticket — **could not run the app here** (no device/emulator session). Covered by ticket tests + full `npm test` / `typecheck` instead.

