# 13 — Delete account / wipe cloud / local wipe / PIN / polish

**PRD:** A12 · §§7.4–7.5, 9.4, 12.10, 17, 28, 28.13, PIN on profile  
**Blocked by:** 03 — Accounts; 05 — Transactions; 11 — Online auth/sync (for cloud wipe)  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.13**

## Problem Statement

Destructive actions and optional PIN must be safe, loud, and recoverable via export warnings. UI polish closes Phase A quality bar against the frozen design system.

## Solution

Account delete: two warnings, urge Excel, cascade txs/transfers, recalc remaining. Cloud delete: urge export, type DELETE, wipe server, note local cache may remain. Local wipe: two warnings. Optional PIN (hashed) on app open. Polish: English, ₹ default, dark theme consistency, mode display (read-only), and a pass that shared **§28.7 form chrome** and money colors still match after later screens landed.

## User Stories

1. As a user, I want to delete an account with two warnings, so that I do not wipe a ledger by accident.
2. As a user, I want the app to urge Excel backup before nuclear deletes, so that I can recover offline.
3. As an Online user, I want to delete my cloud account with a strong confirm, so that server data can be wiped on request.
4. As a user, I want to wipe all local data with two warnings, so that I can reset the device copy.
5. As a user, I want an optional PIN, so that casual phone access is harder.
6. As a user, I want consistent English dark UI and money colors, so that Phase A feels finished.

## Implementation Decisions

- **Library-first (§5.8 / §19.1 / §28.0):** PIN hashing via a maintained crypto/hash approach (platform-safe); polish must not invent alternate calendars, drag lists, or form chrome — reassert shipped libs (**DateField** / **sortables** / ExcelJS paths).
- Account delete §9.4: cascade including transfers touching account; recalc remaining. (Edit-form delete + two warnings may already exist from **03** — complete cascade / urge Excel / Settings danger tiles here if incomplete.)
- Cloud wipe §7.4; local wipe §7.5.
- PIN: hash in `pin_hash`; optional; lock on open.
- Do not implement Offline→Online migration wizard (later).
- Polish pass against §17 and **§28** (DateField library UX, **Cancel yellow / Delete red / Save green**, money colors, **amount calculator** tick·cross if any drift from §9.2c, tab bar Home·Settings only).
- PIN and destructive actions as Settings **tiles** under Security / Danger zone (§12.10) — not expanded on root.
- **Clean-code polish (from audit — own here, not before 05):**
  - Prefer in-app **WarningDialog** / notice over remaining system `Alert.alert` stubs.
  - Decide and document **one** styling approach (StyleSheet + tokens is dominant today; do not leave NativeWind half-adopted without a call).
  - Optional light **typed app errors** only if 05 still has error-message soup; do not invent a large hierarchy for its own sake.
  - Split DateField / AccountCard only if they grew again during 05–12 and hurt change speed.

## Testing Decisions

- Cascade delete + balance recalc on remaining accounts.
- Manual safety for cloud wipe on test project only.

## What to build (demoable)

All destructive paths + PIN + polish pass.

## Acceptance criteria

- [ ] Account delete: two warnings + urge Excel + cascade txs/transfers + recalc remaining
- [ ] Cloud account wipe: urge export + strong confirm (e.g. type DELETE) + server wipe + local cache messaging
- [ ] Local data wipe: two warnings; irreversible messaging
- [ ] Optional PIN hashed + lock UX on open; PIN entry via Settings tile (not root dump)
- [ ] Polish: English UI; default ₹; 2 decimals; dark theme consistency; mode shown read-only
- [ ] Clean-code polish: remaining system Alerts → in-app dialogs where product-facing; styling approach called (StyleSheet tokens vs NativeWind); optional typed errors only if still needed after 05
- [ ] Polish: primary screens still match §28 form chrome and money colors (no accidental second UI system)
- [ ] Polish: footer buttons = Cancel yellow / Delete red / Save green (§28.4–28.5)
- [ ] Polish: DateField still library sheet UX (§28.4); no regress to system-only dialog without product UX
- [ ] Polish: Settings root still **groups + tiles** only (§12.10) after PIN/delete tiles land
- [ ] Polish: tab bar still **Home · Settings** only (§28.2)
- [ ] No silent success on destructive actions
- [ ] No reinvented wheels where libraries already cover the need (§19.1)

## Out of Scope

Migration Offline→Online wizard; formal legal privacy copy (pre-launch open item); iOS polish priority.

## Further Notes

Completes Phase A acceptance: cloud delete path, account delete warnings, English/₹/UI bar, Settings hub polish (§12.10). Canonical: **PRD v4.13**.
