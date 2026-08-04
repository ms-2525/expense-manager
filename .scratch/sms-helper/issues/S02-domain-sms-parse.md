# S02 — domain/sms parse + match pipeline

**What to build:** A pure `domain/sms` module that turns raw SMS text + received time + keyword/account inputs into a candidate decision: skip vs expense/income, amount, date, account match(es), fingerprint id, possible-duplicate flag, and inbox-scope filter helpers — verified with unit tests and fixture bank SMS. Prefer a maintained SMS text helper **behind** the domain API if it fits; keyword gate stays product-owned.

**Blocked by:** S01 — SMS helper store + keyword defaults (sequential agents); can conceptually parallelize with S01 if types are stubbed, but ship after S01 when implementing one-by-one.

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` v1.5 §6, §6.6, §6.7, §13  
**Prototype:** Candidate card behaviours (amount / date tags / account pill / duplicate) inform expected outputs — not UI in this ticket.

## Agent instructions (required)

1. Follow **`/clean-maintainable-code`**: do **not** hand-roll fragile amount/date regex sprawl if a maintained library fits; use date-fns for date logic; keep domain pure (no React, no SQLite); small focused functions; tests as the demo.  
2. After implementation, **check Logic** (expense wins, no-amount still candidate, §6.6 scope, duplicate flag rules, fingerprint stability) **and UI** (none — confirm no accidental UI coupling).  
3. Do **not** wire Android capture or notifications here.

## Acceptance criteria

- [ ] Skip / expense / income keyword gate; **expense wins** if both match  
- [ ] Amount extract (or amount-not-detected); date from text else receivedAt  
- [ ] Account match via account chips (any); unique / multiple / none  
- [ ] Fingerprint id from stable SMS identity inputs  
- [ ] Possible duplicate flag: date + abs(amount) + account when known  
- [ ] Inbox scope helper: Home = all; account with chips → that account; zero chips → unmapped only  
- [ ] Sync-window include helpers usable later by catch-up / Full Rescan / live  
- [ ] Unit tests cover the above with fixture SMS  
- [ ] Logic verified; no UI regressions  

## Out of scope

Storage writes, permission UI, live notify, inbox screens.
