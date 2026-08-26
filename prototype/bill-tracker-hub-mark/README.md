# PROTOTYPE — Bill tracker mark on Cards hub

**Throwaway.** Do not ship. After a pick, rewrite into `CardsHubCard` + `features/billTracker/ui/hubPaint.ts`.

## Question

Tracker tiles today: a quiet **Bill** pill + dotted border (easy to miss next to a ledger card).  
What stronger **tracker-only** mark should the Cards list use?

Ledger cards stay as they are. Status red / green / blue (overdue / paid / open) must stay the payment story — the tracker mark is a *kind* mark, not a second status colour.

## Open

```text
prototype/bill-tracker-hub-mark/index.html
```

Double-click, or from the repo root:

```text
start prototype/bill-tracker-hub-mark/index.html
```

Arrow keys or the floating bar cycle **A–E**. Each phone shows a ledger card on top, then the tracker treatment.

## Variants

| Key | Name | Idea |
|-----|------|------|
| A | Corner ribbon | Diagonal **BILL** fold on the top-right |
| B | Side rail | Purple left bar + **Bill tracker** caption under the name |
| C | Icon well | Large emoji in a purple square; caption instead of a tiny pill |
| D | Header band | Full-width **Bill tracker** strip across the top of the tile |
| E | Ticket stub | Tear-off right stub with vertical **BILL** + dashed perforation |

## After a pick

**Picked: A — Corner ribbon.** Folded into `CardsHubCard` `cornerRibbon` + `BILL_TRACKER_HUB_CORNER_RIBBON`. Do not copy this HTML.
