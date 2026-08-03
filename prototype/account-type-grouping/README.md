# PROTOTYPE — Account type grouping (6 options)

**Throwaway.** Visual exploration for when **Group accounts by type** is on.

## Question

How should account **type groups** look on:

1. **Home** (account cards)
2. **Settings → Accounts** (master list with A→Z / ☰)

Business rules are fixed (type order from Account types, sort only inside group, hide unused types, “No type” last). This prototype is **style / layout only**.

## Run

Open in a browser (no build step):

```text
prototype/account-type-grouping/index.html
```

Or from repo root (PowerShell):

```powershell
start prototype/account-type-grouping/index.html
```

Use **A–F** buttons, the bottom switcher, or **← / →** keys. URL keeps `?variant=A` … `F`.

## Options

| ID | Name | Idea |
|----|------|------|
| **A** | Rail + hairline | Refined current: title + count + hairline (minimal chrome) |
| **B** | Nested type shell | One shell per type; icon, count, type total; accounts nested |
| **C** | Accent spine + sticky head | Color left edge; sticky frosted header with sum |
| **D** | Chip strip + panel | Chips for in-use types; compact rows in one panel |
| **E** | Soft well + icon pill | Tinted well + pill header (emoji · count · sum) |
| **F** | Chips + small collapsible headers | **D × E mix:** filter chips with **All first**; small end-to-end type headers (icon · title · count · sum, no subtitle, collapsible); Home = E full cards; Accounts = compact rows |

## After you pick

Say which letter (or confirm **F**). We’ll implement that grouping chrome in the real Home + Accounts screens and leave this folder as reference.
