# Credit card statement maths

```
CF + charges − paid = pending → next CF
```

## Debit / credit

| | Meaning | Examples |
|--|---------|----------|
| **Debit** | outflow | expense +, income −, transfer-out |
| **Credit** | inflow | expense −, income +, transfer-in |

## Windows (close C, due D, previous due D_prev)

| Field | Rule |
|-------|------|
| **Charges** | Debits in **[start, C]** + credits in period with date **&gt; D_prev** |
| **Paid** | Credits in **(C, D]** |
| **Due** | CF + charges |
| **Pending** | Due − paid |
| **Due date** | status only |

One credit is never both Paid and Charges. List groups use the same buckets (`statementLineBucket` / `partitionStatementLines`).
