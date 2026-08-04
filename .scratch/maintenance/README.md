# Maintenance — architecture refactor tickets

**Purpose:** Pay down structural debt identified in the full-codebase design audit (2026-07-31). These are **not** new product features — they reshape seams so tickets **05a**, **07**, **08**, and **11** land on a cleaner base.

**Canonical:** `docs/IMPLEMENTATION.md` (as-built) · PRD v4.17 §6.4 (depth map) · codebase-design + clean-maintainable-code audit

## When to run these vs product tickets

| Wave | Tickets | Do when |
|------|---------|---------|
| **Foundation** (do now, before 05a/07/08) | 01–06, 10–12 | Green CI, domain seams, transaction form DRY — blocks painful rework later |
| **With product** (parallel or just-in-time) | 07, 09, 13, 15 | When touching ledger, migrations, home, or scope conversion |
| **After product** (safe to defer) | 16–18 | Categories/subcategories consolidation and barrel split — no 05a/07 dependency |

**Recommendation:** Run **Foundation (01–06, 10–12)** now (~7 tickets). Start **07, 09** if schema or scope work is imminent. Defer **16–18** until after **05a** unless categories screens are actively changing.

## Ticket order (blocking graph)

```
01 Jest Reanimated seam
 ├─ 02 masterListWhere
 │   ├─ 07 transaction type hub → 10 validation in domain → 13 ledger read split
 │   ├─ 08 scope conversion split
 │   └─ 09 migration tests
 ├─ 03 presentation out of domain → 11 scoped master route → 16 categories config → 17 subcategories
 ├─ 04 calculator out of domain ────────────────┐
 ├─ 05 accounts write queue                    │
 ├─ 06 home overview hook                      │
 └─ 03 → 12 transaction form masters hook ────┼─ 14 form split
                                                │
13 ledger read split → 15 account ledger hook │
14 form split ─────────────────────────────────┤
08 + 13 + 14 + 15 → 18 barrel + test gaps
```

## Status legend

- `ready-for-agent` — not started
- `in-progress` — claimed
- `done` — merged; update `docs/IMPLEMENTATION.md` only if user-visible seams change
