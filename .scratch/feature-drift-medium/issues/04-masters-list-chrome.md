# 04 — Masters list chrome: shared search + empty

**What to build:** Sibling Settings master lists feel like one family. Simple masters (tags, payees, payment modes, …) get the same search + proper empty state pattern categories already use where cheap; recurring gains Active/Paused (or equivalent) chips consistent with other toolbars — without a giant redesign.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Simple master manage screens: shared search (or filter) + EmptyState, not only plain Text.
- [ ] Categories/subcategories keep existing All/Expense/Income behaviour (no regression).
- [ ] Recurring list exposes Active/Paused (or equivalent) chrome consistent with sibling toolbars.
- [ ] No new master types or scope rules.
- [ ] Relevant tests / typecheck green.

## Explicit non-goals

- Soft/Hard SMS chooser (low / follow-up).
- Subcategory top-level Settings hub row (low / follow-up) unless it falls out cheaply from shared chrome — prefer leave out.
- Redesigning master create/edit forms.
