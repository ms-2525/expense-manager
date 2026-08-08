# Investments report — HTML prototype

Open `index.html` in a browser (double-click or `npx serve`).

## What this explores

A dedicated **Analysis → Investments** report (separate gallery tile), shaped like the shipped **Categories** matrix:

- Rows = investment-flagged expense categories (+ expandable subcategories)
- Columns = last N months + sticky **Total**
- **Summary strip**: **Invested** (outflows) · **Matured** (inflows) · **Net** for the selected window
- **View pills**: **Outflows only** · **Inflows only** · **Net** (replaces the Expense/Income flow chip on this screen)

## Product questions to resolve before build

1. **Maturity inflows** — Today only *expense* categories can be `is_investment`. Maturities are usually **income**. Options: paired income category names, explicit maturity link on income txs, or allow marking income categories as investment return.
2. **Net semantics** — Per-month net (in − out) vs cumulative “still invested” (running sum of out − in).
3. **Hub tile** — Current shipped spec uses flow chip **Investment** on Categories instead of a dedicated tile; this prototype assumes a dedicated report if owner wants invested vs matured as the primary lens.

## Mock data story

| Category | Outflows | Inflows |
|----------|----------|---------|
| MF SIP | ₹15k/month (Equity + Debt) | — |
| Fixed Deposit | ₹1L in Jan | ₹1.08L maturity in Jun |
| PPF | ₹1.5L in Apr | — |
| Stocks | Buys in Feb/May | Dividends Mar/Jun |
