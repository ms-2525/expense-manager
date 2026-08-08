# 03 — Home period flow shows Investment (2×2)

**What to build:** On Home, for the selected period, the **period-flow** summary and each **account card** show four buckets in a compact **2×2**: **Expense · Investment / Income · Transfer**. Expense no longer includes investment-category spends; Investment shows those outflows. Uses ticket **02** SSOT and live flags from ticket **01**. Balances swipe page (Balance · Outstanding · Net stock) stays as today.

**Blocked by:** 01 — Mark expense categories as Investment; 02 — Shared reporting SSOT.

**Status:** ready-for-agent

**Parent design:** design spec Home stories + shared SSOT wiring  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` + `docs/UI.md` tokens (mandatory).

### Agent delivery notes (best output)

- Wire storage/home stat lines so each expense line knows **categoryIsInvestment** (from category flag; F1 live — no txn rewrite).  
- **Must call ticket 02** totals/classifier — do not re-split expense in the Home hook or AccountCard.  
- Preserve existing period window filtering and transfer undoubling behaviour; only the expense split is new.  
- Summary widget and account cards share the same totals **shape** (investment minor + count).  
- UI: height-conscious 2×2; short labels OK if needed; **existing orange** for Investment; no new palette.  
- When owner toggles SIP investment off in Settings and returns to Home, numbers rebucket without data migration.  
- Do not change account **balance** math.

### Acceptance criteria

- [ ] Home period-flow summary shows Expense, Investment, Income, Transfer for the selected window
- [ ] Each home account card shows the same four period stats in a compact 2×2
- [ ] Marking a category Investment moves its period expense amounts from Expense → Investment on Home
- [ ] `Expense + Investment` (for expense-type money in window) matches pre-split all-expense behaviour (E1)
- [ ] Balances summary page unchanged in structure and meaning
- [ ] Investment uses existing orange accent
- [ ] Uses shared SSOT from 02 (no duplicate split logic in UI)
- [ ] Tests updated/added at domain or existing home-summary seam as appropriate
- [ ] `npm test` / `npm run typecheck` green
- [ ] **Milestone audit — logic:** Manually or via tests: toggle flag, multi-account, refunds on investment category, transfer still correct; Home summary vs card totals consistent for same account/window
- [ ] **Milestone audit — UI:** 2×2 readable on a small phone width; card height not bloated; labels don’t wrap into huge blocks; matches app chrome

### Done means

Owner marks SIP investment, adds expense to SIP, sees it under Investment on Home (not Expense), balances still correct.
