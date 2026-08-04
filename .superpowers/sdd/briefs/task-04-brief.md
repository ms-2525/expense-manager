# 04 — Auto Soft refresh on keyword edits

**What to build:** Whenever any SMS Helper keyword is added or removed (global expense / income / skip / currency / exclude account numbers, and per-account chips), run a silent Soft refresh so the inbox immediately reflects skip/exclude and other gates. Exact word / exact phrase matching stays unchanged. No confirm dialog for this automatic refresh.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**Standards:** Follow clean-maintainable-code principles (KISS/YAGNI, separate UI from logic, prefer established libraries, no over-engineering).

- [ ] Adding or removing a global keyword chip triggers silent Soft refresh after persist
- [ ] Adding or removing a per-account keyword chip triggers silent Soft refresh after persist
- [ ] Skip / exclude still use exact word or exact phrase matching only
- [ ] After adding a Skip or Exclude chip that matches an open SMS, that SMS leaves the inbox on the automatic Soft refresh
- [ ] No Soft-refresh confirm dialog for keyword-driven auto refresh
- [ ] Manual Soft / Hard refresh behaviour otherwise unchanged

## Spec context (binding)

From `docs/superpowers/specs/2026-08-05-sms-helper-fixes-design.md`:

- On any SMS Helper keyword add/remove, silent Soft refresh; exact word/phrase matching unchanged.
- Soft refresh = 90-day ∩ 100-SMS rebuild.

## Likely touchpoints

- `app/settings/sms-helper.tsx` keyword chip add/remove handlers
- Existing Soft refresh / rebuild helpers in storage or application SMS layer
- Do not change `domain/sms/keywordGate.ts` matching semantics
