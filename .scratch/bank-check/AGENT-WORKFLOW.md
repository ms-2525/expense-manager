# Bank check — agent workflow

Binding for tickets `01`–`04`. One ticket at a time. Do not start the next until this one is green **and** its devil’s-advocate verdict is **Clear**.

**Spec:** `.scratch/bank-check/spec.md`  
**Skills:** `clean-maintainable-code`, `comprehensive-test-coverage`, `devils-advocate`.

This machine: `npm.cmd test` and `npm.cmd run typecheck`.

---

## Before any code

1. Read `AGENTS.md`, `AI_LEDGER.md`, the spec, and **this ticket only**.
2. Follow `clean-maintainable-code` Phases 0–4 in the thread. The one-line intent is this ticket’s “What to build”. Do not relitigate the spec.
3. Use code-review-graph if it is installed and the project graph is current. If it cannot run, say so in the Before Checklist and use search plus reading. Do not claim a graph analysis that did not happen.
4. Reuse the siblings named in the ticket. Money math stays in the money/domain layer. Screens do not re-sum balances.
5. Paste the Before Checklist. Name the exhaustive track (logic, data, and/or UI). Checkpoint is the git SHA at the start of the ticket, plus how to undo (revert that ticket’s commits).
6. Record `TICKET_START_SHA` and do not edit files a later ticket owns.

## While building

- Smallest change that completes **this** ticket’s acceptance list.
- No second balance formula, no second tick badge, no second dashed-button style, no new cache.
- Do not put bank-check rules inside a screen. The screen renders; the rule module decides match, gap, and which transaction is the top of that day.
- A date, an amount, and “one row per account per day” are checked at the save boundary.
- Save uses the same double-tap lock as other saves.
- The HTML preview is not source of truth.

## Tests

`comprehensive-test-coverage` applies. Logic, saved data, and visible card states on this feature are exhaustive. Use table-driven tests for the money cases. Do not add Detox, Appium, or a second test framework. A new test must fail before the behaviour exists, then pass — except ticket 01, whose tests must pass on today’s app **before** any feature code (they are the safety net).

## Before claiming the ticket done

1. `npm.cmd test` and `npm.cmd run typecheck` both pass.
2. Update `docs/IMPLEMENTATION.md` if the owner can see a change. Update `AI_LEDGER.md` only if a shared rule or schema contract changed.
3. If source files changed, run `code-review-graph build` or name the exact command you could not run.
4. Run `devils-advocate` on **this ticket only**. Read the diff from `TICKET_START_SHA` and re-run the smallest test command that would expose a false green. Do not start the next ticket on **Fix first** or **Stop**.
5. In the thread, separate Checked vs NOT checked, and give the owner numbered tap steps when something on screen changed. Ticket 01 has no new taps.

Ticket 04 is the whole-feature review. It does not add behaviour.
