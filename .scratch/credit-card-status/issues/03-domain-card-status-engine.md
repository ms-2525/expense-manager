# 03 — Domain: credit card status engine (FIFO, CF, hub + cycles)

**What to build:** One pure domain seam that turns a card account + ledger txs + `today` into **hub fields** and **cycle snapshots** (open + 12 closed): due/paid/pending, colors, countdowns, cashback, late/fully-paid dates, incomplete flag. Verified by unit tests (no UI yet). Demoable via tests and optional logic prototype behaviour parity.

**Blocked by:** **02** — Domain: statement cycle windows & due dates  
**Implement order:** **2nd**

**Status:** ready-for-agent

**Parent:** `01-credit-card-status-spec.md`  
**Canonical:** final to-spec (money model + snapshot shapes)  
**Code standard:** Follow **`/clean-maintainable-code`** for every change in this ticket (mandatory).

### Clean / maintainable code (required)

- **Separate domain from UI/storage** — pure functions only; inject all inputs.
- Reuse existing **signed cashback** and money/minor-unit helpers; do not reimplement cashback formulas.
- Prefer existing ledger / signed-delta vocabulary for activity vs payments.
- **KISS:** no statement table, no min-due, no settings-history.
- **One file / one job** where practical; deep pure module with a small public surface (`buildCreditCardStatus` or equivalent).
- No god file of mixed concerns; no silent catches; no debug logs.

### Product rules (must match to-spec)

| Rule | Detail |
|------|--------|
| Due | CF + cycle activity (full amount) |
| CF | Separate; unpaid prior and/or excess credit |
| Opening pot | Opening outstanding seeds first prior |
| Activity | +expense on card; transfer out from card |
| Payments | Transfer in; income; −expense (refund) |
| FIFO | Payments to oldest unpaid **closed** pot first |
| Open | No payment pot; excess → credit CF |
| Windows | Open + 12 closed; newest first for detail list |
| Incomplete | Missing cycle day **or** grace → incomplete, no cycles |
| Hub last status | `due_in` / `overdue` / `paid` with day counts |
| Late | Fully paid after due → `paidLate` + `lateByDays` |
| Cashback | Net signed cashback; open window txs ≤ today |
| Cycle/grace change | Re-lens all windows from **current** settings |

### Prototype-derived output shape (decision-rich)

```text
buildCreditCardStatus(account, txs, today) →
  incomplete | {
    hub: HubCard fields (current period, last stmt, limit, outstanding…),
    cycles: CycleSnapshot[]  // newest first
  }
```

### Acceptance criteria

- [ ] Single public pure builder (or thin facade) used by later UI tickets
- [ ] Unit tests: FIFO, open-no-pay, CF excess/unpaid, opening pot, overdue vs due-in, late-by, cashback net, incomplete gate
- [ ] Uses ticket **02** windows; does not re-derive calendar ad hoc in multiple places
- [ ] No React / SQLite in this ticket
- [ ] **clean-maintainable-code** followed; tests green
