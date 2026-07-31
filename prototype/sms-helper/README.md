# PROTOTYPE — SMS Helper UI (Phase B)

**Question:** What should Home, Settings, SMS Helper setup, candidate lists, account months hub, and the SMS transaction form look like?

**Throwaway.** Open `index.html` in a browser. Use ← → or `?screen=N`.

## Screens

| # | Screen |
|---|--------|
| 1 | Home — SMS icon in header (badge) |
| 2 | Settings — SMS Helper under Intelligence |
| 3 | SMS Helper — per-section **+** on title row, multi-row chip wells, × remove |
| 4 | Global SMS inbox — full messages, date source badges, ⚙ → settings |
| 5 | **Account months hub** — balance, month list, + / search / **💬 SMS** in header |
| 6 | Account SMS inbox — filtered for that account |
| 7 | New transaction — SMS block **after Remarks**, **Remove**, full SMS text |
| 8 | Edit transaction — same SMS placement |

## UX locks (owner revision)

- SMS attachment sits **below Remarks** (not at top of form)
- **Remove** shown on add and edit when SMS is attached
- Inbox cards show the **entire SMS body** (no 2-line truncation)
- Date tag: **In message** (bank wrote a date in the SMS) vs **Arrived** (when the phone received it)
- Global inbox: account match shown as **emoji icon + name** inside a pill (warn/muted variants for multiple / no match)
- SMS Helper: **+** on the **right of each field title** (Expense keywords, Income keywords, Skip, Currency, Exclude numbers, and each account row) — not in the nav header
- SMS inbox header **⚙** navigates to SMS Helper settings
