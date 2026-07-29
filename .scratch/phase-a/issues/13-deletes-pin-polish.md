# 13 — Delete account / wipe cloud / local wipe / PIN / polish

**PRD:** A12 · §§7.4–7.5, 9.4, 17, PIN on profile

## Problem Statement

Destructive actions and optional PIN must be safe, loud, and recoverable via export warnings. UI polish closes Phase A quality bar.

## Solution

Account delete: two warnings, urge Excel, cascade txs/transfers, recalc remaining. Cloud delete: urge export, type DELETE, wipe server, note local cache may remain. Local wipe: two warnings. Optional PIN (hashed) on app open. Polish: English, ₹ default, dark theme consistency, mode display (read-only).

## User Stories

1. As a user, I want to delete an account with two warnings, so that I do not wipe a ledger by accident.
2. As a user, I want the app to urge Excel backup before nuclear deletes, so that I can recover offline.
3. As an Online user, I want to delete my cloud account with a strong confirm, so that server data can be wiped on request.
4. As a user, I want to wipe all local data with two warnings, so that I can reset the device copy.
5. As a user, I want an optional PIN, so that casual phone access is harder.
6. As a user, I want consistent English dark UI and money colors, so that Phase A feels finished.

## Implementation Decisions

- Account delete §9.4: cascade including transfers touching account; recalc remaining.
- Cloud wipe §7.4; local wipe §7.5.
- PIN: hash in `pin_hash`; optional; lock on open.
- Do not implement Offline→Online migration wizard (later).
- Polish pass against §17 and §28.

## Testing Decisions

- Cascade delete + balance recalc on remaining accounts.
- Manual safety for cloud wipe on test project only.

## What to build (demoable)

All destructive paths + PIN + polish pass.

**Blocked by:** 03 — Accounts; 05 — Transactions; 11 — Online auth/sync (for cloud wipe)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Account delete: two warnings + urge Excel + cascade txs/transfers + recalc remaining
- [ ] Cloud account wipe: urge export + strong confirm (e.g. type DELETE) + server wipe + local cache messaging
- [ ] Local data wipe: two warnings; irreversible messaging
- [ ] Optional PIN hashed + lock UX on open
- [ ] Polish: English UI; default ₹; 2 decimals; dark theme consistency; mode shown read-only
- [ ] No silent success on destructive actions

## Out of Scope

Migration Offline→Online wizard; formal legal privacy copy (pre-launch open item); iOS polish priority.

## Further Notes

Completes Phase A acceptance: cloud delete path, account delete warnings, English/₹/UI bar.
