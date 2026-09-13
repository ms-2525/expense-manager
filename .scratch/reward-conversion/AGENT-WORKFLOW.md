# Reward conversion — per-ticket agent workflow

Binding for tickets `01`–`08`. Do not skip. Do not start the next ticket until this one is audited and green.

**Spec:** `.scratch/reward-conversion/spec.md`  
**Module:** `features/rewardConversion/` (discardable; README host hooks)  
**Restore point:** `3222887` on `main`  
**This machine:** `npm.cmd test` and `npm.cmd run typecheck` — not `npm.ps1`

---

## Start of every ticket (before any code)

1. Read `AGENTS.md`, `AI_LEDGER.md`, the spec (Discardable module + Implementation Decisions + this ticket’s stories), and **this ticket**.
2. Follow the **`clean-maintainable-code`** skill **Phases 0–4** in the ticket thread:
   - Phase 0: one-line intent = this ticket’s “What to build”. Do not relitigate locked spec.
   - Phase 1: ledger + relevant files from this ticket’s file list.
   - Phase 2: reuse the gold-standard siblings named in the ticket.
   - Phase 3: risk — schema/data tickets are Medium; do not wipe the device DB.
   - Phase 4: paste the **Before Checklist** (Intent, sibling, files, risk, checkpoint `3222887` + how to undo, verification).
3. Record **`TICKET_START_SHA=$(git rev-parse HEAD)`** in the thread. Audit diffs this SHA…`HEAD` (plus unstaged) for *this ticket only*.
4. Do not implement a later ticket’s files “while you’re here”.

Windows note: `code-review-graph` may be missing. If so, declare it in the Before Checklist and use grep/`read_file` as the lower-confidence substitute — do not fake graph analysis.

---

## During

- Smallest change through the layers the ticket names.
- Feature code under `features/rewardConversion/`. Core edits only on **listed host hooks**.
- `domain/**` does not import this feature (money helpers take a number, default 100).
- No second cache, no second report engine, no Account-form field, no `transactionInputSchema` snapshot, no `transactions.account_id`.
- Do not copy prototype HTML into Expo.

---

## End of every ticket (before claiming done)

1. **`clean-maintainable-code` Phases 6–7:** tests at the ticket’s seams, honest Checked vs NOT checked, no ledger dump. Update `features/rewardConversion/README.md` host-hook list if this ticket added a core import.
2. Run:
   ```
   npm.cmd test
   npm.cmd run typecheck
   ```
   Both must pass. If a test file was not in scope, still do not leave the suite red.
3. **Sub-agent audit (mandatory, two parallel read-only sub-agents).** Use `spawn_subagent`. Do **not** implement in the auditors.

   **A. Spec auditor** (`subagent_type: "explore"`, `description: "[reviewer] ticket NN spec"`):
   - Diff: `git diff <TICKET_START_SHA>` plus unstaged/untracked for files this ticket owns.
   - Read this ticket + the spec sections it names.
   - Report: (a) ticket/spec requirements missing or partial; (b) extra scope; (c) implemented but wrong. Quote the spec/ticket line. Under 400 words. No source edits.

   **B. Standards auditor** (`subagent_type: "explore"`, `description: "[reviewer] ticket NN standards"`):
   - Same diff.
   - Standards: `AGENTS.md` (layers, money/dates, overlays, paint, Zod, features/* README), `AI_LEDGER.md` hazards that apply, this ticket’s “Do not”.
   - Report: layering breaches, forks of siblings, feature code dumped into `ui/components` instead of `features/rewardConversion`, domain importing the feature, missed host hook, wipe/CHECK, nested Modal under keyboard scroll. Under 400 words. No source edits.

4. Implementing agent **fixes every Spec missing/wrong item and every AGENTS.md layering/hazard break**, then re-runs `npm.cmd test` + `npm.cmd run typecheck`. Suggestions that do not violate AGENTS.md may wait.
5. Paste a short **Ticket close** block in the thread:

   ```
   Ticket: NN
   Start SHA: …
   clean-maintainable-code: start checklist + end phases 6–7
   Tests: npm.cmd test / typecheck (pass/fail)
   Spec audit: … (subagent id)
   Standards audit: … (subagent id)
   Open bugs after fix: none | list
   Next ticket allowed: yes/no
   ```

6. Stop. The next ticket is a new session of this workflow.

---

## Done means

- Ticket checklist is ticked with evidence (tests, file:line).
- Both audits have run.
- No open spec-missing or standards-break items.
- Flag-on + all values ₹1.00 has not leaked UI except the locked By-rate sort (only after ticket 05 exists).
- Discard story still holds: core 2-arg money helpers still exist; feature is still behind `features/rewardConversion/` + listed hosts.
