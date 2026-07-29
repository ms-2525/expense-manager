# 01 — App shell + Offline/Online first choice + dark theme

**PRD:** A0 · §§6.2, 7 (mode choice), 17–18, 28.1, 28.6  
**Blocked by:** None — can start immediately  
**Status:** implemented (awaiting phone smoke)  
**Canonical:** **PRD v4.13**

## Problem Statement

There is no runnable app yet. The user needs a real Android shell that opens, looks like the product (dark Copilot-like UI), and records **Offline vs Online once** so later features know which storage path to use.

## Solution

Ship an Expo (TypeScript) app with Expo Router, NativeWind dark theme (Manrope + §28.1 tokens), first-run Offline/Online onboarding, and persisted mode flag. Placeholder navigation for Home/Settings. No ledger yet.

## User Stories

1. As a new user, I want to open the app on my Android phone, so that I know the project is real.
2. As a new user, I want to choose Offline or Online once at setup, so that the app treats my data correctly later.
3. As a returning user, I want my mode choice remembered, so that I am not asked again every launch.
4. As a user, I want a dark, readable shell with Manrope, so that later screens match the design system.
5. As a developer, I want navigation placeholders, so that later tickets can add screens without re-scaffolding.

## Implementation Decisions

- Stack: Expo managed, TypeScript, Expo Router, NativeWind v4, Manrope (§6.2, §28).
- **Library-first (§5.8 / §19.1):** use Expo/community packages for navigation, fonts, and shell concerns — do not invent a custom router or theme engine.
- Theme tokens from **§28.1** (navy background, primary blue, money green/soft red) — single theme module.
- Tab bar allowlist (**§28.2**): **Home · Settings** only (no Accounts tab). Future CC Tracker is later.
- `user_profile.data_mode` not required until DB ticket; may store mode in a minimal secure/local flag that **02** migrates into `user_profile`, **or** introduce sqlite only for profile row — prefer: persist mode in a way **02** owns formally; at minimum mode must survive restart.
- Mode: chosen once; no casual flip UI (§7).
- Online path: no Supabase auth yet (ticket **11**); choosing Online may show “account setup later” placeholder or proceed to shell with mode=online for later wiring.
- **Save honesty (mode flag):** show success / leave onboarding only after mode flag write succeeds; on failure, visible error (§7.2.1 Offline principle).
- Modules: `ui/*` shell only; no money math.

## Testing Decisions

- Good tests: external behavior — app boots; mode persists across restart (storage read/write).
- Prefer unit/integration on mode persistence seam, not snapshot of every pixel.
- Phone smoke: Expo Go open → pick Offline → kill app → reopen → still Offline; dark theme visible.

## What to build (demoable)

App opens on Android via Expo Go; first launch Offline/Online once; dark theme per §28; mode persists; nav shell ready. Settings tab is a placeholder until **08** installs groups/tiles hub (§12.10).

## Acceptance criteria

- [x] Expo + TypeScript + Expo Router + NativeWind dark theme runs on Android via Expo Go
- [x] Theme tokens match **§28.1** (Manrope, background/primary/money colors)
- [x] First-run onboarding: Offline vs Online only once (§7)
- [x] Choice persisted across app restarts; no re-ask if already set
- [x] Mode flag write failure shows user-visible error (no silent success)
- [x] Placeholder navigation ready for **Home / Settings** only (§28.2 tab allowlist)
- [x] English UI; no business money logic required yet

## Out of Scope

Auth, SQLite ledger schema, accounts, transactions, Supabase day-to-day use, PIN.

## Further Notes

Canonical PRD **v4.13** beats this file. Prototype HTML is throwaway visual reference only.
