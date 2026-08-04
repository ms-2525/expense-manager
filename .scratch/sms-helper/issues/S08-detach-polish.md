# S08 — Detach SMS + polish

**What to build:** On edit, **Remove** SMS attachment → `sms_body` null, `status=manual`, clear **added** fingerprint (may re-suggest on later live/catch-up/Full Rescan). Long-press Add → transfer pre-fill rules. Confirm iOS hide + freemium Save block still correct end-to-end. Update `docs/IMPLEMENTATION.md` for shipped SMS surfaces.

**Blocked by:** S04 — Live notify → Add → Save; S06 — One SMS inbox

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` v1.5 §7.5, §9.3–§9.4, §15 checklist leftovers  
**Prototype:** screen **7** Remove SMS; long-press Add cue

## Agent instructions (required)

1. Follow **`/clean-maintainable-code`**: reuse existing edit form; no parallel detach path; keep fingerprint clear in storage; update IMPLEMENTATION.md as required by master PRD §0.  
2. After implementation, **check Logic** (detach clears added; re-suggest allowed; transfer long-press rules; freemium; iOS hidden) **and UI** (Remove on new+edit when attached; SMS below Remarks; transfer tip if shown).  
3. Do not expand scope into email/iOS SMS.

## Acceptance criteria

- [ ] Remove SMS on edit (and new when attached) → manual + clear body + clear added  
- [ ] Same SMS may reappear later if still matching filters  
- [ ] Long-press Add → transfer pre-fill per §9.3  
- [ ] Form type switch retains shared fields (already true — regression check)  
- [ ] iOS SMS UI remains hidden  
- [ ] Freemium still blocks on Save at limit  
- [ ] `docs/IMPLEMENTATION.md` updated for SMS Helper / inbox / live notify as shipped  
- [ ] Logic + UI verified; PRD §15 checklist items for this slice ticked or noted  

## Out of scope

New keyword groups, email parsing, boot auto-start, custom notification chrome.
