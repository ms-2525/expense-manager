# 04 — Docs, ledger, owner walkthrough

**What to build:** As-built docs match the phone: Cashback % chips, auto-fill, None restore, report button + popup. Ledger/AGENTS hazard so a later agent does not auto-fill after None or match “category only” when payee is empty.

**Blocked by:** 03 — Report button left of gear + popup

**Status:** ready-for-agent

**Parent spec:** `.scratch/cashback-rate-suggestions/spec.md`  
**Workflow:** `.scratch/cashback-rate-suggestions/AGENT-WORKFLOW.md`  
**Exhaustive track:** none new (docs). **Track 2** owner walkthrough required in the ticket close.

## Files this ticket owns

- `docs/IMPLEMENTATION.md` — transaction form Cashback % row + master gears
- `AI_LEDGER.md` — suggest engine + payee-like hide/show + no re-auto-fill after None (in place, not a dated log)
- `AGENTS.md` hazard row if the ledger hazard belongs on the agent cheat sheet
- Ticket checklists 01–03 still true (spot-check; do not rewrite product code unless a doc/code lie)

## Verify

- [x] IMPLEMENTATION describes chips `5% (~70%)`, four-way match, auto-fill 100%, None restore, left-of-gear popup
- [x] Recurring / transfers / guided-add skip still documented as unchanged
- [x] Ledger/AGENTS: do not re-sum in the screen; empty payee = no-payee bucket; Edit does not overwrite
- [x] `npm.cmd test` + `npm.cmd run typecheck` green — 492 suites / 3382 tests; tsc exit 0
- [x] Track 2 steps pasted in the ticket close (below)
- [x] Two audits pasted; open bugs none — spec `01a0bd97-7083-74f1-959a-2159e09d6f56`; standards `01a0bd97-7083-74f1-959a-2161ec830896`

**Track 2 — owner walkthrough (do these on the phone):**

1. Add expense on a card that has mixed history for one cat/sub/payee (some 1%, some 5%, some blank). Confirm chips under Cashback % show the rates with `(~N%)`, blank not listed, most-used first.
2. Tap a chip → field fills, chips hide. Set None → chips return, field empty (not auto-filled if mixed).
3. Add a spend whose history is **only** one rate → field auto-fills. Set None → one chip shows, field stays empty until you tap.
4. Edit a spend that already has a % → that % stays; chips hidden until None.
5. Change **account** or **payee** → chips follow the new four-way match (no payee uses the no-payee bucket).
6. Tap the **new icon left of the gear** → cashback rates report popup for this account → close → still on the form. Gear still opens Settings → Cashback rates.
7. Switch type to Transfer → Cashback % (chips + new button) gone.

**Demo:** Docs match those seven taps.