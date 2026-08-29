# Prompt to paste in a new chat

Copy everything under the line. Attach **`/clean-maintainable-code`** in that chat.

---

Implement the **Budget counted envelope, pace, and category drill** in this Expo Expense Manager app. Budget / Wayfinder already ships. This is **not** a rewrite.

Follow **`/clean-maintainable-code`** on every change (read `AI_LEDGER.md` first, reuse existing chrome and behaviour, smallest surgical edits, no forks, no extra npm packages, no new hex, no second paint cache, no schema bump).

You are the implementing agent. The owner is a non-coder. Do not invent a parallel design. Do not skip a ticket’s Logic or UI audit.

## What to follow (do not invent a parallel design)

1. Canonical spec: `.scratch/budget-counted-pace-drill/spec.md` (grill locks: counted remaining never below 0; Spent = counted; brackets when signed net is negative and differs; % in fill-bar colours; pace = this grain + smaller including Day; Edit on % not ⋮; parent/leftover breakup then **all** postings in the time box; day pills like Transactions tab).
2. Tickets **in order**: `.scratch/budget-counted-pace-drill/issues/` — **01 → 02 → 03**. README: `.scratch/budget-counted-pace-drill/README.md`.
3. Docs mirror: `docs/superpowers/specs/2026-08-29-budget-counted-pace-drill.md`
4. Shipped Wayfinder (do not reopen): `.scratch/budget-wayfinder/spec.md`
5. App rules: `AGENTS.md` + `AI_LEDGER.md` + `docs/UI.md` + `ui/theme/tokens.ts` + `features/budget/README.md`

## How to work

- **One ticket at a time.** Start at **01** only. Do **not** start 02 until 01’s audits are done. Do **not** start 03 until 02’s audits are done. Do **not** run 02 and 03 in parallel (both touch the Budget screen).
- **After every ticket, before the next:**
  1. Run that ticket’s tests, then `npm test` and `npm run typecheck`.
  2. Complete **Validation audit — Logic** and **Validation audit — UI** on that ticket file (check the boxes). Failures are bugs in **this** ticket, not notes for later.
  3. Update `docs/IMPLEMENTATION.md` for anything user-visible in that ticket. Ticket **03** also updates `features/budget/README.md` and the Budget cell in `AI_LEDGER.md`.
  4. In the chat, report: what changed, what you reused, commands run and results, remaining risks. Do not claim done without the audit + tests.
- After **03**, run the owner 5-step phone check in the spec Further Notes (or say you could not run the app and what tests covered instead).

## Seams (do not fork)

- One **`project`**: leftover matching unchanged; counted walk + raw net; remaining / % / tone from counted. Sort matching lines by **date then transaction id**. No clock time.
- One **`budgetPaceRows`**: this grain + smaller; averages from counted; today in elapsed and remaining.
- Lists: leftover matching; **not** counted-only. Day chrome = shared `LedgerDaySectionHeader` + `buildDaySections`. Analysis transaction-sheet hosts stay flat amount-desc.
- Card brackets: muted subtext under Spent; only when signed net is negative and not equal to Spent.
- % colour: existing tone helper, **not** primary blue when tappable.
- Edit: % overlay footer, same primary **Edit budget** chip as today’s transaction sheet; overlay already padded (`safeArea={false}`). ⋮ stays Add sub-category / Linked. Leftover has no Edit.
- Breakup overlay: `CenteredOverlay` + `selectSheetStyles` pad/title; dashed **Show all** (`DashedFieldButton`). Never nest `Modal` under keyboard scroll. Do not nest a SectionList inside the overlay scroller — headers + cards in that scroll.

## Out of scope (never in a ticket)

Save warnings · prorate · clock time · Edit on ⋮ · leftover Edit · Analysis drill restyle · Budget paint cache · schema bump · transfer budgets · wiring `wouldExceedBudgets`.

Start with **ticket 01** only. Then 02, then 03.

---
