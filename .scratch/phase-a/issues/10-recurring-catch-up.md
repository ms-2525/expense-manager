# 10 — Recurring templates + catch-up

**What to build:** Templates for income/expense/transfer with patterns: daily, weekly once, weekly multi, monthly once (missing day → last day of month), annually once. Start required; end optional. On open/due processing: create all missed occurrences with **scheduled dates**, cap **24 posts per template per open**, notice “Created N…”. Edit occurrence = instance only; edit template = future only; pause/stop keeps history. Excel does not create templates.

**Blocked by:** 05 — Transactions + running balances + transfers

**Status:** ready-for-agent

**How you test (after this ticket):**

- **Automated:** catch-up dates correct; monthly 31 → Feb last day; cap 24.
- **You:** Create monthly rent starting in the past; open app → see catch-up posts with past dates; pause template → no new posts; edit one occurrence amount without changing template.

**Acceptance criteria**

- [ ] All patterns and bounds
- [ ] Catch-up with scheduled dates + cap 24 + user notice
- [ ] Instance vs template edit rules
- [ ] Pause/stop without deleting history
- [ ] Posts get status recurring + template id + T-ids + freemium counts when 12 exists
