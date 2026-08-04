# 06 — Live notification → Add form

**What to build:** When a new bank SMS arrives and parses as a candidate with a known amount, the user gets a notification; tapping it opens the Add form for that SMS immediately.

**Blocked by:** 05 — Add from SMS → transaction form

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` §8, §14.4  
**Clean-code:** `/clean-maintainable-code` · library-first notifications · reuse parse path

## Implementation Decisions

- **Library-first:** Use **`expo-notifications`** (or the app’s existing notification stack if already present) for scheduling/displaying local notifications and handling tap response — do not build a custom notification manager.
- **Same pipeline:** Incoming SMS → adapter listener → **same rescan/domain path** as manual rescan for a single message (or incremental update) — **no** second parse implementation for “live” vs “batch”.
- **Deep link:** Notification payload carries **candidate fingerprint** (or stable id) → route to `transactions/new` with SMS prefill (**05**). One navigation helper shared with list **Add**.
- **Notify gate:** Only fire when domain result is a candidate **with parsed amount** — check in one place (orchestrator), not duplicated in listener and UI.
- **Foreground / background:** Handle Expo notification permissions separately from SMS permission; request notification permission when enabling live notify (or on first candidate with amount) — clear copy if denied.
- **KISS:** No notification action buttons beyond tap-to-open form in v1.
- **Android only:** No notification registration on iOS stub path.
- **Dedup:** Do not notify twice for the same fingerprint in a short window (simple in-memory or persisted “last notified” guard).

## Testing Decisions

- Unit test: notify gate (amount present vs missing, skip keyword, duplicate fingerprint).
- Manual on device: send test SMS, verify notification and cold-start tap opens form with prefill.

## Acceptance criteria

- [ ] New incoming SMS (via adapter listener) runs the same domain pipeline and keyword settings as rescan
- [ ] Live notification fires only when message is a valid candidate **with parsed amount**
- [ ] No live notification when amount is not detected (candidate may still appear in lists after manual rescan)
- [ ] Tap notification opens **Add transaction form** for that specific candidate — not merely the candidate list
- [ ] Notification deep link survives cold start where Android allows
- [ ] Duplicate / skip / non-candidate SMS do not notify
- [ ] At freemium limit (when wired in ticket **07**): notification may still open form; Save blocked with same message as manual add
- [ ] Android only; no notification path on iOS
- [ ] Notification plumbing uses maintained Expo notification APIs — no custom foreground service in v1
