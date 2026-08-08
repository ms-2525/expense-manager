# 01 — Mark expense categories as Investment (settings end-to-end)

**What to build:** The owner can turn **Investment** on or off for an **expense** category in Settings. The flag is saved, shows a badge on the category list, cannot apply to system **Others**, and cannot stay on if they try to change kind to Income without turning it off first. Master scope conversion keeps the flag. After this ticket, reporting may still treat those categories as normal expense until 03/04 — that is OK.

**Blocked by:** None — can start immediately (parallel with 02).

**Status:** ready-for-agent

**Parent design:** `docs/superpowers/specs/2026-08-08-investment-categories-design.md`  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` (mandatory).

### Agent delivery notes (best output)

- Vertical slice: **schema + storage write/read + Settings Categories UI + rules + tests**.  
- Default flag **off**. No seed investment categories.  
- Income categories: **no** Investment toggle (hidden/disabled).  
- System Others: **cannot** be investment (O1).  
- Kind expense→income while Investment on: **block with clear error** (K2), do not silent-clear.  
- Subcategories: no separate flag; parent only.  
- Scope conversion: **copy** `is_investment` when cloning/merging categories.  
- Zod (or existing masters validation) at write boundary.  
- Do **not** change Home/Analysis/form reporting math in this ticket (unless trivial plumbing of the field is required for later).  
- Prefer additive schema/default so existing installs stay safe.

### Product rules

| Rule | Behaviour |
|------|-----------|
| A | Flag on expense categories only — not a third `kind` |
| S1 | Create + edit toggle; list badge |
| O1 | Others never investment |
| K2 | Turn Investment off before kind→Income |
| F1 foundation | Flag is live property of category (consumers in later tickets) |
| Seeds | None |

### Acceptance criteria

- [ ] Expense category create/edit can set Investment on/off; value persists across app restart
- [ ] Categories list shows Investment badge when on
- [ ] Income create/edit has no usable Investment control
- [ ] System Others cannot be marked investment
- [ ] Updating kind to Income while Investment is on fails with a clear user-visible/error message
- [ ] Master scope conversion preserves the flag
- [ ] Automated tests cover write rules (Others, K2, expense-only) and round-trip
- [ ] `npm test` / `npm run typecheck` green for touched areas
- [ ] **Milestone audit — logic:** Re-verify O1, K2, expense-only, default off, scope copy; fix any gap
- [ ] **Milestone audit — UI:** Toggle placement matches existing category editor patterns; list badge readable; no new hex colors or parallel form system
- [ ] Short note for implementer of 03–06: field name / how to read flag on category rows (no need for a new architecture)

### Done means

Owner can mark e.g. “SIP” as Investment in Settings and see the badge. Dependents 03–06 may start after this audit.
