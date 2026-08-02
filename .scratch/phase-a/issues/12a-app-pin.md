# 12A — App PIN (4-digit local lock)

**PRD:** §17 PIN · profile `pin_hash` §27.2 · Settings IA §12.10 / §28.7  
**Blocked by:** 01 shell; 02 schema (`pin_hash` already exists); Settings hub  
**Status:** implemented (2026-08-02)  
**Canonical:** **PRD v4.17** + owner locks below  
**Prototype (flow):** `prototype/app-pin/` — throwaway HTML; match `docs/UI.md` in app  
**Split from:** ticket **13** (PIN only; deletes/cloud wipe/polish stay on 13)

## Problem Statement

Settings shows a muted **Coming soon → App PIN**. Users need an optional local 4-digit PIN so casual phone access cannot open the ledger. Offline-only — no cloud reset.

## Owner locks (2026-08-02)

| Item | Lock |
|------|------|
| Digits | **4** numeric digits only |
| When lock shows | **Every** app open **and** every return to **foreground** |
| Biometrics | **No** (this ticket) |
| Forgot PIN | **Wipe all local data** after **two** warnings → app usable again, PIN Off |
| Change / turn off | Only while unlocked; must enter **current** PIN |
| Online / ticket 11 | Not required |

## Solution

Promote **App PIN** out of Coming soon into a real Settings tile (Off / On). Detail screen: turn on (set PIN twice), change PIN, turn off. Store **hash only** in `user_profile.pin_hash` (null = Off). On launch and on AppState `active` from background: if PIN on, full-screen lock until correct PIN. Forgot → two-step WarningDialog → full local wipe (same honesty as destructive reset; urge backup copy OK) → clear PIN.

## User Stories

1. As a user, I want optional App PIN Off/On in Settings, so that privacy is my choice.  
2. As a user, I want to set a 4-digit PIN (confirm twice), so that typos do not lock me out on setup.  
3. As a user, I want the lock screen every time I open or return to the app, so that backgrounding still protects the ledger.  
4. As a user, I want wrong PIN to fail clearly without wiping data.  
5. As a user, I want Change / Turn off to require the current PIN while unlocked.  
6. As a user who forgot the PIN, I want a wipe path with two warnings, so that I can recover use of the app on this device.

## Screens / flow (see prototype)

1. **Settings row** — App PIN · value Off/On · tappable (leave Coming soon group or move to Security-style group — keep IA tile-only).  
2. **PIN settings detail** — Turn on / Change / Turn off.  
3. **Lock screen** — 4 dots + keypad (or equivalent); Forgot PIN link.  
4. **Forgot** — Warning 1 (urge backup) → Warning 2 (irreversible) → wipe → land on Home/onboarding as appropriate with PIN Off.

## Implementation Decisions

- **Library-first:** use a maintained hash approach suitable for React Native / Expo (no plaintext PIN in DB or logs)
- Seam: thin `domain` or storage helper for set/verify/clear PIN; UI owns keypad chrome
- AppState foreground → present lock if `pin_hash` set and session unlocked flag false; successful unlock sets in-memory unlocked until next background/kill (product: lock on every foreground — clear unlocked on background)
- Full wipe on forgot: reuse / align with local wipe behaviour where it already exists; if local wipe is incomplete, implement minimal wipe needed for PIN recovery and document gap vs ticket 13
- Match `docs/UI.md`: Manrope, dark navy, soft footers, WarningDialog — not system Alert for product confirms
- Full backup excludes `pin_hash` today — keep that (restored device should not inherit old PIN silently); document

## Testing Decisions

- Set / verify / wrong PIN / change / turn off
- Lock on cold start and on background → foreground
- Forgot wipe clears data + `pin_hash`
- No PIN → no lock screen

## Acceptance criteria

- [x] Settings App PIN tile live (not muted Coming soon)
- [x] 4-digit set (confirm) / change / turn off with current PIN
- [x] `pin_hash` stored; never plaintext
- [x] Lock on every open and every foreground return
- [x] Forgot PIN → two warnings → full local wipe → PIN Off
- [x] Prototype flows reflected in app chrome (`docs/UI.md`)
- [x] `docs/IMPLEMENTATION.md` updated (Coming soon row removed / Security behaviour)

## Out of Scope

- Biometrics / pattern / alphanumeric password
- Ticket **12** freemium
- Ticket **11** Online
- Cloud account wipe, polish dump (remain on **13**)
- PIN on individual transactions

## Further Notes

Implement **before** or independent of freemium **12**. Ticket **13** no longer owns PIN.
