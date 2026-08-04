# 05 — Unify account mutations through write queue

**What to build:** Account create, update, and delete go through the same serialized write path as transactions and masters — no special-case direct DB writes that can interleave with concurrent mutations.

**Blocked by:** 01 — Jest Reanimated test seam

**Status:** done

- [x] `createAccount`, `updateAccount`, and `deleteAccount` use the shared write queue
- [ ] Account CRUD behaviour unchanged (including delete impact and cascades)
- [ ] `accounts.test.ts` passes
- [ ] `npm test` and `npm run typecheck` pass
