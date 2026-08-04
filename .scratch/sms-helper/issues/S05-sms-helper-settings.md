# S05 — SMS Helper settings (keywords + permission status)

**What to build:** Settings → Intelligence → **SMS Helper** is the only place to configure global and per-account keyword chips and to see SMS permission granted/not. UI matches prototype density: section + chips, per-section +, × remove, account keyword wells (including zero-chip empty copy). Full Rescan button may be present but can no-op or stub until S07 (label should still say 90 days ∩ max 100 / restores Cancelled).

**Blocked by:** S01 — SMS helper store + keyword defaults

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` v1.5 §5.1, §4 (Helper status)  
**Prototype:** screen **3** SMS Helper

## Agent instructions (required)

1. Follow **`/clean-maintainable-code`**: reuse existing Settings tile/group patterns, soft footers, and chip/list primitives where the app already has them; no parallel Settings design system; keep keyword persistence in storage, not in component state only.  
2. After implementation, **check Logic** (chips persist; permission status honest; account with 0 chips saved correctly) **and UI** (matches prototype screen 3 within app theme — Manrope, dark finance chrome).  
3. Do **not** implement Full Rescan behaviour here if S07 not done — stub OK.

## Acceptance criteria

- [ ] Settings → Intelligence → SMS Helper tile opens helper screen  
- [ ] Permission status always visible (granted / not)  
- [ ] Global keyword groups editable (expense/income/skip/currency as per PRD defaults)  
- [ ] Per-account keyword chips add/remove; empty account shows unmapped-inbox hint  
- [ ] Changes persist via S01 storage  
- [ ] iOS: tile hidden  
- [ ] Logic + UI verified  

## Out of scope

Inbox list, live notify, catch-up/Full Rescan implementation (wire in S07).
