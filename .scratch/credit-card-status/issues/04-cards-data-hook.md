# 04 — Cards data load seam (storage → domain → hook)

**What to build:** A thin application data path that loads credit-card accounts and the transactions needed for status, calls the domain status builder, and exposes hub list + per-account detail snapshots to UI (hook or equivalent). Loading / error / retry patterns match existing tabs (e.g. Home / Analysis). Still no full Cards chrome required beyond whatever is needed to verify data in isolation if useful.

**Blocked by:** **03** — Domain: credit card status engine  
**Implement order:** **3rd**

**Status:** ready-for-agent

**Parent:** `01-credit-card-status-spec.md`  
**Code standard:** Follow **`/clean-maintainable-code`** for every change in this ticket (mandatory).

### Clean / maintainable code (required)

- **UI ≠ domain ≠ storage:** storage maps rows → domain inputs; hook presents snapshots; **no FIFO/CF math in the hook or components**.
- Reuse existing account / transaction read APIs; do not invent parallel SQL if current readers suffice.
- Libraries-first for any new async/cache patterns only if already project-standard (e.g. existing query patterns).
- Fail visibly on load errors; no silent catch.
- Keep the hook/module focused — one job: load + map + call domain.

### Behaviour

- Filter accounts to credit-card behaviour; respect sort order and archived flag.
- For each card (or on demand for detail), supply ledger facts the domain needs.
- Incomplete cards still returned with outstanding/limit for hub badge row.
- Reload-friendly API for pull-to-refresh / tab focus if other tabs do that.

### Acceptance criteria

- [ ] UI can obtain hub-ready list of card status snapshots without embedding domain rules
- [ ] Detail can obtain cycles for one account id
- [ ] Incomplete / archived / empty sets handled without crashing
- [ ] Load error surfaceable to UI (message + retry capability as elsewhere)
- [ ] **clean-maintainable-code** followed; domain remains pure
