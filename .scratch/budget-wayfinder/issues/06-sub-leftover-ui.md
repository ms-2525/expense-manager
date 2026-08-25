# 06 — Sub leftover: inner cards + leftover caption

**What to build:** On a Groceries parent group, a **+** ring adds a Fruit slice on **that** card. Subs are inner cards (Settings → Subcategories layout) with the **same fill-row** as the parent. Leftover caption **Other · Unallocated of {typed amount}**. Engine leftover from ticket 02 is now visible. Deleting Fruit grows leftover. **Still no Linked sheet.**

**Blocked by:** 05 — Analysis pill + Budget page + parent cards

**Status:** ready-for-agent

**Parent spec:** `.scratch/budget-wayfinder/spec.md` (stories 59–83, leftover 15k/12k)  
**Code standard:** `/clean-maintainable-code` + issues README agent checklist — mandatory.

---

## Clean-maintainable-code (this ticket)

**Before:** Reuse ticket 05 **editor** and **fill-row**. Read Settings `SubcategoryGroupCard` for **outer box + inner cards + 36px primary-soft +** — copy **layout**, do **not** import manage drag-sort or duplicate that module into Budget.

**During:** No second form. Parent + opens the same editor with parent locked (grain/dates/category fixed; sub picker + amount). Do not auto-create Fruit·Year when adding Fruit·Month. Do not add a text-only sub list “to ship faster.”

**Do not repeat:** a SubBudgetEditor; a second bar component; leftover math in the screen (call `project`); a Budget-only money format.

**After:** Tests if you add mapping helpers; typecheck. Walk 15k/12k on device or with fixtures. Audit.

---

## Product rules

- Cannot add Fruit until a Groceries **card** exists.
- Fruit copies **that card’s** grain, start, end.
- Sum of slices on **that parent** ≤ typed parent (integer). Failure notice names leftover rupees.
- Lowering parent below slice sum fails until slices change.
- No slices → parent counts **all** category txs vs typed amount.
- Groceries 15k + Fruit 12k → Fruit-only 12k; leftover 3k = no-sub + unbudgeted subs.
- Add Veg → Veg leaves leftover; leftover shrinks.
- Leftover 0 + other spend → parent **over** (not extra room on 15k). Other subs still do not fill Fruit.
- Fruit posting fills Fruit cards; fills a Groceries card **only if that card has no Fruit slice**.
- Two Groceries Month cards (Apr–Jun vs Jul–): Fruit on July copies July dates, caps against July amount, reserves Fruit only on July.
- Delete Fruit slice → Fruit spend returns to leftover.
- Parent group + is 36px primary-soft ring; **Linked** is not this ticket (leave a slot **under** + for 07 — do not put Linked beside the title).

Parent leftover caption when leftover ≠ typed: **Other · Unallocated of {typed amount}** (Settings amount format).

---

## Acceptance criteria

- [ ] Same editor as 05, parent-locked for sub create/edit/delete (no second form; delete still confirms)
- [ ] Inner cards reuse the 05 fill-row (bars, %, Start/End, dashed, tones)
- [ ] Sub cap / parent-below-sub-sum notices from assertWrite codes, owner-readable
- [ ] Leftover caption + over-at-zero leftover match `project`
- [ ] Group layout matches Subcategories (outer + inner), without importing sortable manage
- [ ] `/clean-maintainable-code` followed; tests and typecheck green

---

## Validation audit — Logic

- [ ] No slices: Groceries spent = Fruit + Veg + no-sub
- [ ] 15k Groceries + 12k Fruit: leftover fill 3k; leftover spent excludes Fruit; Fruit card is Fruit-only
- [ ] Veg slice moves Veg spend out of leftover and shrinks leftover fill
- [ ] Leftover 0 + Vegetables/no-sub spend → Groceries leftover **over**; Fruit card unchanged by those txs
- [ ] Month with Fruit + Year without Fruit: Fruit tx fills Month Fruit + Year Groceries, not Month leftover
- [ ] Fruit ₹20k vs Groceries ₹15k blocked; leftover named in the notice
- [ ] Fruit 2k + Veg 13k allowed; Veg 14k after Fruit 2k blocked
- [ ] Lower Groceries below slice sum blocked
- [ ] Cannot add Fruit with no parent card
- [ ] Fruit on July card does not cap/reserve April card
- [ ] Delete Fruit slice: leftover grows; Fruit spend returns to leftover
- [ ] Delete parent card: sub cards gone
- [ ] Settings delete sub-category: that slice rows gone; leftover would include those txs (hook from 04 still works)
- [ ] Integer leftover; no float; no divide-by-zero at leftover 0

## Validation audit — UI

- [ ] Subs are **inner cards**, not a text list
- [ ] Same fill-row as parent (emoji/name, %, spent/of fill, remain, bar, Start/End)
- [ ] Parent + is under the group header trailing actions; 36px primary-soft ring
- [ ] Caption **Other · Unallocated of {typed}** only when leftover ≠ typed
- [ ] One editor still (no Sub form)
- [ ] Overlay host; WarningDialog for cap errors
- [ ] No Linked sheet yet; do not place a fake Linked chip beside the title
- [ ] Settings Subcategories manage screen **unchanged** (Budget did not restyle it)
- [ ] Prototype HTML not copied
