# 12 — Freemium create limits + unlock code

**PRD:** A11 · §15, profile freemium columns §27.2, Settings IA §12.10 / §28.7  
**Blocked by:** 05, 09, 10, 14 (SMS Save path), 16 (attachment mutate gate already exists)  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.17** + owner locks below  
**Offline only:** Ticket **11** (Online / Play account) is **out of scope** for this pass. App stays local SQLite.

## Problem Statement

Create paths (manual, Excel, recurring, SMS) are unlimited stubs. Free users need a hard create cap; Premium users need a temporary unlock until real Play Billing ships later.

## Owner locks (2026-08-02)

| Item | Lock |
|------|------|
| Model | Free create limit + **Settings unlock code** (not RevenueCat yet) |
| Free max | **100** transaction **rows currently in DB** |
| Delete | Removes the row → **frees a slot** |
| Unlock code | Exactly **`unlock`** (case-sensitive as typed; trim whitespace) → `plan_tier = subscribed` |
| Play Billing / RevenueCat | **Later** — not this ticket |
| Online / ticket 11 | **Not required** |

## Solution

Wire real freemium checks through every create path. Free: block when current transaction count ≥ 100 (or remaining &lt; needed for a batch). Premium (`plan_tier = subscribed`): unlimited creates + attachment mutate allowed. Settings shows Free/remaining or Premium, plus **Enter code**. Wrong code → clear error; success → Premium. No live IAP.

## What counts / does not

| Counts toward free max | Does **not** count |
|------------------------|--------------------|
| Manual Save (new row) | Edits |
| Each Excel **transaction** import row | Reconcile toggle |
| Each recurring Accept / Edit-Save occurrence | Master CRUD (incl. Excel masters import) |
| Each SMS Save | Attachment file bytes / zip |

At limit: block **Save** / over-limit **import** (whole file) / catch-up batch that would exceed (post **none** of that batch). Views + edits stay allowed. SMS may open form; block on Save.

## As-built hooks to replace (do not invent parallel APIs)

- `storage/local/freemium.ts` — `getTransactionCreateAllowance` stub (`remaining: null`)
- `importExport/excel/freemium.ts` — import allowance stub
- Recurring Accept path already calls allowance
- SMS Save / attachment mutate: use real `plan_tier` (today many UI paths hardcode `subscribed`)
- Profile columns already exist: `lifetime_creates_used` / `lifetime_creates_limit` / `plan_tier` — prefer **current row count** for remaining (PRD §15); keep columns honest for backup/restore (`lifetime_creates_used` may be derived or unused — document in `docs/IMPLEMENTATION.md`)

## Settings (thin)

- New or repurposed tile under an appropriate group (e.g. Data or Display — **not** root option dump): **Plan** / **Premium**
- Free: show remaining creates (e.g. `37 of 100 left`)
- Premium: show **Premium** (unlocked)
- **Enter code** → text field + submit; success sets subscribed
- No price UI, no Play store button required in this ticket (optional muted “Play subscription later” tip OK)

## Implementation Decisions

- **Library-first:** pure `domain/freemium` for block math; storage reads count + plan_tier; no billing SDK
- One allowance API used by manual create, Excel import, recurring, SMS Save
- Attachment mutate: `canMutateAttachments(planTier)` already free vs subscribed — stop hardcoding subscribed in UI
- Dev: keep/flag to disable limits for testing (optional; unlock code alone may suffice)
- Match `docs/UI.md` Settings tiles + WarningDialog/notice patterns

## Testing Decisions

- Remaining = limit − current txn count (delete frees slot)
- Block at 100; Premium bypasses
- Import needing more than remaining → whole import blocked
- Catch-up batch over remaining → post none + subscribe/unlock prompt
- Code `unlock` → subscribed; wrong code fails; SMS/manual Save respect tier
- Attachment add/delete blocked on free, allowed on Premium

## Acceptance criteria

- [ ] Free max **100** current transaction rows; delete frees slot
- [ ] Counts: manual, Excel txn rows, recurring posts, SMS Save
- [ ] Does not count: edits, reconcile, masters
- [ ] At limit: block creates; allow views/edits
- [ ] Import over remaining → block entire import
- [ ] Catch-up over remaining → post none of batch + clear prompt
- [ ] Unlock code **`unlock`** sets Premium; Settings shows Free remaining or Premium
- [ ] Attachment mutate uses real `plan_tier` (not hardcoded subscribed)
- [ ] No RevenueCat / Play Billing
- [ ] `docs/IMPLEMENTATION.md` updated

## Out of Scope

- Ticket **11** Online auth/sync
- RevenueCat / Google Play Billing / real prices
- Ticket **12A** App PIN (separate)
- Rest of ticket **13** (cloud wipe, polish dump)

## Further Notes

Replace unlimited stubs in 09/10/14/16 paths here. When Play Billing ships later, keep `plan_tier` and swap unlock-code UI for store purchase (retire or hide code).
