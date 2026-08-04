# 07 — SMS fingerprint identity: live ≡ inbox rescan

**What to build:** The same device SMS keeps one durable identity whether it arrived on the live listener or via Soft/Hard inbox refresh. Cancel, added, and notification keys must not diverge between `hash:…` and `dev:…` for the same message.

**Blocked by:** None — can start immediately.

**Status:** done

## Approach (implemented)

**Enrich before fingerprint on the live path** (`processLiveSms` → `enrichLiveSmsFromInbox` before parse). When enrich adds `deviceSmsId`, **migrate** any existing `hash:…` Cancel/Added row to `dev:{_id}` via `migrateSmsFingerprintState`. Parse also **falls back** to the hash alias via `fingerprintStateForMessage` so a cancelled live hash still hides the inbox `dev:` row after Soft/Hard rescan even if migration did not run (enrich failure). Notification body-key dedupe unchanged.

## Acceptance criteria

- [x] Live path prefers durable device id (enrich before fingerprint, or migrate hash→dev state when enrich succeeds — pick one coherent approach and document it in the ticket comments when done).
- [x] Cancelling or adding on a live-originated candidate still hides that SMS after Soft/Hard refresh.
- [x] Notification dedupe keys remain stable across enrich races (existing body-key idea may stay; fingerprint state must not double-show).
- [x] Domain fingerprint contract (comment + behaviour) matches the real hash inputs.
- [x] Unit/integration-style tests cover: enrich failure recovery or migration; live then rescan does not resurrect a cancelled candidate.
- [x] Relevant tests / typecheck green.

## Explicit non-goals

- Showing parse cautions on the Add form (ticket 08).
- Rewriting Soft/Hard UX chrome or PRD copy sync.
- Changing the 90-day / 100-message rescan window.
