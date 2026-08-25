# 03 — Save rules + parked “would this go over?” helper

**What to build:** One pure **`assertWrite`** that accepts or rejects a budget card payload against existing cards (overlap, open-ended, sub cap, parent-below-subs, dates, amount). Plus parked **`wouldExceedBudgets`** for a candidate posting — unit-tested, **not imported** from Add / Edit / SMS / recurring / Excel. No Budget screen.

**Blocked by:** 01 — Discardable Budget folder + empty table  
(May run in parallel with **02**. `wouldExceed` must reuse **02** residual matching — if 02 is not merged yet, implement matching **once** in domain and call it from both; do not copy.)

**Status:** ready-for-agent

**Parent spec:** `.scratch/budget-wayfinder/spec.md` (stories 21–22, 38–43, 69–76, 80, 89, 95–97)  
**Code standard:** `/clean-maintainable-code` + issues README agent checklist — mandatory.

---

## Clean-maintainable-code (this ticket)

**Before:** Read ticket 02 residual rule. Storage in ticket 04 will **call** `assertWrite` — keep the function payload-shaped so CRUD stays thin.

**During:** One `assertWrite`, one `wouldExceedBudgets`. `wouldExceed` must use `project` matching (transaction **date**, residual leftover) — extract a shared match/spent helper if needed rather than forking `project`. No auto-write of an end date.

**Do not repeat:** Zod schemas that restate different rules than `assertWrite` (Zod at write boundary in 04 should align, not contradict). Do not wire wouldExceed “just to see it.”

**After:** Dummy tests. Confirm grep: no imports of `wouldExceedBudgets` from transaction/SMS/recurring/Excel modules. Audit.

---

## `assertWrite` rules

- amount > 0 (`amount_not_positive`)
- end ≥ start when end is set (`end_before_start`)
- parent exists when sub is set; sub grain/dates **copy** parent (`sub_without_parent` or equivalent)
- sum of sibling sub amounts ≤ parent typed amount, integer paise (`sub_sum_exceeds_parent`) — Fruit ₹20k vs Groceries ₹15k fails; leftover rupees in the error payload so UI can name them
- lowering parent below that sum fails (`parent_below_sub_sum`)
- same category + same grain + overlapping **inclusive** dates fails (`overlap_range`); missing end = open
- open-ended card blocks a second same category+grain card (`overlap_open_ended`) — **does not** invent an end
- 30 Jun then 1 Jul allowed; same calendar day on end and start = overlap
- Groceries Month and Groceries Year may coexist
- Fruit on July card caps against **July** amount and dates only (two parent Month cards stay separate)

## Parked `wouldExceedBudgets`

Inputs: candidate posting (date, type, amount, category, sub, investment flag) + current definitions + existing lines.  
Rule: after the save, would any matching **parent leftover or sub** be over? Residual match (Fruit hits Fruit, not Month leftover, when Month has Fruit). Income never warns. Uses **posting date**, not today.

Implement + unit-test. **Do not call** from any Save path in this spec.

---

## Acceptance criteria

- [ ] `assertWrite` is the single write-rule seam; tests cover every logic audit bullet
- [ ] Error codes match the spec list; payload includes leftover/max where useful for later notices
- [ ] Open-ended overlap does **not** mutate the first card
- [ ] `wouldExceedBudgets` tested with posting date + residual matching; unused by UI/storage Save
- [ ] No React, no SQLite in this ticket (pure domain)
- [ ] `/clean-maintainable-code` followed; tests and typecheck green

---

## Validation audit — Logic

- [ ] Zero / negative amount rejected
- [ ] End before start rejected
- [ ] Adjacent 30 Jun / 1 Jul allowed; same-day overlap rejected
- [ ] Second Groceries Month while first has no end → `overlap_open_ended`; first card end still empty
- [ ] Overlapping closed ranges → `overlap_range`
- [ ] Fruit ₹20,000 vs Groceries ₹15,000 → `sub_sum_exceeds_parent` with leftover 15k (or 0 if other slices exist)
- [ ] Fruit ₹2,000 + Veg ₹13,000 = 15,000 allowed; Veg ₹14,000 after Fruit ₹2,000 rejected
- [ ] Lower parent below slice sum rejected
- [ ] Sub without parent rejected
- [ ] Sub grain/dates must match parent (independent sub dates impossible)
- [ ] wouldExceed: posting date in July hits July card, not June; Fruit posting with Fruit slice does not flag leftover; leftover 0 + unbudgeted sub spend would exceed parent leftover
- [ ] wouldExceed: income posting does not flag
- [ ] Integer paise only in caps and overlap day math

## Validation audit — UI

- [ ] Add / Edit transaction, SMS save, recurring Accept, Excel import **do not** import or call `wouldExceedBudgets`
- [ ] No warning popup added on any Save path
- [ ] No Budget editor shipped in this ticket
- [ ] No auto-end date written anywhere
- [ ] Prototype HTML not copied
