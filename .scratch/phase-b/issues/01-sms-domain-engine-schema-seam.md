# 01 — SMS domain engine + schema seam

**What to build:** The app can parse bank/UPI-style SMS text into structured candidates (type guess, amount, date, account match, fingerprint, duplicate flag) and persist SMS-related data on transactions and in local settings — all testable without UI.

**Blocked by:** None — can start immediately

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` §§6, 12, 13 · master `PRD/PRD.md` §10.11, §27  
**Clean-code:** `/clean-maintainable-code` · master §5.8 library-first

**Partially done in app (2026-08-01):** schema v12 already allows `transactions.status = 'sms'` and nullable `sms_body`; `Transaction` type + storage read/write include `smsBody`. **Still required in this ticket:** `sms_fingerprint`, `sms_received_at`, SMS helper settings persistence, and full `domain/sms` pipeline.

## Implementation Decisions

- **Library-first parsing:** Evaluate maintained SMS text helpers (e.g. `transaction-sms-parser` or equivalent). If one fits Indian bank/UPI samples, use it **behind** a narrow `domain/sms` API for amount/date extraction. **Do not** paste 200+ lines of custom regex in UI or storage. Product-owned **keyword gate** (skip / expense / income / currency chips) stays in domain code regardless of library.
- **Dates:** Parsed SMS dates normalize through **`domain/dates`** (date-fns only). No parallel date math in the SMS module.
- **Amounts:** Parsed amounts convert to **minor units** via **`domain/money`** helpers — same storage shape as manual transactions.
- **Pure domain:** `domain/sms` accepts plain inputs (body, receivedAt ISO, settings object, account keyword map, existing transaction fingerprints for duplicate check) and returns typed candidates. **No** React, SQLite, or Android imports in domain.
- **Types:** Export explicit types (`SmsCandidate`, `SmsKeywordSettings`, `SmsParseResult`, etc.) so storage and UI do not guess shapes.
- **Storage boundary:** Load/save SMS settings through `storage/local` with **Zod** validation on read/write. Fail fast on corrupt JSON — do not propagate bad chip lists silently.
- **Schema:** Single migration extending `transactions` (`status` includes `sms`; nullable `sms_body`, `sms_received_at`, `sms_fingerprint`). Reuse existing transaction CRUD — extend create/update input types; **do not** duplicate insert SQL paths.
- **Seeds:** Indian default keyword chips live in one seed module (same spirit as `masterSeeds.ts`) — not hardcoded in screens.
- **KISS:** No candidate cache orchestration beyond what persistence needs for this ticket; full rescan UX lands in **03**.
- **Duplicate check:** Compare candidate date + amount minor against existing transactions in domain or via injected id+date+amount list — keep testable without DB in domain tests.

## Testing Decisions

- **Must (domain):** skip/otp excluded; expense vs income keywords; dual-match → expense wins; amount missing still candidate; fingerprint stable; duplicate flag same calendar date + same amount; account match any-chip case-insensitive.
- **Must (storage):** migration applies cleanly from current schema version; manual/recurring rows unaffected; round-trip SMS fields on create/update.
- Test **domain + storage**, not UI. Use real Indian SMS samples in fixtures.

## Acceptance criteria

- [ ] Pure `domain/sms` module: given raw SMS body + received timestamp + keyword settings + account keyword map, returns candidate objects with type guess (expense / income / none), parsed amount (optional), parsed date (text-first, else received), matched account ids (0, 1, or many), stable fingerprint, and duplicate flag (same calendar date + same amount vs existing transactions)
- [ ] Keyword pipeline matches PRD: skip keywords exclude; expense keywords → expense guess; income keywords → income guess; else not a candidate; when both expense and income match → expense wins
- [ ] Amount-not-parsed is a valid candidate state (no amount on candidate)
- [ ] Account match: any account chip match (case-insensitive); zero account chips on an account does not affect global parsing (account-list filtering is ticket **04**)
- [ ] Unit tests cover Indian-style samples, skip/otp messages, dual keyword conflict, duplicate flag, and fingerprint stability for same body+receivedAt
- [ ] Schema migration: `transactions.status` allows `sms`; nullable `sms_body`, `sms_received_at`, `sms_fingerprint` on transactions; unique constraint on `sms_fingerprint` per user when set
- [ ] Local storage for SMS helper settings: global chip groups (expense, income, skip, currency, optional merchant/balance/exclude helpers) with sensible Indian defaults seeded on first run
- [ ] Local storage for per-account keyword chip lists (account id → string list)
- [ ] Local storage for cancelled candidate fingerprints (for Cancel-until-rescan behaviour in later tickets)
- [ ] Transaction create and update paths accept SMS fields and `status = sms` without breaking existing manual / recurring rows
- [ ] Parser library (if used) is only imported inside `domain/sms` — not from `app/**` or `ui/**`
