# Cash-flow scope consistency — spec

**Status:** ready-for-agent (pending seam + ticket approval)  
**Feature slug:** `cash-flow-scope-consistency`

---

## Problem Statement

Users see money amounts across the app with **inconsistent meaning** for the same symbols:

- **Green** and **red** sometimes mean cash inflow/outflow (+/− signed cash flow), and sometimes mean “this is an income/expense bucket” with **unsigned** magnitudes.
- On **Home**, period wells can show `₹500` in red for an expense while the **account ledger** shows `−₹500` in red for the same transaction in the same period.
- On **Home account cards**, **transfer** appears as a neutral volume while the **account ledger** shows signed transfer in (+) or out (−).
- **Analysis** can show **signed transfer math** in totals/calendar when one account is selected, but **list cards** still use portfolio transfer presentation (unsigned grey).

This teaches multiple mental models. Users expect **one product language**:

- **+ green** = cash inflow  
- **− red** = cash outflow  
- **Portfolio / all-accounts views (Rule A):** transfers are **unsigned on rows** and contribute **0** to net cash flow  
- **Single-account views (Rule B):** transfers are **signed** (out −, in +) and **included** in net  

Today, Rules A and B are implemented for **global transaction lists**, **account ledgers**, and **analysis aggregates**, but **not** for Home period flow, and not consistently for analysis **cards**.

---

## Solution

Unify **all cash-flow display and period aggregation** behind **two explicit scopes** — **portfolio** and **account** — with one domain seam and shared tests. Every surface that shows **period flow** or **transaction line cash flow** must call that seam; colours and +/− always follow signed cash-flow polarity.

**Rule A — Portfolio scope**

- Income: form + → cash +; form − → cash −  
- Expense: spend → cash −; refund → cash +  
- Transfer row: absolute amount, muted, no +/−  
- Transfer in period net / bucket total: **0** (count may still show activity)  
- Investment split: still presentation-only; lifestyle expense vs investment uses signed deltas  

**Rule B — Account scope**

- Same income/expense polarity as Rule A  
- Transfer out → −; transfer in → +  
- Period nets include transfer deltas  
- Must match account ledger totals for the same account and date window  

**Unchanged (not cash-flow list rules)**

- **Balance / outstanding** widgets remain **stock** (what you hold), not period flow — still display-signed, green/red by sign.  
- **Transaction form / detail hero** remain **form editing** semantics (expense spend stored positive, field colouring for entry) — not list-line cash flow.  
- **Cards tab** remains statement visualization domain.  

After delivery, a user can learn once: **lists and period stats use +/− cash flow; balance is what you have; the form is where you type.**

---

## User Stories

1. As a user, I want **+ amounts in green** everywhere they mean money came in, so that I do not relearn colours per screen.  
2. As a user, I want **− amounts in red** everywhere they mean money went out, so that refunds and reversals read consistently.  
3. As a user, I want **positive income** to show as **+ inflow**, so that salary and credits read as money in.  
4. As a user, I want **negative income** to show as **− outflow**, so that chargebacks and corrections read as money out.  
5. As a user, I want **expense spend** to show as **− outflow**, so that spending matches my bank’s “money left” intuition.  
6. As a user, I want **expense refunds** to show as **+ inflow**, so that returns match credit on the account.  
7. As a user, on **Global Transactions**, I want **transfers without +/−** in grey, so that I know they moved money between my accounts rather than in/out of my life.  
8. As a user, on **Global Transactions day net**, I want **transfers excluded from net**, so that paying a credit card does not look like income or expense.  
9. As a user, on **an account ledger**, I want **transfer out as −** and **transfer in as +**, so that the ledger matches that account’s balance change.  
10. As a user, on **an account ledger day/month net**, I want **transfers included**, so that net reflects real balance movement for that account.  
11. As a user, on **Home** for a **single account card**, I want period **Expense / Investment / Income / Transfer** to match what I would see on that account’s ledger for the **same period**, so that Home and ledger never disagree.  
12. As a user, on **Home portfolio summary** (period-flow page), I want **signed cash-flow totals** with **transfer net zero**, so that portfolio period health matches Global Transactions logic.  
13. As a user, I want **investment-category expenses** separated from lifestyle expense **without changing cash-flow sign**, so that orange investment still means signed outflow unless refunded.  
14. As a user, in **Analysis (All accounts)**, I want calendar and period totals to **ignore transfer cash flow in net**, so that portfolio analysis matches Global Transactions.  
15. As a user, in **Analysis (one account selected)**, I want **calendar and totals** to use **account transfer signs**, so that filtered analysis matches that account’s ledger.  
16. As a user, in **Analysis drill lists** with **one account selected**, I want **transfer rows signed +/−** like the ledger, not unsigned grey, so that cards and numbers on the same screen agree.  
17. As a user, in **Analysis drill lists** with **All accounts**, I want **transfer rows unsigned grey** like Global Transactions, so that portfolio browsing stays neutral on transfers.  
18. As a user, on **transaction search**, I want the same signing as Global Transactions, so that search is not a second rule set.  
19. As a user, on **Excel import preview**, I want the same signing as Global Transactions, so that preview matches post-import lists.  
20. As a user, on **recurring catch-up**, I want the same signing as Global Transactions, so that catch-up rows match the tab list.  
21. As a user, on **linked transaction net** on detail, I want signed cash-flow net across linked partners, so that split/refund groups show true money in/out.  
22. As a user, I want **Home balance / outstanding / net stock** to remain about **what I have**, not period flow, so that I do not confuse balance with income.  
23. As a user editing a transaction, I want the **form amount field** to stay in **entry format**, so that I am not forced to type negative spends.  
24. As a user, I want **account balance on Home cards** to stay **display-signed** (including credit-card debt as −), so that debt still reads as red negative.  
25. As a maintainer, I want **one domain seam** for scope + signing, so that future screens cannot accidentally fork polarity.  
26. As a maintainer, I want **characterization tests** that fail before the fix and pass after, so that regressions are caught in CI.  
27. As a maintainer, I want **parity tests** (Home account period = ledger period for same fixture), so that “everywhere” is enforceable.  
28. As a user, I want **txn counts** on Home period cells to remain accurate when transfer math changes, so that volume metadata is still useful.  
29. As a user, I want **Global Transactions transfer count** on a day to still reflect transfer activity even when net is zero, so that I see busy transfer days.  
30. As a user, I want **negative investment refunds** to reduce investment outflow (signed +), not flip to income, so that R1 behaviour is preserved.  

---

## Implementation Decisions

### Single domain seam (target: one module, few public entry points)

Introduce a **cash-flow scope** API in the money domain layer that supersedes ad-hoc call-site branching:

- **Scope enum:** `portfolio` | `account` (maps to today’s `global` | `account` ledger list scope).  
- **Line display:** given scope, transaction type, primary form amount, and optional account context → signed minor for display + whether transfer is **neutral** (portfolio only).  
- **Period fold:** given scope, signed account stat lines, optional account id, date window → period totals struct aligned with ledger period totals (expense / investment / income / transfer / net minors + counts).  

**Expand–contract migration:** new API wraps existing primitives first (`cashFlowListSignedAmountMinor`, `signedDeltaForAccount`, `globalListDayDeltaMinor`, `classifyReportingFlow`, `addLedgerStatLine`) — no big-bang rename. Call sites migrate in vertical slices; old exports remain until contract phase.

### Home period flow — replace form-volume fold with signed ledger fold

Home already loads **signed `deltaMinor` per account line** for period stats. Portfolio and per-account period summaries should **stop converting deltas back to form volumes** for display. Instead:

- **Account scope:** fold signed lines for one account in window — same math as account ledger period stats (Rule B).  
- **Portfolio scope:** fold signed lines across accounts in window; each transfer leg contributes **0** to transferMinor and net transfer effect; dedupe transfer **count** to unique transactions (not double-count legs) where product currently shows one transfer per txn.  

Investment vs lifestyle split continues via `classifyReportingFlow` on signed expense deltas (E1/R1 preserved).

### Home UI — sign-driven colour, not fixed bucket tone

Remove forced `amountTone` overrides on period summary stats where they mask sign (expense always red without minus). Use **signed amount formatting** for period flow widgets and account card stat wells: `formatSignedMoneyMinor` or equivalent + `moneyColor(moneyColorRoleForSigned(minor))`. Investment keeps **orange** accent as presentation overlay on signed amounts.

### Analysis cards — scope follows filter

When Analysis account filter is **All accounts** → portfolio card presentation (neutral transfer). When **exactly one account** selected → account card presentation (signed transfer, same as ledger). Scope propagates from analysis state into the shared line→card mapper; **do not** fork a second card component.

### Ledger list card — scope explicit

Today, global vs account is inferred from `showRunningBalance`. Prefer an explicit **scope** prop (default account for backward compat) so Excel import preview and analysis can set portfolio scope without implying running balance semantics.

### Storage layer

No schema changes. Home money load and search enrichment keep producing signed deltas; only **consumers** change.

### Documentation

Update implementation doc section for Home period flow and cash-flow scope so user-visible behaviour matches code.

---

## Testing Decisions

### What makes a good test here

- Test **external behaviour** at the **domain seam** — given fixture lines + scope + window, assert minors, signs, and neutral-transfer flags.  
- **Do not** test React component colour styles directly; test the **numbers and roles** the UI is told to render.  
- **Parity tests** are the confidence backbone: same fixture → account Home fold equals account ledger fold; portfolio Home fold equals Global day-net logic.  

### Modules to test

1. **New cash-flow scope module** — matrix tests (type × sign × scope).  
2. **Home period summary** — update expectations from unsigned volumes to signed cash flow; add parity cases with ledger period stats.  
3. **Analysis lines** — scope-aware card amount + calendar (existing tests extended).  
4. **Existing** `linkSearch`, `ledgerPeriodStats`, `runningBalance` tests — remain green; scope module delegates to them initially.  

### Prior art

- `domain/transactions/__tests__/linkSearch.test.ts` — signing matrix  
- `domain/money/__tests__/ledgerPeriodStats.test.ts` — `globalListDayDeltaMinor`, investment split  
- `domain/money/__tests__/homePeriodSummary.test.ts` — window + E1/R1 (will change expectations)  
- `domain/analysis/__tests__/analysis.test.ts` — `computeTransferTotals`, calendar  

### Red–green workflow (95%+ confidence)

1. **Ticket 01:** land scope module + expanded tests; **new parity tests fail** on current Home helpers (documents gap).  
2. Run `npm test` + `npm run typecheck` — record baseline failure set.  
3. **Tickets 02–05:** implement slices until parity + matrix tests pass.  
4. **Ticket 06:** full suite green + manual smoke checklist (Home card vs ledger, Global transfer, Analysis filtered).  
5. Target: **no remaining caller** of unsigned Home period fold for user-visible amounts; parity tests enforce account scope; portfolio transfer-zero tests enforce Rule A.  

---

## Out of Scope

- Transaction **form** and **detail hero** amount field semantics (form entry, not list cash flow).  
- **Cards tab** statement / cycle visualization.  
- **Balance / outstanding** stock widgets (display-signed balances stay as-is).  
- Changing **transfer storage** or double-entry mechanics.  
- New reports or analysis ranking algorithms.  
- Visual redesign of Home layout (only number sign/colour semantics).  
- Excel export column sign rules (unless already tied to list signing — verify separately).  

---

## Further Notes

### Proposed test seam (confirm with owner)

**Highest seam:** `domain/money/cashflowScope` (name TBD) with:

- `cashflowLineDisplay(scope, …)`  
- `cashflowPeriodTotals(scope, lines, window, accountId?)`  

All list cards, Home hooks, and analysis mappers become thin callers. UI keeps `formatSignedMoneyMinor` + `moneyColor`.

Does this seam match your expectation — **one money-domain module**, parity tests at fold + line level, UI only formats?

### Relationship to investment categories SSOT

`classifyReportingFlow` / E1 / R1 remain the investment split inside signed folds. This work changes **polarity and scope**, not investment taxonomy.

### Risk

Home period-flow page currently shows **positive expense magnitudes**. After change, expenses show **negative** with minus sign — intentional UX alignment; counts unchanged.

---

## Testing seam approval

**Proposed:** single domain module `cashflowScope` with matrix + parity tests before UI migration.  
**Please confirm** this matches expectations before tickets are published to `.scratch/cash-flow-scope-consistency/issues/`.
