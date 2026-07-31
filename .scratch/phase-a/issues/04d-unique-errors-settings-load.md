# 04d — Unique-error honesty + settings load/save feedback

**PRD:** supports save honesty §19 / Settings display prefs  
**Blocked by:** 04a — Master icon write boundary + simple-master storage DRY  
**Status:** implemented  
**Canonical:** PRD v4.17 + clean-maintainable-code audit  
**Parallel:** may run beside 04b / 04c after 04a lands  
**Why before 05:** Transaction and master saves will reuse the same SQLite error mapping; false “name already exists” and silent settings loads are easy to multiply.

## What to build

1. **Unique-name honesty** — Product messages like “already exists” appear only when a **unique / primary-key name clash** happened — not for every SQLite “constraint” failure (FK/check/etc.). Other failures still show a clear generic or specific message, never silent success.
2. **Settings load/save feedback** — Display preference screens (date format, amount format) and similar profile detail loads surface failures the way master lists do (visible error + retry or notice). Optimistic UI still rolls back on failed save.

Demoable: force a duplicate master name → correct message; force a non-unique DB failure (if testable) → not mislabeled as duplicate; fail profile load/save → user sees it.

## Acceptance criteria

- [x] Unique-name detection is tight enough that non-unique constraint failures are not always labeled “name already exists”
- [x] Duplicate master/account-type/account names still show the existing clear product messages
- [x] Date format and amount format screens surface load failures (not only stop a spinner)
- [x] Failed format save rolls back optimistic UI and shows an error
- [x] Automated tests cover unique vs non-unique error classification where practical
- [x] `npm test` and `npm run typecheck` pass
- [x] `docs/IMPLEMENTATION.md` only if user-visible settings error behaviour is documented there

## Out of scope

- Full typed `AppError` hierarchy across the app (deferred polish)
- Replacing every system `Alert` (ticket 13 polish)
- Home data loading rewrite (ticket 08)
