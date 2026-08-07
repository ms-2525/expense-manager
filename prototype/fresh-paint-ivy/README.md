# PROTOTYPE — Fresh paint (Ivy-inspired)

**Throwaway.** Not production UI.

## Question

Does an **Ivy Wallet–style** chrome (light canvas, purple accent, soft cards, big balance, FAB) work for **our** feature set — without changing features?

## Open

```text
prototype/fresh-paint-ivy/index.html
```

Open that file in a browser (double-click or drag into Chrome/Edge).

## 10 screens

| # | Screen | Notes |
|---|--------|--------|
| 1 | Home | Total balance, income/expense, account strip, recent, FAB + tabs |
| 2 | Account · month hub | Colored account hero + month tiles |
| 3 | Month · transactions | Closing balance, filters, day-section ledger |
| 4 | New · Expense | Type switch + amount stage + fields |
| 5 | New · Income | Same form chrome, green polarity |
| 6 | New · Transfer | From / to + swap |
| 7 | Global transactions | All-accounts list + period chips |
| 8 | Search | Query, filters, results + recent searches |
| 9 | Credit card | Card hero, utilization, due, cycle txns |
| 10 | Settings | Grouped rows (masters, backup, prefs) |

## Navigation

- Left **rail** — jump any screen  
- In-phone taps (tabs, FAB, accounts, months, back)  
- Keyboard: `←` `→` or `1`–`9` / `0` for screen 10  
- URL hash: `#home`, `#month-hub`, `#txn-expense`, …

## What this is / isn’t

| Is | Isn’t |
|----|--------|
| Visual “fresh coat” direction | Real app code |
| Feature-shaped (your flows) | Feature rewrite |
| Light + purple Ivy *mood* | Pixel-perfect Ivy clone or GPL code reuse |

## Next (if you like it)

1. Extract tokens → `ui/theme/tokens.fresh.ts` (or similar).  
2. Restyle Home + tab bar + FAB first.  
3. Keep `domain/` / `storage` / routes unchanged.
