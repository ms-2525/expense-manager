# PROTOTYPE — Main navigation + Budget (throwaway)

**Not production.** Do not copy this HTML into the Expo app. The real tab bar stays `FloatingTabBar` until you pick a variant and we implement it properly.

**Question:** Budget should be a main destination. Do we add a sixth bottom button, keep five and swap something out, or drop the bottom bar for a better pattern?

Phone width defaults to **360dp** (typical Android). Switch 360 / 390 / 412 to see whether six pills actually fit.

## Open

Double-click `index.html`, or:

```powershell
Start-Process "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\main-nav-budget\index.html"
```

`←` `→` or the floating bar cycles **A–J**. Letter keys **A–J** jump. URL keeps `?variant=D&width=360`.

## Variants

| Key | Name | Idea |
|-----|------|------|
| **A** | Today | Current five pills. Budget stays the Analysis header pill. |
| **B** | Six pills | Same expanding pills + Budget. The squeeze. |
| **C** | Compact 6 | Connected bar, tiny labels always on. Fits; loses the floating-pill look. |
| **D** ★ | Swap Analysis | Five pills: Home · Txn · **Budget** · Cards · Settings. Analysis is a header chip (weekly, not daily). |
| **E** | Four + gear | Home · Txn · Budget · Cards. Settings is the header gear. |
| **F** | Four + More | Home · Txn · Budget · Cards · More sheet (Analysis, Settings, Recurring, SMS). |
| **G** ★ | Center Add | Home · Txn · **+** · Budget · Cards. Fastest capture. Settings gear, Analysis chip. |
| **H** | Home launcher | No tab bar. Home is the map. Thin Home + Add dock only. |
| **I** | Top rail | Destinations under the header. More list space; worse thumb reach. |
| **J** | Thumb core | Three large: Home · Txn · Budget. More sheet holds Analysis, Cards, Settings. |

Senior lean (not a ship decision): **D** if Budget should live in the bar without crowding; **G** if adding a transaction should be the centre of the thumb.

## Verdict to capture

Reply with a letter (or “D’s bar + G’s Add button”). Then we lock it in a spec — we do **not** paste this HTML into production.
