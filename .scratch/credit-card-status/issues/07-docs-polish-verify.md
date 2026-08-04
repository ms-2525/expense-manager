# 07 — Docs, polish, end-to-end verify

**What to build:** Ship-ready finish: as-built docs, edge-case polish, and a short verification pass so the Cards feature matches the to-spec and final prototype without regressions.

**Blocked by:** **06** — Cards statement detail UI  
**Implement order:** **6th** (last)

**Status:** ready-for-agent

**Parent:** `01-credit-card-status-spec.md`  
**Code standard:** Follow **`/clean-maintainable-code`** for every change in this ticket (mandatory).

### Clean / maintainable code (required)

- Prefer small fixes over new abstractions.
- Do not leave dead prototype routes or unused debug code.
- Keep IMPLEMENTATION.md as the single as-built doc (project rule).
- No drive-by refactors outside Cards feature surface.

### Work

- Update `docs/IMPLEMENTATION.md` with Cards tab, hub/detail behaviour, domain seam, and viz-only scope.
- Smoke-check: empty, incomplete badge, archive expand, open/red/green/late cycles, hub due-in vs overdue, limit strip.
- Confirm no new DB migration was introduced (v1 derive-only).
- Confirm FloatingTabBar / tabs order: Home · Transactions · Analysis · Cards · Settings.
- Align any remaining chrome gaps with existing app patterns (loading spinner, error retry).

### Acceptance criteria

- [ ] IMPLEMENTATION.md documents Cards as shipped behaviour
- [ ] Edge cases (empty / incomplete / archive / late / overdue / due-in) work end-to-end
- [ ] No schema migration for statement tables
- [ ] Prototype remains throwaway reference; production code is the app
- [ ] **clean-maintainable-code** followed; typecheck/tests relevant to feature green
