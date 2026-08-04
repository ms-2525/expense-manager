# 14 — Split transaction form into hook and layout

**What to build:** Transaction form UX unchanged — all fields, cascades, scope filtering, cashback live amount, validation. Draft state and mapping logic live in a hook; layout component is presentational.

**Blocked by:** 12 — Extract transaction form masters hook; 04 — Move calculator state machine out of domain

**Status:** ready-for-agent

- [ ] Form state hook owns patch, cascade rules, scope filter, validation triggers
- [ ] Bidirectional mappers (`fromTransaction` / to input) colocated with `buildTransactionInput`
- [ ] Layout component receives props only; under ~400 lines
- [ ] New, edit, and transfer flows work on device
- [ ] Hook/mapper unit tests cover field interlocks
- [ ] `npm test` and `npm run typecheck` pass
