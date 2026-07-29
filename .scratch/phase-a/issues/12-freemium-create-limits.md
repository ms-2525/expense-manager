# 12 — Freemium create limits + paywall stubs

**PRD:** A11 · §15, profile freemium columns §27.2, Settings tile optional §12.10  
**Blocked by:** 05 — Transactions; 09 — Excel; 10 — Recurring  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.13**

## Problem Statement

The product is freemium by lifetime creates. Without counting and blocks, free tier and future paywall cannot work.

## Solution

Count creates: manual save, each import row, each recurring occurrence. Do not count edits, deletes, reconcile, master CRUD. At limit: block creates; allow views/edits. Config N; dev flag to disable. Import and catch-up: if batch would exceed remaining → none of that batch / block entire import. Paywall UI stub only; RevenueCat later.

## User Stories

1. As a free user, I want a create limit, so that the product can monetize later.
2. As a free user, I want edits free when over limit, so that I can still fix history.
3. As a free user, I want import blocked entirely when rows exceed remaining, so that I do not get partial imports.
4. As a free user, I want catch-up to post none of a batch if over limit, so that limits stay fair.
5. As a developer, I want a dev flag to disable limits, so that testing is not painful.
6. As a user at limit, I want a clear paywall placeholder, so that I understand why create is blocked.

## Implementation Decisions

- **Library-first (§5.8 / §19.1):** pure domain module — no billing SDK yet. RevenueCat (or chosen IAP lib) is later; compare providers when monetization ships.
- Domain: `domain/freemium` owns counting and checks.
- Wire into manual create (05 path), import (09), catch-up (10).
- `lifetime_creates_used`, `lifetime_creates_limit`, `plan_tier` on profile.
- Subscribed tier bypasses limit (plan_tier).
- No RevenueCat in this ticket.

## Testing Decisions

- What counts vs not; block at limit; import whole-file block; catch-up batch none.
- Pure domain tests.

## What to build (demoable)

Limits enforced on create/import/catch-up; paywall stub; dev disable. Subscription/status may appear as a Settings **About** tile summary (§12.10) without expanding paywall chrome on root.

## Acceptance criteria

- [ ] lifetime_creates_used / limit / plan_tier behaviour
- [ ] Counts: manual save, import row, recurring occurrence
- [ ] Does not count: edits, deletes, reconcile toggle, master CRUD
- [ ] At limit: block creates; allow views/edits
- [ ] Import over remaining → block entire import
- [ ] Catch-up batch would exceed → post none of that batch; prompt subscribe (stub)
- [ ] Dev flag disables limits
- [ ] Paywall placeholder UI (no real billing)
- [ ] Any Settings exposure is a **tile / detail**, not root option dump (§12.10)

## Out of Scope

RevenueCat, Play Billing, price configuration UI beyond constants.

## Further Notes

Replace stubs in 09/10 with real freemium calls here.
