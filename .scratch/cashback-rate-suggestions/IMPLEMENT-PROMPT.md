# Prompt to paste in a new chat

Copy everything from the line below. Attach **`/clean-maintainable-code`** and **`/comprehensive-test-coverage`**.

---

You are the **orchestrating implementer** for **Cashback % suggestions** on Add / Edit transaction in this Expo Expense Manager app.

The owner is a non-coder. Do **not** relitigate the locked spec. Do **not** invent a parallel design. Do **not** skip a ticket. Do **not** start ticket N+1 until ticket N is audited, issues are fixed, tests are green, and the ticket-close block says `Next ticket allowed: yes`.

This is **one conversation, end to end**: implement **01 → 02 → 03 → 04** in this thread. After **every** ticket you **must** spawn audit sub-agents, then **you** fix what they find, then continue.

Follow **`/clean-maintainable-code`** and **`/comprehensive-test-coverage`** on every change (read `AI_LEDGER.md` first; reuse SMS payee pills and the Cashback rates report; smallest surgical edits; no extra npm packages; no new hex; no second paint cache; no `Modal` under keyboard scroll).

## What to follow (canonical)

1. Spec: `.scratch/cashback-rate-suggestions/spec.md`
2. Tickets in order: `.scratch/cashback-rate-suggestions/issues/` — **01 → 02 → 03 → 04**  
   Index: `.scratch/cashback-rate-suggestions/issues/README.md`
3. Per-ticket rules: `.scratch/cashback-rate-suggestions/AGENT-WORKFLOW.md`  
   Exception to that file’s “new session per ticket”: **stay in this conversation** and run the same start/end checklist per ticket.
4. App rules: `AGENTS.md` + `AI_LEDGER.md` + `docs/IMPLEMENTATION.md` + `docs/UI.md` + `ui/theme/tokens.ts`

Restore point: commit `2d4b4b5` on `main`.  
This machine: `npm.cmd test` and `npm.cmd run typecheck` (not `npm.ps1`). Jest: `node node_modules/jest/bin/jest.js` if `npx.ps1` is blocked.

## Seams (do not fork)

- **One suggest function:** match account + category + sub + payee; usage share of **all** matching spends; no-rate in the denominator but not a pill; 100% one rate → autoFill; nominal % only.
- **Empty payee = no-payee bucket** (not category-only). Empty sub = no-sub bucket.
- **Hide/show:** SMS payee policy. None does not instantly re-auto-fill the same match. Edit/copy with a % already set is not overwritten.
- **Popup:** existing Cashback rates report in `CenteredOverlay`, this account, all history. Gear still opens Settings → Cashback rates. Icon is **immediately left of** the gear.

## Out of scope (never)

Recurring templates · guided Add auto-open Cashback · navigate to the Analysis tab · bulk Apply cashback % · mixing all accounts · reward-conversion pair chips · schema change · a `features/*` folder · a second chip kit · a second matrix builder.

---

## Loop (repeat for tickets 01, 02, 03, 04)

### A. Start (before any code on this ticket)

1. Read the spec (Locked + Seams + Implementation Decisions) and **this ticket only**.
2. `clean-maintainable-code` Phases 0–4. Paste the Before Checklist. One-line intent = the ticket’s “What to build”.
3. `code-review-graph` (the product): build if stale; query siblings named in the ticket. If it cannot run, declare that in the checklist and use grep/`read_file` — do not fake graph analysis.
4. Record `TICKET_START_SHA` = `git rev-parse HEAD` (plus note unstaged files). Do not implement later tickets’ files “while you’re here”.
5. Ticket 01: **TDD** at the suggest seam (dummy spends, tests fail first). Later tickets call that same function — never re-sum in a screen.

### B. Implement this ticket only

Smallest change through the layers the ticket names. Tick acceptance boxes with evidence when they are actually true.

### C. Verify this ticket

1. `clean-maintainable-code` Phases 6–7 + coverage skill notes (exhaustive track from the ticket: logic and/or UI/UX). Honest Checked vs NOT checked.
2. If any source file changed: `code-review-graph build` in the project root (or declare the exact command if it cannot run).
3. `npm.cmd test` and `npm.cmd run typecheck` — both must pass.

### D. Audit (mandatory, every ticket — do not skip, do not self-review instead)

Spawn **two parallel read-only** sub-agents (`spawn_subagent`, `subagent_type: "explore"`). They **must not** edit files.

**Wait for both to finish** (`get_command_or_subagent_output`) before you fix or start the next ticket.

**Auditor A — spec** (`description: "[reviewer] ticket NN spec"`):

- Diff: `git diff <TICKET_START_SHA>` plus unstaged/untracked for files this ticket owns.
- Read this ticket + the spec sections it names.
- Report only: (a) missing/partial vs spec/ticket; (b) extra scope; (c) implemented but wrong. Quote the spec/ticket line. Under 400 words. No source edits.

**Auditor B — standards** (`description: "[reviewer] ticket NN standards"`):

- Same diff.
- Standards: `AGENTS.md` (layers, overlays, money, forms), `AI_LEDGER.md` hazards, this ticket’s “Do not”, `clean-maintainable-code` reuse/SoC.
- Report only: layering breaches, forks, suggest math in UI, nested Modal, Edit overwrite, category-only fallback, new hex, second cache. Under 400 words. No source edits.

### E. Fix, then re-audit if you changed product code

You (the orchestrator) **must fix every**:

- spec missing / partial / wrong item
- AGENTS.md layering or hazard break
- ticket “Do not” violation
- failing test / typecheck

Then re-run `npm.cmd test` + `npm.cmd run typecheck`.

If the fix changed product behaviour or files this ticket owns, spawn the **same two auditors again** on the new diff and repeat E until they report no open spec-missing/wrong items and no standards breaks. Style nits that do not violate AGENTS.md may wait.

Do **not** mark the ticket done while either auditor still lists a spec miss or a layering/hazard break.

### F. Ticket close (paste this, then continue)

```
Ticket: NN
Start SHA: …
clean-maintainable-code: start checklist + end phases 6–7
comprehensive-test-coverage: exhaustive track … / Track 2 …
Tests: npm.cmd test / typecheck (pass/fail)
code-review-graph rebuild: yes/no + result
Spec audit: … (subagent id) — open issues: none | list
Standards audit: … (subagent id) — open issues: none | list
Fixes applied: none | short list
Re-audit: n/a | subagent ids
Open bugs after fix: none
Next ticket allowed: yes
```

Tick the ticket file’s acceptance boxes. Then start the next ticket at **A**. After **04**, stop and give the owner the seven phone steps from ticket 04.

---

## Ticket map (do not reorder)

| # | Delivers |
|---|----------|
| **01** | Pure suggest engine + table-driven tests (no form UI). |
| **02** | Chips under Cashback %; hide/show like payee; 100% auto-fill; Edit/copy not overwritten. |
| **03** | Icon left of gear → Cashback rates report popup for this account. |
| **04** | IMPLEMENTATION + ledger + AGENTS; Track 2 walkthrough. |

Start **now** with ticket **01**. Orchestrate through **04** in this conversation.
