# 04 — Analysis Investment flow chip (all flow reports)

**What to build:** Analysis **flow chrome** gains **Investment** wherever Expense | Income | Transfer already appear. Choosing **Expense** excludes investment-category expense; choosing **Investment** shows only those lines in the same report shapes (categories matrix, top, breakdown, calendar, etc.). Compare/trends include investment consistently. **No** new dedicated Investment hub report tile. Cashback report rules stay unchanged. All split math goes through ticket **02** SSOT.

**Blocked by:** 01 — Mark expense categories as Investment; 02 — Shared reporting SSOT.

**Status:** ready-for-agent

**Parent design:** design spec Analysis stories; presentation-only flow  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` + `docs/UI.md` (mandatory).

### Agent delivery notes (best output)

- Analysis lines must carry (or resolve) **categoryIsInvestment** from the category flag (F1).  
- Extend flow type with `investment`; wire `showFlow` reports.  
- Filter/rank/matrix paths: use **shared classifier**, not one-off `if` in a single report file.  
- Overview / compare / trends expense side must match E1 (same story as Home).  
- Cashback: do **not** redesign; investment spends may still earn cashback (still expense type).  
- Do **not** add a gallery tile whose only job is Investment if the chip already covers Categories etc.  
- Orange accent for investment presentation where flow color is used.

### Acceptance criteria

- [ ] Flow chip includes Investment on reports that already show Expense | Income | Transfer
- [ ] Expense flow totals/rankings/matrices exclude investment-category expense
- [ ] Investment flow shows only investment-category expense (same report chrome patterns)
- [ ] Compare and trends include investment consistently with E1
- [ ] No dedicated Investment-only hub report required for v1
- [ ] Cashback behaviour unchanged by this ticket’s rules
- [ ] Uses shared SSOT from 02
- [ ] Domain/analysis tests cover split + at least one aggregation path
- [ ] `npm test` / `npm run typecheck` green
- [ ] **Milestone audit — logic:** Cross-check Home (03 if done) vs Analysis expense/investment for the same period and data; toggle flag rebuckets Analysis; refunds; multi-period matrix sanity
- [ ] **Milestone audit — UI:** Chip order/labels clear; investment orange; no broken layout on matrix/top/calendar; no accidental dedicated report tile

### Done means

Owner opens Analysis → Categories (or any flow report) → taps **Investment** and sees SIP-style spend; **Expense** no longer includes it.
