# PROTOTYPE — Visual polish (current app only)

**Throwaway.** Not production.

## Direction

- **Stay** on the shipped design language: deep navy, blue action, Manrope, existing tokens.
- **Not** Ivy Wallet / light purple skin.
- Goal: pick a clearer visual structure **per surface**, then implement in real components.

## Open

```text
prototype/visual-polish/index.html
```

Browser only — no build.

## Surfaces × 3 options

| # | Surface | A | B | C |
|---|---------|---|---|---|
| 1 | **Home** | Compact shipped | Split stats + grid accounts | Hero balance + account strip |
| 2 | **Period control** | Full-width field | Mode card + steppers | Mode chips + date row |
| 3 | **Account · month hub** | Hero + month grid | Stats strip + list months | Year chips + dense months |
| 4 | **Month ledger** | Flat day list | Card per txn | Time column + day totals |
| 5 | **Global transactions** | Filters + flat list | Summary tiles + cards | Dense power list |
| 6 | **New transaction** | Amount + inline fields | Stacked labeled wells | Icon-leading fields |
| 7 | **Credit card** | Panel stats | Navy gradient hero | Badge + progress |
| 8 | **Settings** | Grouped list rows | Section tile grid | Accent-bar rows |
| 9 | **Search** | Field + chips + list | Result cards | Compact power search |
| 10 | **Shared chrome** | Edge tab + round icons | Floating tab + square icons | Raised tab + header card |

**30 variants total** (10 × 3).

## Navigation

- Left rail: screen  
- A / B / C buttons  
- Bottom switcher cycles options  
- Keys: `1`–`0` screens, `A`/`B`/`C` options, `←`/`→` options, `↑`/`↓` screens  
- Hash: `#home-B`, `#form-C`, …

## After you pick

Record winners (e.g. Home **C**, Period **B**, Ledger **A** …), then implement only those in:

- `ui/components/*`
- `ui/screens/*`
- tokens only if a polish needs a new shared value

Do not ship this HTML.
