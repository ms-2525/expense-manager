# 01 — After restore, live chrome matches the books

**What to build:** After a successful full restore, the app must behave like the backup is now the truth: **PIN lock off** (restore still does not copy a PIN), SMS Helper badge/toggles match the restored rows, and Android card-reminder jobs match the restored cards. The user must never be asked for a PIN that no longer exists, and must never be steered into Forgot PIN (that wipe would destroy the restore).

**Blocked by:** None — can start immediately

**Status:** implemented

**Priority:** P1

**Spec:** parent `spec.md` stories 20–24, 45

## Acceptance criteria

- [x] Restore still clears PIN in storage and does not copy the backup PIN
- [x] Right after restore succeeds, PIN status is re-read so the lock treats PIN as off
- [x] Backgrounding the app after restore does not show the PIN keypad
- [x] SMS Helper in-memory on/off and pending badge match the restored settings/fingerprints without killing the app
- [x] Android card reminders (pending + statement-generated) reschedule from restored cards; “already synced today” does not skip that refresh
- [x] Home / Cards / SMS header after Done show restored data (existing paint clear stays)
- [x] `docs/IMPLEMENTATION.md` notes that restore refreshes PIN / SMS / card jobs
- [x] Tests cover: restore leaves PIN disabled for a subsequent status read; statement-horizon memory does not block a post-restore refresh
- [x] `npm test` and `npm run typecheck` green

## After implementation — Logic audit (required)

- [x] Restore a backup onto a device that had PIN on → keypad does not appear after background
- [x] Forgot PIN is not the only way out (user can use the app)
- [x] SMS parsing toggle in the backup is what Settings / header show
- [x] Card reminder list is not the pre-restore set
- [x] Failure of SMS or reminder refresh does **not** roll back the ledger (ledger already replaced)

**Notes:**
`commitRestore` still applies `applyProfileExclusions` (`pin_hash` null). Round-trip asserts `isAppPinEnabled` is false after restore. Success path calls `refreshLiveChromeAfterRestore` which re-reads PIN (and clears Forgot PIN when off), reloads SMS toggles + catch-up inbox, and resets the statement-horizon gate then reschedules card jobs. `kind === 'all'` paint invalidation also resets the gate and runs full `refreshSchedule` so a same-day skip cannot keep pre-restore statement jobs. Chrome failures are swallowed independently — ledger is already committed. Device background/keypad not run on a phone this ticket; lock math is `ready && pinEnabled && !sessionUnlocked`, so PIN-off after refresh cannot show the keypad or Forgot PIN.

## After implementation — UI audit (required)

- [x] Success screen copy unchanged except any needed one-line note
- [x] No new lock UI, no system Alert
- [x] Done still goes Home
- [x] Tokens / WarningDialog / existing headers only

**Notes:**
Success title/sub, Done → Home, WarningDialog confirm, and tokens are unchanged. No new chrome, no `Alert.alert`. Refresh is silent after commit.
