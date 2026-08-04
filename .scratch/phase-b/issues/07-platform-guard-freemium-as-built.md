# 07 — Platform guard + freemium hook + as-built

**What to build:** SMS feature is correctly gated by platform, hooked into create limits when freemium exists, and documented in the as-built inventory.

**Blocked by:** 05 — Add from SMS → transaction form

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` §§4, 11, 15, 16 · master `PRD/PRD.md` §15  
**Soft dependency:** Phase A ticket **12** (Freemium) — implement stub hook now; full enforcement when **12** ships  
**Clean-code:** `/clean-maintainable-code` · single platform guard · shared freemium seam

## Implementation Decisions

- **One platform guard:** Export `isSmsFeatureAvailable()` (or equivalent) from a tiny module; all SMS tiles, icons, routes, and listener registration check it — **no** scattered `Platform.OS === 'android'` across many files. iOS returns false everywhere with zero permission prompts.
- **Freemium seam:** Add `canCreateTransaction()` (or reuse `domain/freemium` when **12** lands) called from **manual and SMS** save paths. Until **12** ships, stub returns `{ allowed: true }` from one place — SMS Save must not inline its own limit logic.
- **Do not break manual create:** Wiring the hook must not change behaviour for non-SMS saves when stubbed.
- **Audit pass:** Grep for SMS routes/icons on iOS builds; confirm dead code paths are guarded, not merely hidden.
- **Documentation:** Update **`docs/IMPLEMENTATION.md`** only (per §0.1) — architecture seams table, new screens, notification behaviour, schema columns, Play Store `READ_SMS` release checklist note.
- **KISS:** No RevenueCat or paywall UI in this ticket — stub message only if limit hook fires before **12** UI exists.

## Testing Decisions

- Unit test: platform guard false on iOS user-agent / Platform mock; freemium stub allows create.
- When **12** exists: integration test that SMS Save respects same limit as manual (defer to **12** if not yet merged).

## Acceptance criteria

- [ ] iOS audit: SMS Helper tile, Home SMS icon, and account SMS icon are all hidden — no tease, no permission prompts
- [ ] Android: all entry points from tickets **03–06** remain reachable
- [ ] SMS Save path calls shared create-limit check: if Phase A **12** not shipped, stub allows all creates; when **12** ships, same block message as manual add at limit
- [ ] Every saved SMS row counts toward lifetime transaction row count per PRD §11
- [ ] `docs/IMPLEMENTATION.md` updated with SMS screens, settings, notification behaviour, schema columns, and platform rules
- [ ] Master PRD §27 inventory amended in code/comments or migration notes as needed for `sms_*` columns and `status = sms`
- [ ] PRD §15 acceptance checklist reviewed; any gap tickets filed or fixed in this pass
- [ ] Play Store `READ_SMS` declaration noted in implementation doc as release checklist item (not a product change)
- [ ] Platform and freemium checks live in shared modules — not copy-pasted per screen
