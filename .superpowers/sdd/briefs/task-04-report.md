# Task 04 Report — Auto Soft refresh on keyword edits

## Implementation

Added `useSmsKeywordAutoRefresh` — a single shared hook that calls `refreshCatchUp` (existing 90×100 Soft refresh path via `runCatchUpSync`). No confirm dialog; manual Soft/Hard via `useSmsRescan` unchanged.

**Global keywords:** `persistSettings` in `app/settings/sms-helper.tsx` awaits `refreshAfterKeywords()` after `updateSmsHelperSettings` succeeds. All chip add/remove/reset paths flow through `patchGroup` → `persistSettings`.

**Per-account keywords:** `SmsAccountKeywordEditor` accepts `onKeywordsPersisted`; parent passes the same `refreshAfterKeywords` callback. Invoked after add, remove, and reset-to-defaults once DB persist + reload succeed.

**Unchanged:** `domain/sms/keywordGate.ts` matching semantics; `useSmsRescan` confirm flow for manual Soft/Hard buttons.

## TDD / verification

No new unit tests — hook is a thin `refreshCatchUp` wrapper; project has no React component test harness. Existing domain/application coverage confirms skip/exclude gate behaviour on rebuild:

`npm test -- domain/sms/__tests__/parseSms.test.ts application/sms/__tests__/sync.test.ts` — **34 passed**.

`npm run typecheck` — clean.

**Wiring:** `refreshCatchUp` → `runCatchUpSync` → `rebuildPendingInbox` re-parses with current keywords; skip/exclude matches drop messages from inbox without clearing cancelled fingerprints (Soft semantics).

## Files changed

| File | Change |
|------|--------|
| `ui/sms/useSmsKeywordAutoRefresh.ts` | Shared silent Soft refresh hook |
| `app/settings/sms-helper.tsx` | Auto refresh after global keyword persist |
| `ui/sms/SmsAccountKeywordEditor.tsx` | `onKeywordsPersisted` after account chip persist |

Not touched: `package.json`, `package-lock.json`, `domain/sms/keywordGate.ts`.

## Self-review

- **KISS:** One hook, one callback prop; reuses `refreshCatchUp` identical to parsing-on and manual Soft paths.
- **DRY:** Global + per-account share `refreshAfterKeywords` from sms-helper screen.
- **No dialog:** Auto path bypasses `useSmsRescan` / `SmsRescanDialog` entirely.
- **syncInFlight:** Rapid edits while sync runs may skip a redundant catch-up (same guard as foreground catch-up); final state consistent after last completed refresh.

## Review fix — pendingCatchUp coalescing

**Finding:** `syncInFlight` caused overlapping `refreshCatchUp` calls to no-op; rapid keyword edits during in-flight catch-up could skip the second refresh.

**Fix (`ui/sms/SmsProvider.tsx`):**
- Added `pendingCatchUp` ref.
- When `refreshCatchUp` is called while `syncInFlight`, set `pendingCatchUp` instead of returning silently.
- In `refreshCatchUp` / `refreshFullRescan` `finally`, if `pendingCatchUp` is set, clear it and re-invoke `refreshCatchUp` once.

Soft/Hard parsing gates and manual rescan entry points unchanged.

### Verification

```
npm run typecheck
```
Exit 0 — clean.

```
npm test -- ui/sms/__tests__/catchUpCoalescing.test.ts application/sms/__tests__/sync.test.ts
```
**7 passed** (3 coalescing + 4 sync).

## Concerns

1. **Parsing Off:** `refreshCatchUp` no-ops when parsing disabled (clears inbox). Keyword edits while parsing Off persist but inbox stays empty until parsing On — consistent with Task 03.
2. **No RTL tests:** Wiring verified by typecheck + existing parse/sync tests; manual QA on device recommended for inbox UX after skip chip add.

## Acceptance criteria

- [x] Adding or removing a global keyword chip triggers silent Soft refresh after persist
- [x] Adding or removing a per-account keyword chip triggers silent Soft refresh after persist
- [x] Skip / exclude still use exact word or exact phrase matching only
- [x] After adding a Skip or Exclude chip that matches an open SMS, that SMS leaves the inbox on the automatic Soft refresh
- [x] No Soft-refresh confirm dialog for keyword-driven auto refresh
- [x] Manual Soft / Hard refresh behaviour otherwise unchanged
