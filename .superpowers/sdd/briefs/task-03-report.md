# Task 03 Report — SMS parsing & live notification toggles

## Implementation

Persisted `parsingEnabled` and `liveNotificationsEnabled` on `sms_helper_settings` (defaults **Off**), with v21 migration (`ALTER TABLE` + CREATE defaults) and safe read via `boolFromDb` for legacy rows missing columns.

**Storage:** `SmsHelperSettings` extended; `updateSmsHelperFeatureToggles()` for toggle-only writes; keyword updates unchanged.

**Domain gate:** `domain/sms/featureGates.ts` → `shouldNotifyLiveSms()` — parsing On ∧ live On ∧ amount present.

**Sync:** `rebuildPendingInbox` returns empty when parsing Off; `processLiveSms` early-exits and uses gate for `shouldNotify`.

**UI:** `SmsHelperFeatureHeaderButton` (grey icon only when parsing Off) + `useSmsHelperFeatureChrome` dialog with two `Toggle` rows (live disabled unless parsing On). Header: feature icon **left of** permissions on SMS Helper.

**Provider:** Exposes `parsingEnabled`, `liveNotificationsEnabled`, `refreshFeatureToggles()`; gates catch-up, rescan, live listener, and clears inbox when parsing Off.

**Inbox:** When parsing Off + permission granted → empty state, text-only guidance to SMS Helper (no CTA). Turning parsing On → Soft refresh (90×100) via `onParsingTurnedOn` → `refreshCatchUp`.

## TDD evidence

`npm test -- domain/sms/__tests__/featureGates.test.ts storage/local/__tests__/smsHelper.test.ts application/sms/__tests__/sync.test.ts` — **20 passed**.

`npm run typecheck` — clean.

## Files changed

| File | Change |
|------|--------|
| `domain/sms/featureGates.ts` | Live notification gate |
| `domain/sms/__tests__/featureGates.test.ts` | Gate seam tests |
| `storage/local/smsHelper.ts` | Persist toggles + defaults |
| `storage/local/db.ts` | v21 migration |
| `storage/local/index.ts` | Export toggle API |
| `storage/local/__tests__/smsHelper.test.ts` | Default + persist tests |
| `storage/local/__tests__/smsTestDb.ts` | Mock new columns |
| `application/sms/sync.ts` | Parsing gate + notify gate |
| `application/sms/__tests__/sync.test.ts` | processLiveSms gate tests |
| `ui/sms/SmsHelperFeatureHeaderButton.tsx` | Header icon |
| `ui/sms/useSmsHelperFeatureChrome.tsx` | Toggle dialog hook |
| `ui/sms/SmsProvider.tsx` | Context toggles + gating |
| `app/settings/sms-helper.tsx` | Dual header buttons |
| `app/sms-inbox.tsx` | Parsing-off empty state |

Not touched: `package.json`, `package-lock.json`.

## Self-review

- **KISS:** Single pure gate function; toggles colocated with existing helper settings; reuses `Toggle` + permissions chrome patterns.
- **UI vs domain:** Gates in domain/sync; UI only enforces live-depends-on-parsing.
- **Migration:** Existing DBs get columns default 0; new installs use CREATE TABLE defaults.
- **Soft refresh on parsing On:** Triggered only when user enables parsing (not on live toggle).

## Concerns

1. **Backup export:** `importExport/fullBackup/tableColumns.ts` does not yet include toggle columns — full backup round-trip may drop toggle state until a follow-up ticket.
2. **Live pref while parsing Off:** DB may keep `liveNotificationsEnabled=true` while parsing Off; UI shows live Off+disabled; effective notifications still gated.

## Acceptance criteria

- [x] Header icon sits left of permissions on SMS Helper and opens the two switches
- [x] Defaults: parsing Off, live notifications Off
- [x] Live notifications cannot be effective unless parsing is On; UI enforces the dependency
- [x] Icon appears grey only when SMS parsing is Off
- [x] Parsing Off → empty inbox + text-only guidance to SMS Helper (no CTA button)
- [x] Turning parsing On triggers Soft refresh (90×100 rebuild)
- [x] Live notification path does not notify when parsing is Off
- [x] Settings persist across app restarts
