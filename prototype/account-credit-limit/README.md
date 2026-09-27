# PROTOTYPE — Account header remaining credit limit

**Throwaway.** Answers: *Where should remaining credit limit sit on account ledger headers for credit cards?*

**Product pick:** **A — header-only, under Bal.** One centered second line in `AccountBalanceStack`:
`Remaining limit ₹38,000` (label muted, amount green/red by polarity, unsigned like Cards `Avail`).

## Open

```powershell
Start-Process "prototype/account-credit-limit/index.html"
```

## What ships (planned, not yet in app)

| Surface | Rule |
|---------|------|
| Months hub / month detail / Recent header (`AccountBalanceStack`) | Credit card **with** `creditLimitMinor != null` → second line `Remaining limit {unsigned money}` under the Bal row. Derived from the **same** balance the header shows: `available = limit + headerBalance.minor` (header minor is signed display: debt negative). Month detail Bal is month-closing, so remaining is as-of-that-close. Hub/Recent Bal is live, so remaining is live. Non-card account **with** `minimumBalanceMinor != null` → same line with floor math: `remaining = Bal − minimum`, floored at ₹0; below the floor appends muted `(₹X short)`. |
| Non-cards, or card with no limit | No second line (nothing extra). |
| Colour | `moneyPositive` when available ≥ 0, `moneyNegative` when over-limit < 0, `textPrimary` at exactly 0 (same as `MoneyText` unsigned). No second pill — Bal keeps the only `MoneyPolarityPill`. |
| Math SSOT | Same as Cards hub `Avail`: `availableMinor = creditLimitMinor - outstandingMinor`, with `outstandingMinor = -headerBalance.minor`. No recompute in screens; one pure domain helper. |

## Variants in this mock

| Phone | Shows |
|-------|-------|
| 1 | Before (current, no second line) |
| 2 | After — live header, limit ₹50,000, Bal −₹12,000 → Remaining limit ₹38,000 |
| 3 | After — card with no limit → no second line |
| 4 | After — month-closing header + over-limit (limit ₹50,000, Bal −₹52,000 → Remaining limit −₹2,000 red) |
| 5 | After — bank with minimum ₹2,500, Bal +₹1,000 → Remaining limit ₹0.00 (₹1,500.00 short) |

Do not treat this HTML as production source of truth — RN ships from `ui/accounts/accountLedgerChrome.tsx` + tokens.
