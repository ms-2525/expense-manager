# 02 — Domain: statement cycle windows & due dates

**What to build:** Pure calendar math so any later ticket can ask: given billing cycle day, grace days, and `today`, what is the open statement window, the previous closes, and each due date. Verified by unit tests only (no UI yet).

**Blocked by:** None — can start immediately.  
**Implement order:** **1st** (agents work tickets in number order).

**Status:** ready-for-agent

**Parent:** `01-credit-card-status-spec.md`  
**Canonical:** final to-spec + `docs/superpowers/specs/2026-08-03-credit-card-status-design.md`  
**Code standard:** Follow **`/clean-maintainable-code`** for every change in this ticket (mandatory).

### Clean / maintainable code (required)

- Use **date-fns** (already in stack) for civil date arithmetic — do not invent custom date math.
- Keep helpers **pure**: inject `today` ISO; no `Date.now()` inside pure functions.
- **KISS / YAGNI:** only open window + N closed windows + due dates; no statement tables.
- **One module, one job** in domain dates (or a thin adjacent module); no UI imports.
- Self-documenting names; fail fast on invalid cycle day / grace; no `console.log`.

### Product rules to implement

- Statement period for close day C: **day after previous close → close day inclusive** (e.g. C=15 → 16 Jul–15 Aug).
- Clamp cycle day for short months (reuse existing clamp / `statementCloseParts` patterns).
- Open cycle remains open through the **entire statement-close civil day**; next calendar day starts the new open window.
- Due date = close date + grace days.
- Support building **open + last 12 closed** windows, newest-first listing order for consumers.

### Acceptance criteria

- [ ] Pure API: given cycle day, grace, `today`, returns open window `{ start, close, due }` and closed windows with same shape
- [ ] Close day inclusive; open-through-close-day rule covered by tests
- [ ] Short-month clamp covered by tests
- [ ] Grace add-days across month boundaries covered by tests
- [ ] No SQLite / React in this ticket
- [ ] **clean-maintainable-code** followed; tests green for new domain coverage
