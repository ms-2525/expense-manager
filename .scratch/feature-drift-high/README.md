# Feature drift — high-severity fixes

**Goal:** Close the high-severity incomplete updates from the Aug 2026 audit so list/search/analysis/SMS/Cards surfaces stay honest and consistent — without sprawling refactors.

**Source:** Feature-drift audit (High findings, Aug 2026) — search/list/analysis/SMS/Cards incomplete updates.

**Implementation rules (clean / maintainable):**

- Deepen existing seams (search match brain, shared ledger card, analysis line mapper, SMS sync identity). Do **not** invent parallel frameworks.
- Prefer one shared presentation path over surface-specific forks.
- Each ticket is a vertical slice: behaviour + tests green on its own.
- Prefactors stay **inside** the ticket that needs them (search read API inside 03; card pill extension inside 04).

| # | Ticket | Blocked by | Status |
|---|--------|------------|--------|
| 01 | Month ledger header = that month’s closing balance | None | done |
| 02 | Statement list header respects read-only (no Add) | None | done |
| 03 | Search covers real history (pool + account scope) | None | done |
| 04 | Tags + attachment marks on ledger cards; Tags in filters | None | done |
| 05 | Analysis drill cards match Global ledger chrome | 04 | done |
| 06 | Credit-card doors: Home/ledger ↔ Cards + incomplete → edit | None | done |
| 07 | SMS fingerprint identity: live ≡ inbox rescan | None | done |
| 08 | SMS parse cautions survive into Add (+ tray) | 07 | done |

**Recommended agent order:** `01 → 02 → 03 → 04 → 05 → 06 → 07 → 08`  
(Small correctness first, then search/list/analysis, then Cards, then SMS chain.)

**Frontier (parallel OK):** any ticket whose blockers are done — initially **01, 02, 03, 04, 06, 07**.

**Out of this epic (follow-up):** orphaned link-search overlay delete, enrich/tag-loader DRY, Soft/Hard PRD sync, masters list chrome, Home period → ledger handoff, Global SMS header, prototype delete.
