# 04 — Cards statement one walk

**What to build:** Opening a credit-card statement cycle (or card detail that currently loads status and a full account ledger independently) does **one** coordinated data load for that account instead of two independent full history walks. User still sees the same cycles, lines, and status; open feels faster and does less SQLite/JS work. Freshness still follows the shared invalidation + soft revalidate contract.

**Blocked by:** 01 — Shared paint invalidation seam; 03 — Cards hub slim load + paint

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Statement / card detail path no longer performs two independent full-account transaction loads that could be one coordinated read (status inputs + ledger presentation as needed).
- [ ] Visible cycle status, amounts, and statement line lists match pre-change behaviour for the same data.
- [ ] Soft paint / cache behaviour remains correct: after a write touching the account, re-open does not show permanently stale status or lines.
- [ ] Hub (ticket 03) still correct; no regression to hub paint invalidation.
- [ ] Tests cover the coordinated load or prove single-walk intent; existing ledger + cards tests green.
- [ ] Typecheck green.

## Clean / maintainable

- One storage (or application) interface for “card account context for UI” is preferred over screens calling two unrelated loaders.
- Ledger presentation may still use the account-ledger paint cache; do not duplicate a third cache without need.
- Domain status math stays pure.

## Explicit non-goals

- New statement tables or schema
- Redesign of Cards UI
- Month-scoped SQL for non-card account ledgers
- Analysis or Home changes
