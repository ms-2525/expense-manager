# 01 — App shell + Offline/Online first choice + dark theme

**What to build:** The app opens on an Android phone (Expo Go). On first launch the user chooses **Offline** or **Online** once (stored; not casually flipped). A dark Copilot-inspired shell and basic navigation are ready for later screens.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** App project starts without crash; mode flag can be read/written in storage tests if present.
- **You (phone + Expo Go):** Same Wi‑Fi as laptop → scan QR → app opens → choose Offline → see dark home/shell → force-close and reopen → mode still Offline (no re-ask).

**Acceptance criteria**

- [ ] Expo + TypeScript + Expo Router + NativeWind dark theme scaffold runs on Android via Expo Go
- [ ] First-run onboarding: Offline vs Online choice only once
- [ ] Choice persisted across app restarts
- [ ] Placeholder navigation ready for Home / Settings later
- [ ] No business money logic required yet
