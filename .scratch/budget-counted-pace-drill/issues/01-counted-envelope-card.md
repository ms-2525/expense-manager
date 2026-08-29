# 01 — Counted envelope on the card

**What to build:** Credits must not enlarge Remaining. Card **Spent** is the running counted amount (never below 0). Remaining = typed fill minus that Spent. When the signed month net is negative and not that Spent, show it in brackets under Spent. % pill and bar use counted and the existing progress colours (not blue −54% while Remaining is the full envelope). Same walk on Expense, Income, and Investment. **No % sheet rewrite, no tap-drill rewrite, no Edit move.**

**Blocked by:** None — can start immediately.

**Status:** done

**Parent spec:** `.scratch/budget-counted-pace-drill/spec.md` (stories 1–17, 44–46, 51–58)  
**Code standard:** `/clean-maintainable-code` — mandatory.

---

## Seams

**`project` (only money engine):** after leftover matching in the clip, sort matching lines by **date then transaction id**, then:

```
counted = 0
rawNet = 0
for each line:
  rawNet += amountMinor
  counted = max(0, counted + amountMinor)
spentMinor = counted
rawNetMinor = rawNet
remainingMinor = fill − counted
percent / tone from counted (existing 75/90/over-cap and income rules)
```

Spend lines need transaction id for same-day order. No clock time. Transfers still never match. Leftover **which-line** rules unchanged.

**Card copy:** Spent shows `spentMinor`. Brackets only when `rawNetMinor < 0` and not equal to `spentMinor`. % / remaining / bar already read percent and tone — they follow counted once `project` does. Stop painting tappable % in primary blue; use the existing tone colour (matrix/Edit is ticket **02**; colour lock is this ticket so Day later does not flash blue).

Parked over-check stays unwired; update its tests if remaining fixtures change.

---

## Acceptance criteria

- [x] Screenshot case: ₹5,000 fill, signed net −₹2,654.65 → Spent ₹0, Remaining ₹5,000, brackets show the negative net, 0% in on-track colour
- [x] Then +₹1,000 expense → Spent ₹1,000, Remaining ₹4,000, Spent + Remaining = fill
- [x] Extra refund after spend hits 0 does not fund the next expense (counted restarts from 0)
- [x] Opening credits only → counted 0; leftover ₹0 fill + credits → Remaining ₹0, not a positive remaining
- [x] Income uses the same walk; transfers ignored
- [x] Same-day order is date then id; no time field
- [x] Brackets omitted when signed net already equals Spent
- [x] `%` uses tone colour, not primary blue
- [x] IMPLEMENTATION Budget row mentions counted remaining (short)
- [x] `/clean-maintainable-code`; tests + typecheck green

---

## Validation audit — Logic

- [x] Dummy `project` tests for stories 55–58 and leftover remaining with credits
- [x] Fill-copy tests for brackets vs no brackets
- [x] Existing leftover / 75/90 / refund-reduces tests updated to counted Spent (refund still reduces until 0)
- [x] Parked over-check tests green or updated; still not imported from Save

## Validation audit — UI

- [x] No pace-sheet column rewrite and no breakup overlay in this ticket
- [x] Card money line + optional bracket + remaining + % colour match `project` on a credit-heavy month
