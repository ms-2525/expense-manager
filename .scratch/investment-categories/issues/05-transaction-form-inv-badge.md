# 05 — Transaction form Inv badge on expense categories

**What to build:** When adding or editing an **expense** transaction, the category dropdown still lists expense categories (including investment ones) and shows a trailing **Inv** badge on investment options. Saving remains expense type; balances unchanged. Badge only — no separate section header required (M1).

**Blocked by:** 01 — Mark expense categories as Investment.

**Status:** ready-for-agent

**Parent design:** design spec M1 + transaction entry stories  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` + `docs/UI.md` (mandatory).

### Agent delivery notes (best output)

- Options already filtered by expense kind today — keep that; investment cats are still `kind = expense`.  
- Show compact **Inv** (or “Investment”) badge on the option row; name unchanged.  
- Validation still: expense txn ↔ expense category (investment flag does not change kind).  
- Reuse existing SelectField / option row patterns; orange or muted badge consistent with app chips.  
- Can ship in parallel with 03/04 once 01 is done.  
- No new transaction type; no income dropdown investment in v1.

### Acceptance criteria

- [ ] Expense category picker shows Inv badge on investment-flagged categories
- [ ] Non-investment expense categories have no Inv badge
- [ ] User can select an investment category and save an expense successfully
- [ ] Income picker behaviour unchanged (no investment flag UI required)
- [ ] `npm test` / `npm run typecheck` green for touched areas (option labels/derived tests if present)
- [ ] **Milestone audit — logic:** Confirm saved txn type is still expense; category kind still expense; no validation regression
- [ ] **Milestone audit — UI:** Badge visible but not crushing long names; matches SelectField density; no nested Modal issues

### Done means

Owner sees which categories are investment while logging a normal expense.
