# S01 — SMS helper store + keyword defaults

**What to build:** Persist the SMS helper store so the app can remember sync watermark, default global keyword chips, per-account keyword chips, and global Cancel/Added fingerprints — without any SMS UI yet. After this ticket, storage APIs (and schema) exist and are testable; defaults for expense/income/skip/currency-style chips are seeded for a user.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` v1.5 §12.2  
**Prototype:** N/A (store only)

## Agent instructions (required)

1. Follow **`/clean-maintainable-code`**: libraries first (Zod where validating shapes; date-fns for timestamps if needed); KISS/YAGNI; no reinvented persistence helpers; keep storage separate from UI; fail fast on bad writes.  
2. After implementation, **check Logic** (schema constraints, unique fingerprint, defaults present, watermark null = never synced) **and UI** (none expected — confirm Settings/Home unchanged / no regressions).  
3. Do **not** implement inbox, live notify, or parser UI in this ticket.

## Acceptance criteria

- [ ] Tables exist per PRD §12.2: `sms_sync_state`, `sms_helper_settings`, `sms_account_keywords`, `sms_fingerprint_state` (`UNIQUE(user_id, fingerprint)`; states `cancelled` \| `added`; no `account_id` on fingerprint rows)  
- [ ] Global keyword defaults can be loaded for a user (editable later in S05)  
- [ ] Account keyword chips can be written/read per account  
- [ ] Watermark row can be read/updated (`last_sms_sync_at` null until first successful sync window)  
- [ ] Cancel/Added fingerprint upsert/clear works in storage tests  
- [ ] Txn columns remain `status` + `sms_body` only (no fingerprint on transactions)  
- [ ] Schema bump / wipe practice matches team convention; storage tests green  
- [ ] Logic verified; no unintended UI regressions  

## Out of scope

Parser rules, Android SMS read, notifications, Settings SMS Helper screen, inbox.
