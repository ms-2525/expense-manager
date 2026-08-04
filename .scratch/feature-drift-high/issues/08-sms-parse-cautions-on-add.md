# 08 — SMS parse cautions survive into Add (+ tray)

**What to build:** When the user adds a transaction from an SMS candidate that has parse cautions (possible duplicate, date source, message date far from received), those cues remain visible on the New-transaction path. Notification copy includes the most important caution(s) so the tray isn’t quieter than the inbox card.

**Blocked by:** 07 — SMS fingerprint identity: live ≡ inbox rescan

**Status:** done

## Acceptance criteria

- [x] SMS Add / new-transaction path surfaces the same caution family the inbox card already shows (duplicate, date source, far-from-received) — compact strip or badges, not a wall of text.
- [x] Seed / handoff carries enough data for those cues without requiring the user to remember the inbox card.
- [x] Notification body or subtitle includes at least duplicate and/or date-mismatch when present (amount title may stay short for Android truncation).
- [x] Message-embedded time is consistent: if the form shows time, the inbox/notification date formatting should not hide it when `transactionTime` exists.
- [x] Long-press Add → transfer discoverability: muted list tip and/or accessibility hint (PRD small tip).
- [x] Unit/UI tests for seed/handoff of caution flags; formatter shows time when appropriate.
- [x] Relevant tests / typecheck green.

## Explicit non-goals

- Changing duplicate-detection rules themselves.
- Storing date-source as a permanent transaction column (display/handoff only is fine).
- Soft/Hard chooser unification with Helper buttons (follow-up).
