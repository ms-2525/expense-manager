# Cashback % suggestions — per-ticket agent workflow

Binding for tickets `01`–`04`. Do not skip. Do not start the next ticket until this one is audited and green.

**Spec:** `.scratch/cashback-rate-suggestions/spec.md`  
**Restore point:** `2d4b4b5` on `main`  
**This machine:** `npm.cmd test` and `npm.cmd run typecheck` — not `npm.ps1`. Jest: `node node_modules/jest/bin/jest.js` if `npx.ps1` is blocked.

Skills (mandatory): **`clean-maintainable-code`** and **`comprehensive-test-coverage`**.

---

## Start of every ticket (before any code)

1. Read `AGENTS.md`, `AI_LEDGER.md`, the spec (Locked + Seams + Implementation Decisions + this ticket’s stories), and **this ticket**.
2. Follow **`clean-maintainable-code` Phases 0–4** in the ticket thread:
   - Phase 0: one-line intent = this ticket’s “What to build”. Do not relitigate locked spec.
   - Phase 1: ledger + code-review-graph (product). If the graph is stale, `code-review-graph build`. Query importers/siblings named in the ticket. If the tool cannot run, declare it in the Before Checklist and use grep/`read_file` — do not fake graph analysis.
   - Phase 2: reuse the gold-standard siblings named in the ticket (SMS payee pills/hook, Cashback rates report, FieldLabel gear, CenteredOverlay).
   - Phase 3: risk Low/Medium; no DB wipe; no schema.
   - Phase 4: paste the **Before Checklist**. Exhaustive track from this ticket (logic and/or UI/UX). Checkpoint `2d4b4b5` + how to undo.
3. Record **`TICKET_START_SHA=$(git rev-parse HEAD)`** in the thread. Audit diffs this SHA…`HEAD` (plus unstaged) for *this ticket only*.
4. Do not implement a later ticket’s files “while you’re here”.

---

## During

- Smallest change through the layers the ticket names.
- Suggest **math only** in the domain function from ticket 01. Screens call it.
- Empty payee = **no-payee** bucket (not “category only”).
- Never `Modal` under keyboard-aware scroll.
- No second chip kit, no second matrix builder, no paint cache, no `features/*` folder.

**`comprehensive-test-coverage`:** logic and UI/UX on this feature are exhaustive (table-driven suggest tests; hook/chip/button states). No Detox/Appium. Track 2 only on ticket 04.

---

## End of every ticket (before claiming done)

1. **`clean-maintainable-code` Phases 6–7** + coverage skill completion block. Honest Checked vs NOT checked.
2. If any source file was created/edited/deleted: `code-review-graph build` in the project root (or declare the exact command if it cannot run).
3. Run:
   ```
   npm.cmd test
   npm.cmd run typecheck
   ```
   Both must pass.
4. **Sub-agent audit (mandatory, two parallel read-only sub-agents).** `spawn_subagent`. Do **not** implement in the auditors.

   **A. Spec auditor** (`subagent_type: "explore"`, `description: "[reviewer] ticket NN spec"`):
   - Diff: `git diff <TICKET_START_SHA>` plus unstaged/untracked for files this ticket owns.
   - Read this ticket + the spec sections it names.
   - Report: (a) missing/partial; (b) extra scope; (c) implemented but wrong. Quote the spec/ticket line. Under 400 words. No source edits.

   **B. Standards auditor** (`subagent_type: "explore"`, `description: "[reviewer] ticket NN standards"`):
   - Same diff.
   - Standards: `AGENTS.md` (layers, overlays, money, forms), `AI_LEDGER.md` hazards, this ticket’s “Do not”, `clean-maintainable-code` reuse/SoC.
   - Report: layering breaches, forks, suggest math in UI, nested Modal, Edit overwrite, category-only fallback. Under 400 words. No source edits.

5. Implementing agent **fixes every Spec missing/wrong item and every AGENTS.md layering/hazard break**, then re-runs tests + typecheck.
6. Paste a short **Ticket close** block:

   ```
   Ticket: NN
   Start SHA: …
   clean-maintainable-code: start checklist + end phases 6–7
   comprehensive-test-coverage: exhaustive track … / Track 2 …
   Tests: npm.cmd test / typecheck (pass/fail)
   code-review-graph rebuild: yes/no + result
   Spec audit: … (subagent id)
   Standards audit: … (subagent id)
   Open bugs after fix: none | list
   Next ticket allowed: yes/no
   ```

7. If you were given the end-to-end **IMPLEMENT-PROMPT**, start the next ticket in **this same conversation** (same A–F loop). Otherwise stop here; the next ticket is a new session.

---

## Done means

- Ticket checklist is ticked with evidence.
- Both audits have run.
- No open spec-missing or standards-break items.
- Ticket 04’s seven phone steps are written for the owner.
