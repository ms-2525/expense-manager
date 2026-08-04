# 03 — SMS parsing & live notification toggles

**What to build:** On SMS Helper, add a header icon to the left of permissions that opens two switches: SMS parsing and Live notifications. Live notifications require parsing On; parsing On + live Off is allowed. Both default Off. Icon is grey only when parsing is Off. With parsing Off, SMS inbox is empty with text-only copy telling the user to turn the feature on in SMS Helper settings (no button). Turning parsing On runs Soft refresh (last 90 days ∩ up to 100 SMS). Live notifications must not fire while parsing is Off.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**Standards:** Follow clean-maintainable-code principles (KISS/YAGNI, separate UI from logic, prefer established libraries, no over-engineering).

- [ ] Header icon sits left of permissions on SMS Helper and opens the two switches
- [ ] Defaults: parsing Off, live notifications Off
- [ ] Live notifications cannot be effective unless parsing is On; UI enforces the dependency
- [ ] Icon appears grey only when SMS parsing is Off
- [ ] Parsing Off → empty inbox + text-only guidance to SMS Helper (no CTA button)
- [ ] Turning parsing On triggers Soft refresh (90×100 rebuild)
- [ ] Live notification path does not notify when parsing is Off
- [ ] Settings persist across app restarts

## Spec context (binding)

From `docs/superpowers/specs/2026-08-05-sms-helper-fixes-design.md`:

- Persist `parsingEnabled` and `liveNotificationsEnabled` on helper settings (defaults false).
- Soft refresh = 90×100 rebuild; Hard clears cancelled then same rebuild.
- Live depends on parsing; defaults Off; grey icon when parsing Off; inbox empty text when Off; turning parsing On runs Soft refresh (90×100).

## Likely touchpoints

- `app/settings/sms-helper.tsx`, `ui/sms/*` (header chrome near permissions)
- `storage/local/smsHelper.ts` (persist settings)
- SMS inbox screen empty state
- Live notification path / `ui/sms` notifications
- Match existing header button patterns (e.g. `SmsHelperPermissionsHeaderButton`)
