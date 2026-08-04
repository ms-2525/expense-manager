# 07 — SMS scope/dup + notification permission DRY

**What to build:** One helper for candidate scope + duplicate reflag used by sync and UI; one ensure-notification-permission API used by capture and `ui/sms` — so flags and permission prompts cannot drift.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Sync and inbox UI share one scope + duplicate reflag path (pipeline `scopeFilter` no longer dead / reimplemented differently in UI).
- [ ] Single notification-permission ensure used from both capture and UI layers (wrappers collapse).
- [ ] Soft/Hard / live candidate behaviour unchanged in product terms.
- [ ] Unit tests for the shared helpers.
- [ ] Relevant tests / typecheck green.

## Explicit non-goals

- Soft/Hard PRD chrome unification (low).
- Changing 90-day / 100-message windows.
- Fingerprint identity (already done in high 07).
