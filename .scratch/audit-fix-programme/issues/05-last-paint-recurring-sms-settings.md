# 05 — Last-paint Recurring, SMS, Settings

**What to build:** Recurring list, catch-up, template Detail/Edit, SMS inbox/settings, Settings hub, Master scope, manage lists, Display prefs, and App PIN follow the same last-paint rule as ticket 03. A failed first SMS scan is not “No candidates”. PIN load fail is not painted as Off (so Turn on cannot overwrite a hash you never loaded).

**Blocked by:** **03**

**Status:** done

**Plan:** Task 3 remaining Settings/SMS/Recurring  
**Findings:** M8-03, M8-04, M8-05, M9-03, M9-04, M11-01, M11-02, M11-03, M11-04

---

## Agent contract

**Gold:** ticket **03** `listRefreshPaint` + `useSoftRefreshLoading`. Recurring Edit must not unmount a dirty form behind a full-screen error.

**Do not:** `setTemplate(null)` in `catch` (M8-05). Do not treat catch-up count `0` as confirmed empty until a load succeeded (M8-04). Do not treat `inboxReady` as “candidates loaded” if the rebuild threw. Do not add a second PIN write path. `setAppPin` without current PIN stays the **confirmed-off create** path only.

---

## Files (this ticket only)

- Recurring list + `/recurring-catch-up` — keep last paint; no full-spinner after first success
- `useRecurringTemplate` — keep last template on refresh fail
- `usePendingCatchUpCount` — 0 is not “empty” until success; on error keep last count. Settings → Recurring header still opens catch-up. Home may hide the icon when last **good** count is 0
- SMS inbox: first scan fail ≠ empty copy; `SmsSyncErrorBanner` needs **Try again**, not only Dismiss
- SMS Helper + Autofill settings: spinner only before first success; never `loading || !settings` forever on throw
- Settings hub + Master scope: first-load fail = `LoadErrorState`; after success keep last snapshot on refresh fail. Scope: do not spin forever because scopes array is empty
- SimpleMaster + categories/types/subs: Accounts paint gate (error+0 → LoadErrorState; error+rows → list + inline). Do not show **Add tag** on a failed load. `MasterScopeGateShell` full-screen error only before first successful list
- `useProfileSettingScreen`: spinner only before first profile paint; refresh fail keeps pickers + inline error
- App PIN settings: do not paint Off/Turn on until `isAppPinEnabled` succeeds; fail = `LoadErrorState`
- IMPLEMENTATION + ledger for these surfaces. Tracker IDs above.

If M8-04 is too large for this window: leave it Open, note it on ticket **12**, and still ship M8-03/M8-05.

---

## Acceptance criteria

- [x] Recurring list + catch-up keep last list on refresh fail + inline error
- [x] Template Edit refresh fail does not wipe unsaved form
- [x] Catch-up badge: loading/error is not a lying “0 pending” that blocks the door; Settings Recurring still opens catch-up
- [x] First SMS scan fail: Try again, not “No SMS candidates”
- [x] Helper settings: no endless spinner after throw; no full spinner every revisit after first paint
- [x] Settings hub / manage lists / Display prefs match Accounts gate
- [x] PIN fail does not look like Off
- [x] Docs + tracker. Tests + typecheck

## Validation audit — Logic

- [x] Uses ticket 03 helper
- [x] No second FormFooter lock
- [x] PIN create-without-current stays the confirmed-off path only

## Validation audit — UI

- [x] SMS banner has retry, not a new dialog kit
- [x] Manage list empty vs error still distinct (`ManageListEmpty` only when load succeeded)
