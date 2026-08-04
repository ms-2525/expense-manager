# S04 — Live notify → Add form → Save

**What to build:** When a new SMS becomes a candidate **with parsed amount**, post an **Android system tray** notification (title = amount · account if unique · date; body = SMS text / BigText). Tap or Add opens the **Add transaction** form with pre-fill + SMS attached. Save creates `status=sms`, stores `sms_body`, marks fingerprint **added**, advances watermark for that message. No amount → no notification. Freemium blocks on Save like manual.

**Blocked by:** S01 — SMS helper store; S02 — domain/sms parse; S03 — Android permission + capture

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` v1.5 §8, §9, §10, §11  
**Prototype:** screen **8** (system-tray shape); screens **6–7** (form + SMS attach)

## Agent instructions (required)

1. Follow **`/clean-maintainable-code`**: use `expo-notifications` (or equivalent) for system notifications — **no** custom RemoteViews / app-styled notification cards; reuse existing transaction form/create path; domain for parse; storage for fingerprint/watermark.  
2. After implementation, **check Logic** (one SMS only; notify only with amount; Cancel/Added honored; Save → sms + added; watermark advanced; freemium on Save) **and UI** (system notification payload matches §8; form pre-fill + SMS bubble below Remarks; Remove may wait for S08 if not trivial).  
3. Do **not** build Full Rescan / catch-up / shared inbox in this ticket.

## Acceptance criteria

- [ ] Amount-known candidate → system notification with title/body per §8  
- [ ] No custom Manrope/navy notification UI — system tray only  
- [ ] Tap / Add → Add form (not inbox-only)  
- [ ] Prefill: type guess, amount, date, account when unique; SMS attached  
- [ ] Save → `status=sms`, `sms_body` set, fingerprint **added**, candidate cannot reappear while linked  
- [ ] Watermark advanced for that SMS; no full-inbox re-query on notify  
- [ ] No amount → no live notification  
- [ ] Freemium: block on Save at limit (same as manual)  
- [ ] Logic + UI verified  

## Out of scope

SMS Helper chip editor, inbox list, catch-up, Full Rescan, detach polish (S08).
