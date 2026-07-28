# 04 — Masters (Global) + Others + Settings CRUD

**What to build:** Full CRUD in Settings for **categories, subcategories, payment modes, tags, payee/payer** in **Global** mode. Optional **icon** on categories, subcategories, payment modes, payees (and accounts on ticket 03). System **Others** (income + expense) is selectable but not editable/deletable and has no subcategories. Transaction form will use searchable dropdowns later; this ticket delivers the master lists and manage screens.

**Blocked by:** 03 — Accounts end-to-end

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** Others cannot be deleted/edited; unique names per type rules.
- **You:** Add category “Food”; add subcategory; add payment mode UPI; add tag; try delete Others → blocked; delete a user category (no txs yet or reassignment ready for when txs exist).

**Acceptance criteria**

- [ ] Five master types CRUD in Settings
- [ ] Default scope Global for all types
- [ ] System Others (income + expense) rules enforced
- [ ] Category delete → reassign txs to Others when txs exist
- [ ] Payment mode / payee / tag delete clears links on txs (when txs exist)
- [ ] Subcategory delete nulls subcategory on txs
- [ ] Starter seed pack present (exact names can be simple defaults)
- [ ] Icons optional on masters; stored as icon key; display once in pickers (PRD §12 / §28)
