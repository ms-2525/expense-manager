# PROTOTYPE — Analysis hub (throwaway)

**Not production.** Do not copy this HTML into the Expo app.

Answers: *What should the Analysis tab look like?*

**Shipped app UI / theme:** [`docs/UI.md`](../../docs/UI.md) · tokens `ui/theme/tokens.ts`

## How to open

```powershell
Start-Process "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\analysis\index.html"
```

Or double-click `index.html`.

## Variants (bottom switcher)

| Key | Name | Structure |
|-----|------|-----------|
| A | Dashboard + gallery | Overview (filters + top 5s) → report gallery → focused reports |
| B | Flat report tabs | Peer horizontal tabs for every report |
| C | Stacked scroll | Overview + matrix + calendar + trends on one page |

## Locked interactions in this mock

- Overview type filters: **I + E · Income · Expense · Transfer**
- Week / Quarter headers show real date or month ranges
- Top **5** categories, changes, and accounts on Overview
- Cash flow = **monthly calendar** with E / I / T per day (← → month)
- Categories matrix unchanged in spirit (Expense | Income, expand, drill sheet)
