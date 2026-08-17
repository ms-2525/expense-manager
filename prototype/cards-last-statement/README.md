# PROTOTYPE — Cards hub last statement

**Throwaway.** Do not ship. Production must be rewritten into `CardsHubCard` + `cardsCopy` after a variant is picked.

## Question

How should the **last closed cycle** on the Cards hub show statement date + due date, keep Due / Paid / Pending, and stop the long “Due in 17 days” pill from shoving the title?

Also: “in next 0 days” on current statement (statement date = today) — **today** or **tomorrow**?

## Open

```text
prototype/cards-last-statement/index.html
```

Double-click, or from the repo root:

```text
start prototype/cards-last-statement/index.html
```

Arrow keys or the floating bar cycle variants. The **0-day label** toggle is on the page (Today vs Tomorrow).

## Variants

| Key | Name | Period treatment |
|-----|------|------------------|
| Now | Shipped today | Period jammed into the title next to the pill |
| A | Compact period | 3-col; period is `16-Jun to 15-Jul` (the A you saw) |
| B | Full-width period | Own row, both years: `16-Jun-2026 to 15-Jul-2026`. Then Statement \| Due |
| C | Two-line period (**shipped**) | Same 3-col as Current statement. Statement pill = past. Due pill = countdown, then Paid. |
| D | From / To | Two date cells (`From` / `To`), then Statement \| Due. No range string |

## After a pick

Fold the winner into `ui/cards/CardsHubCard.tsx` + `cardsCopy.ts`. Add `statementDateIso` / `dueDateIso` on `HubLastStatement` (already on the closed cycle — hub just drops them). Do not copy this HTML into production.
