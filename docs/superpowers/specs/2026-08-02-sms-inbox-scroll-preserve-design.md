# SMS inbox scroll preserve after Add — design

**Date:** 2026-08-02  
**Status:** Approved for implementation  
**Goal:** After Add → Save or Add → Cancel (leave the new-transaction form), return to the SMS inbox at the **same scroll offset**. Opening the inbox from Home or an account ledger always starts at the **top**.

## Decisions (locked)

| Topic | Choice |
|-------|--------|
| Preserve scroll when | Returning from `/transactions/new` via stack **back** (Save or form Cancel) |
| Start at top when | Opening inbox from Home or account ledger (`router.push` to `/sms-inbox`) |
| Mechanism | **Optimistic remove** of the saved fingerprint from in-memory candidates; rely on stack keeping the inbox mounted so native list scroll is unchanged |
| Scroll Y persistence | **No** — do not save/restore `contentOffset` (would break fresh opens and is unnecessary if the inbox stays mounted) |
| After Save list change | That one card disappears; list may shift by one row — expected |
| Form Cancel (no save) | No candidate change; `router.back()` only |
| Inbox row Cancel | Unchanged (already stays on inbox and removes the row) |

## Behavior

### A. Fresh open (must start at top)

| Entry | Navigation | Scroll |
|-------|------------|--------|
| Home SMS icon | `push('/sms-inbox')` | Top |
| Account ledger SMS icon | `push('/sms-inbox?accountId=…')` | Top |

No scroll offset may be restored across these opens.

### B. Round-trip from inbox Add

| Step | Behavior |
|------|----------|
| Tap Add / Add transfer on a card | `push` New transaction with `smsFingerprint` (existing) |
| Save succeeds | Persist txn + fingerprint `added` (existing); **then** remove that fingerprint from in-memory inbox candidates (and mark `added` in parse context); then leave via existing `router.back()` |
| Form Cancel / back without save | Leave via existing `router.back()`; candidates unchanged |
| Inbox after return | Same screen instance still mounted → **same scroll offset**; after Save, the saved card is already gone |

### C. Explicitly out of scope

- Saving/restoring scroll when leaving the inbox entirely (back to Home/ledger)
- Changing Home/account entry points
- Changing Cancel-on-card animation or batch cancel
- Guaranteeing scroll if the inbox route remounts (e.g. unusual stack reset) — not required

## Why scroll jumps today

On SMS Save, `app/transactions/new.tsx` calls `void refreshCatchUp()` after `saveSmsTransaction`. Catch-up **replaces** the whole `candidates` array. That full list rebuild can reset the SectionList to the top when the user returns. Form Cancel does not call catch-up, so scroll often already sticks — Save is the broken path.

## Architecture

### 1. `SmsProvider`: mark candidate added (optimistic)

Add a provider API next to `cancelCandidate`, e.g. `markCandidateAdded(fingerprint: string)`:

- Filter that fingerprint out of `candidates` (same shape as cancel’s list update).
- Update `parseContext.fingerprintStates[fingerprint] = 'added'` when context is present.
- **Do not** write SQLite here — `saveSmsTransaction` already upserts fingerprint `added`.
- Optional: `LayoutAnimation` like cancel (nice-to-have; not required for scroll).

Expose on `SmsContextValue` / `useSms()`.

### 2. New transaction SMS Save path

In `app/transactions/new.tsx`, after successful `saveSmsTransaction`:

1. Call `markCandidateAdded(smsCandidate.fingerprint)`.
2. **Do not** call `refreshCatchUp()` on this path (that full replace is what risks a top jump).

Keep attachment handling and leave/`router.back()` as today.

Foreground / permission catch-up elsewhere (AppState, permission grant) remains unchanged — those are not “return from Add.”

### 3. No inbox scroll plumbing

`app/sms-inbox.tsx` needs **no** scroll-offset ref, `scrollTo`, or focus restore. Fresh `push` mounts a new list at top; `back` from Add reuses the mounted list.

## Test plan (manual)

1. Home → SMS inbox → scroll mid-list → Add → **Cancel** form → still mid-list; card still present.
2. Same scroll → Add → **Save** → still mid-list (or shifted only by the removed row); saved card gone.
3. Leave inbox to Home → open SMS inbox again → **top**.
4. Account ledger → SMS inbox → **top**; repeat 1–2 with account-scoped inbox.
5. Cancel on a card (discard SMS) still works; scroll stays.

## Files (expected touch)

| File | Change |
|------|--------|
| `ui/sms/SmsProvider.tsx` | Add `markCandidateAdded`; export on context |
| `app/transactions/new.tsx` | After SMS save: `markCandidateAdded`; remove `void refreshCatchUp()` on that path |

## Non-goals

- Excel / full backup
- Notification-tap Add entry scroll (no inbox underneath — N/A)
- Automated Jest for scroll offset (manual plan above is enough)
