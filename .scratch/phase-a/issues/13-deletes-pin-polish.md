# 13 — Deletes polish + local wipe (+ cloud wipe later)

**PRD:** A12 · §§7.4–7.5, 9.4, 12.10, 17, 28, 28.13  
**Blocked by:** 03 — Accounts; 05 — Transactions; **11** — Online (cloud wipe only)  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.17**  
**PIN moved to:** [12a-app-pin.md](./12a-app-pin.md) — **do not implement PIN here**

## Problem Statement

Destructive actions must stay safe and loud. Account delete already has two-step warnings in places; local wipe / Settings danger IA and polish may still be incomplete. Cloud wipe waits on Online (**11**).

## Solution (this ticket only)

- Finish **account delete** honesty if any gaps remain (urge Excel/full backup, cascade, balance recalc).  
- **Local data wipe** with two warnings (if not fully owned by **12A** forgot-PIN wipe — share one wipe seam).  
- **Cloud wipe** only when **11** exists (urge export, type DELETE, server wipe messaging).  
- Light **polish** pass: remaining system Alerts → WarningDialog where product-facing; Settings danger tiles §12.10; no second UI system.

## User Stories

1. As a user, I want account delete with two warnings and backup urge, so that I do not wipe a ledger by accident.  
2. As a user, I want local wipe with two warnings, so that I can reset this device copy.  
3. As an Online user (after **11**), I want cloud account wipe with strong confirm.  

## Implementation Decisions

- **PIN is out of scope** — shipped or owned by **12A**.  
- Prefer one shared local-wipe helper used by Settings danger + **12A** Forgot PIN.  
- Cloud path soft-blocked until **11**.  
- Library-first / `docs/UI.md` — no new dialog system.

## Acceptance criteria

- [ ] Account delete: two warnings + backup urge + cascade + recalc (close gaps vs as-built)
- [ ] Local wipe: two warnings; irreversible messaging; shared with 12A if both ship
- [ ] Cloud wipe: implemented only with **11**; otherwise document deferred
- [ ] No PIN work in this ticket
- [ ] Polish: product-facing Alerts → in-app dialogs where still stubbed
- [ ] `docs/IMPLEMENTATION.md` updated

## Out of Scope

- App PIN (**12A**)
- Freemium (**12**)
- Offline→Online migration wizard
- Formal legal privacy copy

## Further Notes

Phase A offline launch can ship **12** + **12A** without this ticket’s cloud slice.
