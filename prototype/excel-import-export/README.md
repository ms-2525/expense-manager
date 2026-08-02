# PROTOTYPE — Excel import / export (Ticket 09)

**Question:** How should Excel template + import wizard + export appear in Settings, and what screens does the full flow need?

**Throwaway HTML.** **Owner-approved UI/flow reference for ticket 09** — implement RN screens to match (see `.scratch/phase-a/issues/09-excel-import-export.md`).

**Masters extension (PRD §14 v4.20):** see **`prototype/excel-masters/`** (split Import masters, export Include masters toggle, multi-sheet template).

Open `index.html` in a browser. Use ← →, the side panel, or `?screen=1` … `?screen=7`.

Demo validate failure path: `?screen=3&path=error` then tap **Validate file**.

## Settings IA (owner decision)

```
Settings
└── Backup & Export          ← new section (not under Data)
    ├── Excel                ← ticket 09 (transactions template / import / export)
    └── Full backup          ← later: one-tap everything restore
                                (masters, categories/subs, date/time/amount formats,
                                 preferences — whole app snapshot)
```

## Screens

| # | Screen | Notes |
|---|--------|--------|
| 1 | **Settings** | **Backup & Export** group → **Excel** tile (+ muted **Full backup** placeholder) |
| 2 | **Excel hub** | **⬇ Template** small button in header. Body: Import + Export |
| 3 | **Import · pick** | Document picker → validate (no writes) |
| 4 | **Import · errors** | All-or-nothing; count + examples with column names |
| 5 | **Import · preview** | Summary + **full scrollable list** (Global Transactions chrome). Each **day header** shows date-wise **E / I / T counts** (+ day total) computed from rows that day |
| 6 | **Import · success** | After commit only · source **Excel Import** |
| 7 | **Export summary** | Display only: grand I/E/T + **per account** I/E/T. No filters/options → **Export** builds file → system share sheet |

## Product locks reflected in UI

| Item | Value |
|------|--------|
| Source status on import | **`Excel Import`** (preview + success) |
| Preview list | Same UI as global transaction list |
| Template | Header chip button, not a large hub card |
| Settings section | **Backup & Export** → **Excel** |
| Export UI | Read-only counts by account (Income / Expense / Transfer). No date range, no account picker, no other customisation |
| Export file name | `all_transactions_export_YYYY-MM-DD_HH-MM.xlsx` |
| Name stamp | Fixed **`YYYY-MM-DD_HH-MM`** · **24-hour** · **not** Settings date/time format |

## Stack / module (implementation later)

- Route sketch: `/settings/excel`
- Module: `importExport/excel`
- ExcelJS + Zod + expo document-picker / file-system / sharing
- ≤1000 rows · all-or-nothing · masters by name only

## Note vs PRD / schema

Ticket **09** (updated) locks source status **Excel Import**. Schema today allows `manual` | `recurring` | `sms` — extend when implementing. Preview must **virtualize** (real app); this HTML dumps DOM nodes and is not a performance model.
