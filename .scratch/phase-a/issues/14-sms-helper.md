# 14 — SMS Helper (parser, inbox, notification)

**PRD:** Canonical **`PRD/PRD-sms.md` v1.5** (grill freeze) — this ticket does not fork product rules  
**Prototype:** `prototype/sms-helper/` (screen **8** = system-tray live notify)  
**Blocked by:** 05 transactions (done); Android SMS permission / inbox read when implementing  
**Status:** ready-for-agent  
**Schema prep (done):** `transactions.status` includes `sms`; `sms_body` nullable — no fingerprint / received-at on txn  

**Test seam (confirm):** primary pure module **`domain/sms`** (keyword gate, type guess, amount/date extract, account match, fingerprint id, duplicate flag, inbox scope filter, sync-window include). Thin Android capture + storage for watermark / keywords / fingerprint state. Prefer this one domain seam over UI tests for rules.

## Problem Statement

Users get bank/UPI/card SMS on Android and want to turn them into normal ledger transactions without a second books system. They need keyword setup, one inbox from Home and from an account, live notify when useful, and reliable Cancel / Add / detach / catch-up after the app was killed — without double-adding saved SMS. Cancelled junk stays hidden on everyday sync; Full Rescan can bring it back within a bounded window.

## Solution

Ship the Android SMS Helper exactly as **`PRD/PRD-sms.md` v1.5**:

1. **Settings → SMS Helper** — global + per-account keywords, Full Rescan, **permission status** always visible.  
2. **One SMS inbox screen** — Home = all candidates; account = §6.6 filter (chips → that account only; no chips → unmapped only).  
3. **Permission** — first SMS inbox/Helper open: in-app Yes/No → Android system dialog; No/Deny → empty state; foreground **banner** if still missing.  
4. **Live** — one SMS; if amount known → system notification (title = amount · account · date; body = SMS text); tap → Add form; advance watermark.  
5. **Catch-up** — every app foreground; last sync − **15 minutes**; scan then stamp watermark; keeps Cancelled + Added hidden.  
6. **Full Rescan** — last **90 days** ∩ max **100** SMS; **clears Cancelled** (may reappear); keeps **Added** while linked.  
7. **Cancel / Added** — **global** fingerprints; detach clears Added.  
8. **Possible duplicate** — date + abs(amount) + account when known (flag only).  
9. Candidates **ephemeral**; tables: `sms_sync_state`, `sms_helper_settings`, `sms_account_keywords`, `sms_fingerprint_state` (global).

## User Stories

1. As a user, I want one SMS inbox UI from Home and from an account, so that I am not learning two screens.  
2. As a user on Home, I want all pending candidates (unique, multiple, and unmatched), so that nothing useful is hidden.  
3. As a user on an account that has keyword chips, I want only SMS matching expense/income and that account’s chips, so that I see my bank’s alerts.  
4. As a user on an account with no keyword chips, I want only unmapped SMS (expense/income, no account match), so that I can still Assign/Add them to this account.  
5. As a user, I want Add from an account inbox to pre-select that account, so that capture is faster.  
6. As a user, I want Cancel to hide an SMS everywhere, so that junk does not reappear on another doorway during everyday use.  
7. As a user, I want Cancelled SMS to stay hidden on catch-up and live, so that I am not fighting the same alerts day to day.  
8. As a user, I want Full Rescan to bring Cancelled SMS back (within the last 90 days / max 100 scanned), so that I can recover a message I dismissed by mistake.  
9. As a user, I want Save from SMS to store status SMS and full body, so that I can audit the source later.  
10. As a user, I want a saved/attached SMS never to reappear as a candidate, so that I cannot double-add.  
11. As a user, I want Remove SMS on edit to make the row manual and allow that SMS to be suggested again, so that I can fix mistakes.  
12. As a user returning to the app, I want catch-up from last sync (with 15 minutes overlap) on every foreground, so that SMS received while the app was dead still appear.  
13. As a user, I want live handling of a single new SMS with a notification when amount is parsed, so that I can Add right after paying.  
14. As a user, I want live not to re-scan the whole inbox on every notification, so that battery is not wasted.  
15. As a user, I want Full Rescan (Settings / refresh / pull) of the last **90 days** capped at **100** SMS, so that the list stays bounded by time and count.  
16. As a user, I want a Possible duplicate badge when date+amount+account match a ledger txn or another candidate, so that I can avoid double entry without being blocked.  
17. As a user, I want keyword setup only in SMS Helper, so that Home and account stay capture-only.  
18. As a user opening SMS the first time, I want an in-app explanation then Yes to trigger the Android permission popup, so that I understand why access is needed.  
19. As a user who presses No on the in-app permission prompt, I want the SMS inbox to say permission is not present, so that the next step is clear.  
20. As a user who denied the system permission, I want Open system settings from the empty state, so that I can grant access later.  
21. As a user on SMS Helper, I want to see whether SMS permission is granted or not, so that setup is honest.  
22. As a user who lacks permission when the app resumes, I want a banner/toast that permission is needed, so that I am not left wondering why SMS stopped.  
23. As a user, I want Home and account SMS badges to show pending counts for that doorway, so that I know how much is waiting.  
24. As a user, I want amount-not-detected candidates in the list without a live notification, so that incomplete SMS are still captureable.  
25. As a user, I want date from SMS text first else phone received time, so that the txn date is rarely blank.  
26. As a user, I want no auto category/payee/notes from SMS, so that I control classification.  
27. As a user, I want long-press Add for transfer pre-fill rules, so that card payments across accounts stay fast.  
28. As a free-tier user at create limit, I want Save blocked with the same message as manual, so that freemium is consistent.  
29. As an iOS user, I want all SMS UI hidden, so that the product does not tease an impossible feature.  
30. As a developer, I want fingerprint + watermark tables separate from transactions, so that ledger rows stay simple.  
31. As a developer, I want candidates recomputed (not cached), so that v1 storage stays small and consistent with fingerprints.

## Implementation Decisions

- Product source of truth: **`PRD/PRD-sms.md` v1.5**.  
- Primary test seam: **`domain/sms`**.  
- Thin Android capture: read since watermark / last 90 days ∩ max 100; listen one SMS; permission APIs.  
- Storage: `sms_sync_state`, `sms_helper_settings`, `sms_account_keywords`, `sms_fingerprint_state` with **UNIQUE (user_id, fingerprint)** and states `cancelled` | `added` only (no account_id).  
- UI: one inbox route; scope via entry context; badges = pending counts; permission pre-prompt + Helper status + foreground banner.  
- Catch-up: every foreground; overlap **15 minutes**; never stamp watermark before scan; honor cancelled + added.  
- Full Rescan: last **90 days** ∩ max **100** SMS (newest first); clear cancelled; keep added while linked.  
- Live: one message only; no inbox re-query on notify.  
- Candidates: ephemeral.  
- Txn: existing `status` + `sms_body` only.  
- Prototype: `prototype/sms-helper/`.  

## Testing Decisions

- Good tests assert external behaviour of domain rules and storage transitions — not Android ContentResolver internals.  
- Unit-test `domain/sms`: skip/expense/income, expense-wins, amount/date, account match, §6.6 scope filter, duplicate flag, fingerprint include/exclude vs watermark / 90-day window; Full Rescan clears cancelled.  
- Storage tests: watermark scan-then-stamp; cancel/added/detach; Full Rescan clears cancelled; unique fingerprint.  
- Prior art: domain masters/money unit tests; storage transaction tests with mocked SQLite.

## Out of Scope

iOS SMS, email parsing, auto-post, auto category/payee/notes, boot auto-start, live full-inbox sync on each notification, separate Clear cancelled control (Full Rescan covers it), `sms_candidates` table, fingerprint account_id column.

## Further Notes

**Implement via S-series (not this file):** `.scratch/sms-helper/` — tickets **S01 → S08** for agent one-by-one. This file remains the epic / product pointer to `PRD/PRD-sms.md` v1.5.

Grill locks through v1.5: Cancel/Added global; catch-up every foreground + 15m; account inbox chips vs unmapped; Home = all; ephemeral candidates; Full Rescan = **90 days** ∩ **100 SMS max** + **clears cancelled**; live notify = **system tray** title/body (not custom UI); added stays excluded while linked.

Open `prototype/sms-helper/index.html` — scopes: all / HDFC / Cash unmapped / permission demos / screen 8 system notify.
