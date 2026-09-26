# 01 — Lock today’s reconciled behaviour

**What to build:** No new screen and no new button. The automated tests record how the green reconciled tick works today, so later Bank check work cannot quietly change it. The owner’s app looks the same after this ticket.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**Spec:** `.scratch/bank-check/spec.md` (section “Hand tick vs Bank check tick” — the “today” half only)  
**Workflow:** `.scratch/bank-check/AGENT-WORKFLOW.md`

## Siblings to copy

- The existing reconciled flag on a transaction, and the tests that already cover search “reconciled yes / no”.
- Home and the account transaction list, where that flag draws the green tick.
- Excel and full backup, which already carry that flag and must keep doing so unchanged.

## Behaviour these tests must pin (pass on the current app)

- Ticking Reconciled on an income or expense, then opening that account’s list, shows the green tick. Unticking removes it.
- Ticking Reconciled on a transfer shows the tick on **both** accounts’ lists. Unticking removes it on both.
- Search can still include or exclude reconciled transactions the way it does today.
- Excel still does not apply a reconciled column on import, and still exports the flag the way it does today.
- Home’s last-transaction tick still follows that same flag.
- No Bank check button, table, or balance comparison exists yet.

## Do not

- Add a screen, a button, a schema change, or a second tick.
- Change production behaviour to make a new test pass. If a test fails, the test is wrong about today — fix the test, not the app.

## Verify

- [ ] The cases above are table-driven or clearly named, and they pass **before** any Bank check code exists.
- [ ] `npm.cmd test` and `npm.cmd run typecheck` pass.
- [ ] Devil’s-advocate verdict on this ticket is **Clear** (a test that fails on today’s app is a Blocker).
