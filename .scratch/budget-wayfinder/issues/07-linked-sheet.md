# 07 — Linked N sheet

**What to build:** When a category has two or more budget cards, show **Linked N** **under** the parent group **+**. Tapping it opens an overlay **sheet** listing every wayfinder for that category. Each row follows **that grain’s section arrows**. Outside the visible box = dashed, no bar, % = —. Still tappable to the same editor. Open-ended overlap remains an error (no auto end).

**Blocked by:** 06 — Sub leftover inner cards

**Status:** ready-for-agent

**Parent spec:** `.scratch/budget-wayfinder/spec.md` (stories 38–48, 57, 80, 87, 89)  
**Code standard:** `/clean-maintainable-code` + issues README agent checklist — mandatory.

---

## Clean-maintainable-code (this ticket)

**Before:** Reuse 05/06 fill-row (or a compact row that **calls** the same spent/%/tone fields — do not rebuild matching). Linked is `CenteredOverlay` / OverlayHost, same as other sheets.

**During:** Smallest UI: chip + sheet. Count N = number of **parent** cards for that category (not inner subs). Do not add a new navigation stack page if a sheet matches the spec.

**Do not repeat:** a third card renderer; `Alert.alert`; Linked beside the title; auto-end logic “to be helpful.”

**After:** Typecheck. Walk two Groceries Month cards + Month vs Year. Audit.

---

## Product rules

- Linked chip only when **two or more** cards share the category (Month + Year, or Apr–Jun Month + Jul– Month).
- Chip sits **under** the parent **+**, not beside the name (Settings Subcategories + stays the first trailing action).
- Sheet rows: each uses **that row’s grain** visible box from the matching section arrows.
- Not covering the visible box → not-active chrome (dashed, no bar, —).
- Deleting Groceries·Month leaves Groceries·Year.
- Editing dates re-runs overlap (clearing an end on the first of two Month cards must fail if the second exists).

---

## Acceptance criteria

- [ ] Linked N under parent + when N≥2; hidden when only one card
- [ ] Overlay sheet; rows reuse project/sort fields; tap opens the **same** editor
- [ ] Each row respects its section’s arrows
- [ ] Not-active rows stay visible and tappable
- [ ] No auto-end; overlap notices unchanged
- [ ] `/clean-maintainable-code` followed; tests and typecheck green

---

## Validation audit — Logic

- [ ] Groceries Month + Groceries Year → Linked 2
- [ ] Apr–Jun ₹15k and 1 Jul ₹20k both listed; July arrow shows the July card active and the Apr–Jun card dashed
- [ ] Linked row not-active: spent 0, percent null, no bar
- [ ] Clearing end on the first card while the second exists fails with overlap (no write)
- [ ] Adding a second forever Month still errors with no auto end
- [ ] Delete Month: Year remains; Linked disappears if only one left
- [ ] Fruit slices are not extra Linked rows (Linked is parent cards)

## Validation audit — UI

- [ ] Linked sits **under** the +, not beside the title
- [ ] Sheet is OverlayHost / CenteredOverlay — not a nested phone Modal under scroll
- [ ] Dashed not-active matches list cards (not a different grey style)
- [ ] Same editor from tap-row
- [ ] No new chip component if an existing small chip/pill pattern fits
- [ ] Prototype HTML not copied
