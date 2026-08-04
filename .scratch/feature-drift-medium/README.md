# Feature drift — medium-severity fixes

**Goal:** Close the remaining medium audit gaps so chrome, navigation, and mid-migration duplicates stay honest — without sprawling refactors or touching money-schema.

**Source:** Feature-drift audit (Medium findings, Aug 2026) + leftovers called out from the high epic.

**Already closed by high epic (do not re-ticket):**

| Audit ID | Finding | Closed by |
|----------|---------|-----------|
| M1 | Attachments on cards + paint invalidation | High 04 |
| M4 | Statement header Add when read-only | High 02 |
| M5 (partial) | Credit Card badge on Home AccountCard | High 06 |
| M8 | SMS message time on card + long-press transfer tip | High 08 |

**Implementation rules (clean / maintainable):**

- Deepen existing seams. Do **not** invent parallel frameworks.
- Prefer delete/orphan cleanup and shared helpers over new abstractions.
- Each ticket is a vertical slice: behaviour + tests green on its own.
- **No SQLite schema / migrations** unless a ticket explicitly says otherwise (none of these should need it).
- Prefactors stay **inside** the ticket that needs them.

| # | Ticket | Blocked by | Status | Audit |
|---|--------|------------|--------|-------|
| 01 | Delete orphaned link-search overlay stack | None | ready-for-agent | M2 |
| 02 | One enrich path + one tag-junction loader | None | ready-for-agent | M3 |
| 03 | Settings Accounts: last-txn reconciled badge | None | ready-for-agent | M5 remainder |
| 04 | Masters list chrome: shared search + empty | None | ready-for-agent | M6 |
| 05 | Global Transactions SMS header | None | ready-for-agent | M7a |
| 06 | Home period I/E/T → matching ledger window | None | ready-for-agent | M7b |
| 07 | SMS scope/dup + notification permission DRY | None | ready-for-agent | M9 |

**Recommended agent order:** `01 → 03 → 05 → 06 → 04 → 02 → 07`  
(User-visible / dead-code first, then masters chrome, then storage/SMS DRY.)

**Frontier (parallel OK):** **01, 02, 03, 04, 05, 06, 07** are independent — no hard blockers between them. Prefer not to parallel-edit the same SMS or masters files.

**Out of this epic (low / later):** analysis drill row-cap + “open in ledger”, paint side-doors / status type mirror, Soft/Hard PRD single chooser, subcategory settings reachability, `prototype/transaction-screens` delete.
