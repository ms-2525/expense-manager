# 02 — Android SMS capture adapter

**What to build:** On a real Android device, the app can request SMS permission, read the last 100 inbox messages, and receive new incoming SMS events — with a clean denied state for UI to handle later.

**Blocked by:** 01 — SMS domain engine + schema seam

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` §§4, 7.2, 13  
**Clean-code:** `/clean-maintainable-code` · separation of concerns

## Implementation Decisions

- **Narrow interface:** Export a small capture contract only: `getPermissionStatus()`, `requestPermission()`, `readLastMessages(limit)`, `subscribeToNewMessages(callback)`, `unsubscribe()`. Callers pass results to `domain/sms` — adapter **never** runs keyword or amount logic.
- **Library-first:** Prefer **Expo config plugin / maintained permission + SMS read** packages that work on Expo SDK 57 and Android 13+. Compare options (e.g. `react-native-get-sms-android`, `expo` permission APIs + community module) and pick the best-maintained fit. Do not write a custom ContentResolver wrapper if a stable package exists.
- **Typed messages:** Map native rows to a plain `CapturedSms` type (`deviceId?`, `body`, `receivedAt` ISO) at the adapter boundary.
- **iOS stub:** Single no-op implementation behind the same interface — no permission prompts, empty reads, no listeners. Platform switch lives in one factory module, not scattered `Platform.OS` checks in every screen.
- **Error honesty:** Distinguish `granted` | `denied` | `undetermined` | `blocked` (or equivalent). Throw or return `Result` types with readable errors — no swallowed failures.
- **KISS:** No UI in this ticket except a minimal dev hook if needed to verify on device. No notification code here (**06**).
- **Dependency inversion:** Rescan orchestrator (ticket **03**) depends on the interface, not the Android implementation class.

## Testing Decisions

- Unit-test the interface mapping and iOS stub with fixtures.
- Manual smoke on **real Android phone** (Expo Go or dev build): grant/deny permission, read last messages, receive test SMS if feasible.
- Do not unit-test Android native APIs — test your adapter wrapper and error mapping.

## Acceptance criteria

- [ ] Android-only capture adapter behind a narrow interface (read last N messages, subscribe to new messages, permission status, request permission)
- [ ] Each captured message exposes at minimum: stable device message id (if available), raw body, received timestamp
- [ ] Read path returns up to the last **100** SMS messages (product rescan scope)
- [ ] New-SMS listener fires when a qualifying inbox message arrives (while app is eligible to receive it per Android rules)
- [ ] Permission denied / never asked / blocked states are distinguishable so list screens can show empty state + open settings (ticket **04**)
- [ ] iOS implementation is a no-op stub: no permission prompts, empty reads, no listeners
- [ ] Adapter output is fed through `domain/sms` from ticket **01** in a dev-verifiable path (e.g. rescan handler used by ticket **03**)
- [ ] No business parsing logic in the adapter layer
- [ ] No dangling `console.log` or silent `catch` blocks
