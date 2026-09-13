# Reward point conversion — plan

Locked spec + tickets for a **discardable** module (`features/rewardConversion/`). Do not implement from this README; implement from the ticket in order.

| Doc | Role |
|-----|------|
| [spec.md](spec.md) | Product + architecture. Locked decisions. Host hooks. |
| [AGENT-WORKFLOW.md](AGENT-WORKFLOW.md) | Every ticket: `clean-maintainable-code` start+end, then two sub-agent audits |
| [issues/](issues/) | `01`–`08` slices (dependency order) |
| `prototype/reward-conversion/` | Chrome lock — **never** paste HTML into Expo |

Restore point: `3222887` on `main`. This machine: `npm.cmd test` / `npm.cmd run typecheck`.

Start at **01**. Do not start 02 until 01 is audited green.
