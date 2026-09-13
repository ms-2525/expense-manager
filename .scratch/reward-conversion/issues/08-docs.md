# 08 — Docs, ledger, README freeze

**What to build:** As-built docs match the phone: formula, snapshot/copy, templates live, Apply SQL/predicate, display formats, migration 36, backup/Excel, kill switch, **discardable module + host hooks**. Source: `.scratch/reward-conversion/spec.md`.

**Blocked by:** 02 — Backup & Excel; 06 — Apply; 07 — Off switch.

**Status:** ready-for-agent

**Workflow:** `.scratch/reward-conversion/AGENT-WORKFLOW.md` — `clean-maintainable-code` start + end; two sub-agent audits before done.

## Files this ticket owns

- `docs/IMPLEMENTATION.md` — cashback + schema v36 rows; user-visible rules
- `AI_LEDGER.md` — cashback section + feature map row (like cashbackCap / smsPayeeAliases). No audit dump. No stale “percent only” claims
- `features/rewardConversion/README.md` — freeze What / knobs / Integration points / Discard recipe against the code
- `features/rewardConversion/__tests__/hostHooks.test.ts` — every README hook still present
- Do **not** copy the spec into docs; spec stays the build source until the owner deletes `.scratch/reward-conversion/` later

## Do not

- PRD change
- Drive-by restyle
- Remove `runMigrations` history
- Claim detach works without the README listing every core import of the feature

## Verify

- [ ] IMPLEMENTATION and ledger match tickets 01–07 as shipped
- [ ] README discard recipe is copy-pasteable
- [ ] `npm.cmd test` + `npm.cmd run typecheck`
- [ ] AGENT-WORKFLOW audits clean

**Demo:** A new agent reading only IMPLEMENTATION + feature README can turn the flag off or list files to delete without opening the spec.
