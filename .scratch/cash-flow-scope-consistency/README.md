# Cash-flow scope consistency

Unify **Rule A (portfolio)** and **Rule B (account)** cash-flow signing across all user-visible period flow and transaction list surfaces.

| Doc | Purpose |
|-----|---------|
| [spec.md](./spec.md) | Full PRD — problem, stories, decisions, testing |
| `issues/` | Vertical-slice tickets (published after approval) |

**Rule A — Portfolio:** +/− I/E; transfer unsigned; transfer net 0.  
**Rule B — Account:** +/− I/E; transfer in +, out −; net includes transfers.

**Status:** Spec drafted — awaiting seam + ticket approval.
