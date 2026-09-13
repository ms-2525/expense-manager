# Prompt to paste in a new chat

Copy everything under the line. Attach **`/clean-maintainable-code`** in that chat.

---

Implement **SMS mappings** in this Expo Expense Manager app. This **replaces** silent SMS Autofill. It is **not** a second guesser beside Autofill.

Follow **`/clean-maintainable-code`** on every change (read `AI_LEDGER.md` first, reuse existing chrome and behaviour, smallest surgical edits, no extra npm packages, no new hex, no second paint cache).

You are the implementing agent. The owner is a non-coder. Do not invent a parallel design. Do not skip a ticket. Do not copy prototype HTML into Expo.

## What to follow (do not invent a parallel design)

1. Canonical spec: `.scratch/sms-mappings/spec.md`
2. Tickets **in order**: `.scratch/sms-mappings/issues/` — **01 → 02 → 03 → 04 → 05**. Index: `.scratch/sms-mappings/issues/README.md`
3. Chrome lock only (do **not** paste HTML): `prototype/sms-mappings/index.html`
4. App rules: `AGENTS.md` + `AI_LEDGER.md` + `docs/IMPLEMENTATION.md` + `docs/UI.md` + `ui/theme/tokens.ts`
5. Today’s Autofill (to **replace**, not keep): `features/smsAutofill/` + README discard hooks

## How to work

- **One ticket at a time.** Start at **01** only. Do not start the next ticket until the current ticket’s acceptance boxes are checked and tests are green.
- **TDD at the engine seam** for ticket **01** (parse, overlap, Analyse partition, winning fill) with dummy SMS bodies. Settings and SMS Add must later call that same engine — never re-implement match rules in a screen.
- **After every ticket, before the next:**
  1. Run that ticket’s tests, then `npm test` and `npm run typecheck`.
  2. Check every acceptance box on that ticket file. Failures are bugs in **this** ticket, not notes for later.
  3. Update `docs/IMPLEMENTATION.md` for anything user-visible in that ticket. Ticket **05** also updates `AI_LEDGER.md` and the feature README.
  4. In the chat, report: what changed, what you reused, commands run and results, remaining risks. Do not claim done without tests + typecheck.
- After **05**, leave Autofill gone and mappings as what ships.

## Seams (do not fork)

- **One mapping engine:** parse match text, overlap, Analyse (already mapped vs new), apply winning fill to an SMS body. Ticket 01 owns it. Store, live list, suggestions, and SMS New all call it.
- **Match language (from the prototype — keep this behaviour):**

```
parse: (word) or (word+word); groups comma-separated
AND = every term in a group is a whole-token match in the body
OR  = any group matching is enough
overlap: one group's term set is equal to, or a subset of, the other
  (swiggy) overlaps (swiggy+upi)
  (swiggy+upi) does not overlap (swiggy+neft)
winning rule: among live mappings that match, the matching group with the most terms wins
```

- **Merchant extract:** reuse today’s Autofill body-signal extract (UPI local-part, paid-to / spent-at). Weak residual tokens stay **off**. Generic “INR 500 debited…” is not a suggestion. Strip `[SMS Rcvd: …]` before extract.
- **SMS New seed:** replace `predictSmsAutofill` / `applySmsAutofillToSeed` at the existing host hook. Transfers stay unfilled. Amount / date / account stay on SMS Helper parse.
- **No dual-run:** do not keep observations / 90% / Relearn / “Remember this?” beside mappings. Ticket 05 retires Autofill UI; tickets 03–04 must not write a second learner.
- **Chrome:** Recurring-like list; Intelligence tile Android-only (hide on iOS like SMS Helper); `HeaderIconButton` sparkle + `add-outline`; `CenteredOverlay` + `selectSheetStyles` + `FormFooter` `safeArea={false}`; `WarningDialog` not `Alert.alert`; `listRefreshPaint` / `useSoftRefreshLoading`; tokens only.
- **Suggestions chrome (ticket 04):** Analyse on demand; changing the min dropdown clears results; Already mapped = one **dotted** box, collapsed by default, cards **inside** the box; Suggestions title centered with a line on each side; Category / Subcategory / Payee each in their own well; mixed values one per line; >3 → Show more **popup**; **N SMS** opens those txns; Add from mixed still works and lists mixed options on the form.

## Out of scope (never in a ticket)

SMS amount / date / account parse · keyword chips · LLM labelling · “Remember this?” on Save · iOS SMS · Excel of mappings · auto-creating payees/categories · min count of 1 · pasting prototype HTML into the app · a second state library · a second overlay/dialog/form system.

Start with **ticket 01** only. Then 02, 03, 04, 05.

---
