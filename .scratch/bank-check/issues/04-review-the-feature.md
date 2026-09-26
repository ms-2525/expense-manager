# 04 — Review Bank check before calling it done

**What to build:** No new behaviour. A review of tickets 01–03 against the spec. The feature is finished only when today’s reconciled habit still works and the new screen matches the locked preview.

**Blocked by:** 03 — Tick the top transaction of that day

**Status:** ready-for-agent

**Spec:** `.scratch/bank-check/spec.md` (all of it)  
**Workflow:** `.scratch/bank-check/AGENT-WORKFLOW.md`  
**Skill:** `devils-advocate` — review only. Do not implement in this ticket. If the verdict is **Fix first** or **Stop**, say what the owner would notice and leave the fixes to a return to ticket 02 or 03. Do not open a fifth feature.

## What the review must re-check

- With no saved bank days, hand ticks, transfer ticks on both accounts, search, Home, and Excel match ticket 01.
- Bank check is the last button on the account page. Recent Transactions did not move.
- Match is a green card with centered **Reconciled**. Mismatch is a red card with the centered gap and no “Reconciled off”.
- The popup shows an existing amount and updates that day instead of adding a second row.
- A date before opening cannot be saved.
- The ticked transaction is the top row of that calendar day on that account only.
- Delete or a mismatch removes only the Bank check tick. A hand tick stays.
- Full backup restore brings saved days back. An old database still opens. Excel is unchanged.
- The balance on the card is the balance the account screen already shows for that date.

## Verify

- [ ] `npm.cmd test` and `npm.cmd run typecheck` were re-run in this review, not copied from an earlier claim.
- [ ] Devil’s-advocate verdict is **Clear**, or this ticket stays open with the blockers named in everyday words.
- [ ] Owner tap steps are written for one bank account and one transfer: save a matching day, see the top row tick, open the other account and see no new tick, delete the day, see a hand tick still on and the Bank check tick gone.
