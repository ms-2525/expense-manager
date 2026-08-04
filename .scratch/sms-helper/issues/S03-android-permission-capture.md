# S03 — Android permission + one-SMS capture

**What to build:** On Android, the first SMS-related entry asks in-app Yes/No, then the system SMS permission dialog. Deny/No → clear “permission not present” + Open system settings path. Thin capture adapter can **listen for one new SMS** (body + receivedAt) with **no** full-inbox re-query. iOS hides SMS entry points. Helper can report granted/not (status surface may be minimal until S05).

**Blocked by:** S01 — SMS helper store + keyword defaults

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` v1.5 §4, §7.6, §8 (capture only — notify is S04)  
**Prototype:** `prototype/sms-helper/` screens for ask dialog, empty permission, Helper status, Home fg banner cues

## Agent instructions (required)

1. Follow **`/clean-maintainable-code`**: use Expo/Android permission and SMS libraries where available; keep business rules out of the capture adapter; no custom permission framework.  
2. After implementation, **check Logic** (Yes→system dialog; No/Deny→empty + settings; one-SMS listen only; iOS hidden) **and UI** (in-app ask, empty state, Open settings — match prototype feel within app chrome).  
3. Do **not** post live notifications or open Add form yet (S04).

## Acceptance criteria

- [ ] In-app Yes/No before first system SMS permission prompt  
- [ ] Yes → Android system permission dialog  
- [ ] No or Deny → inbox/entry empty state + Open system settings  
- [ ] Foreground soft banner when permission missing (per PRD)  
- [ ] Capture adapter can receive **one** new SMS payload (body + receivedAt)  
- [ ] Live path does **not** full-inbox sync on each SMS  
- [ ] iOS: SMS Helper tile / Home SMS / account SMS icons hidden  
- [ ] Logic + UI verified on device/emulator where possible  

## Out of scope

System notification content, Add form pre-fill, inbox list, Full Rescan query.
