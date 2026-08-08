# Investment categories

**Parent design (canonical product lock):**  
`docs/superpowers/specs/2026-08-08-investment-categories-design.md` (`ready-for-agent`)

**Git restore point (pre-feature code):** tag `pre-investment-categories`

Owner is a **non-coder / vibe-coder**. Agents implement end-to-end. Do not ask the owner to write TypeScript; deliver working behaviour + tests + docs updates where the ticket says so.

## Product one-liner

Expense categories can be marked **Investment**. Transactions stay **expense** type. Home and Analysis **reporting only** split lifestyle **Expense** vs **Investment** (shared domain SSOT). Math identity: `Expense_display + Investment = old all-expense total`. No dedicated Investment report tile — use Analysis **flow chip**.

## Implement order (for AI agents)

| # | Title | Blocked by | Delivers |
|---|--------|------------|----------|
| **01** | Mark expense categories as Investment | None | Flag + Settings UI + rules |
| **02** | Shared reporting SSOT | None (parallel with 01) | Pure classifier + flow totals + tests |
| **03** | Home Investment 2×2 | 01, 02 | Summary + account cards |
| **04** | Analysis Investment flow | 01, 02 | Flow chip + all flow reports |
| **05** | Form Inv badge | 01 | Category dropdown marker |
| **06** | Excel + full backup | 01 | Import/export/restore |
| **07** | Docs + full audit | 03–06 | IMPLEMENTATION + E2E verify |

**Frontier:** start **01** and **02** in parallel. Then **03** and **04** (and **05**/**06** after 01). Finish with **07**.

```
01 ─────────────┬──► 03 ──┐
                ├──► 04 ──┤
02 ─────────────┘         ├──► 07
01 ──► 05 ────────────────┤
01 ──► 06 ────────────────┘
```

## Agent checklist (every ticket)

1. Read the **parent design spec** (product locks A/E1/R1/F1/O1/K2/M1/Home/Analysis/Excel/backup).  
2. Read **this ticket** only — do not invent income-side investment, investment accounts, or a dedicated Investment report.  
3. Follow **`/clean-maintainable-code`** + repo **`AGENTS.md`** (layers, tokens, Zod, money minor units, no drive-by restyle).  
4. Prefer **shared domain SSOT** (ticket 02) for all expense/investment split math — never reimplement the split in a screen.  
5. Run **`npm test`** and **`npm run typecheck`** before claiming done (or the project’s established equivalents).  
6. **Mandatory milestone audit** (logic + UI where applicable) — see each ticket. Do not mark the ticket complete or unblock dependents until the audit is written up in the ticket file or PR notes.  
7. User-visible behaviour → update **`docs/IMPLEMENTATION.md`** when the ticket says so (ticket 07 consolidates; earlier tickets may leave a short note if behaviour already ships).

## Milestone audit (required on every ticket)

After implementation and automated tests:

| Audit | What to do |
|-------|------------|
| **Logic** | Re-walk product rules this slice touches against the design spec. Manually or with tests: E1 identity, R1 negatives, F1 live toggle, O1/K2, presentation-only flow. Fix gaps before done. |
| **UI** | If the ticket has chrome: tokens (orange for Investment), existing badge/chip patterns, compact Home 2×2, Analysis flow chip — match app, no new design system. If no UI: note N/A and confirm domain stayed UI-free. |

## Out of scope (all tickets)

Income investment flag · new txn type · investment accounts · dedicated Investment hub report · seeded investment categories · bulk mark · per-txn investment override · changing cashback rules.
