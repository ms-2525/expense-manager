# 02 — Local database + money helpers (minor units)

**What to build:** Phase A database schema lives on the phone (SQLite). Money is stored as **integer paise** (e.g. ₹10.50 → 1050), never raw JS floats. Shared helpers convert display ↔ storage for all later features.

**Blocked by:** 01 — App shell + Offline/Online first choice + dark theme

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated (must pass):** convert 10.50 ↔ 1050; signed amounts for refunds; zero-padding rules as needed; schema creates all Phase A tables from PRD §27.
- **You:** No full money UI yet — confirm terminal/unit tests pass; optional debug screen only if useful.

**Acceptance criteria**

- [ ] All Phase A tables from PRD §27 created in SQLite (empty, ready), including icon columns on accounts, categories, subcategories, payment_modes, payees
- [ ] Money helpers: decimal display ↔ minor units; no float ledger math
- [ ] Seed: user_profile defaults, five master scopes = global, system Others categories
- [ ] Automated tests for conversion and schema create
- [ ] Domain modules start under clear boundaries (money/storage seams)
