# Cashback % suggestions — implement tickets

**Parent spec:** `.scratch/cashback-rate-suggestions/spec.md`  
**Workflow:** `.scratch/cashback-rate-suggestions/AGENT-WORKFLOW.md`

Work tickets **in number order**. A ticket is not done until its acceptance boxes are checked. The next ticket must not start until then.

| # | Title | Blocked by | Delivers |
|---|--------|------------|----------|
| **01** | Suggest engine | None | Dummy-data % shares + auto-fill. Tests only. |
| **02** | Form chips + auto-fill | 01 | Chips under Cashback %; hide/show like payee; 100% auto-fill. |
| **03** | Report button + popup | 02 | Icon left of gear opens this account’s Cashback rates report. |
| **04** | Docs + owner walkthrough | 03 | IMPLEMENTATION / ledger / AGENTS match the phone. |

```
01 → 02 → 03 → 04
```
