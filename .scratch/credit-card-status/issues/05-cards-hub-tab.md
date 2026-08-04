# 05 — Cards hub tab UI (compact C)

**What to build:** User-visible **Cards** tab (before Settings) showing the compact hub from the final prototype, rendered with **this app’s existing design system** (tokens, typography, tab bar, money colors, headers, spacing — match Home / Analysis / Settings, not raw HTML).

**Blocked by:** **04** — Cards data load seam  
**Implement order:** **4th**

**Status:** ready-for-agent

**Parent:** `01-credit-card-status-spec.md`  
**UI source of truth (layout/content):** `prototype/credit-card-status/ui.html` **hub**  
**Visual system source of truth:** existing app (`docs/UI.md`, theme tokens, `FloatingTabBar`, shared components) — **check the codebase**; do not invent a parallel design language.  
**Code standard:** Follow **`/clean-maintainable-code`** for every change in this ticket (mandatory).

### Clean / maintainable code (required)

- Presentational components only; all money/status math from ticket **03** via **04**.
- Reuse existing components (Screen, header, money text, pressables, tab bar patterns) before building one-offs.
- **DRY** for repeated column strips / pills if used more than thrice; otherwise keep local.
- No god-screen: split hub list, card row, archive control as needed.
- No business rules duplicated from domain.

### UI behaviour (must match prototype content + app chrome)

- Tab order: Home · Transactions · Analysis · **Cards** · Settings; label **Cards**.
- Active cards: name + emoji left, outstanding right (display sign/colors).
- **Current statement** block: Period (two lines, **same** color/weight) · Statement date + grey pill **in next N days** · Due date + grey pill **in next N days**.
- **Lst stmt** one line: abbreviation · period · status pill (`Due in N days` | `Overdue N days` | `Paid`).
- Amounts row: Due · Paid · Pending with full-height dotted separators where prototype has them.
- Limit strip if set: Limit · Used · Avail.
- Incomplete: badge **Set billing details**, no navigation to detail.
- Archive: collapsed control; expand shows archived cards at end.
- Empty: no credit cards → empty state, **no Add button**.
- Tap configured card → navigate to detail route (detail UI can be placeholder until ticket **06** if needed, but prefer wiring route shell).

### Acceptance criteria

- [ ] Cards tab registered and reachable; tab bar matches app patterns
- [ ] Hub layout/content matches final prototype hub (C); visuals match existing app design system
- [ ] Incomplete / empty / archive behaviours work
- [ ] Tappable cards navigate to detail route
- [ ] No domain FIFO/CF reimplemented in UI
- [ ] **clean-maintainable-code** followed
