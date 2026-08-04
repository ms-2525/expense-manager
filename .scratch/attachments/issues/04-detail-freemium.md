# 04 — Detail + freemium mutate gate

**What to build:** Transaction **detail** shows the same attachment strip (view / share / open / fullscreen) with **no** remove. Free tier: add/remove locked with upgrade prompt; after downgrade, existing files still view/share/open. Paid users keep mutate on Add/Edit. Zip backup/restore remains allowed on free (implemented in 06).

**Blocked by:** 02 — Attach on Add/Edit form; 03 — Fullscreen viewer

**Status:** ready-for-agent

**Canonical:** `PRD/PRD-attachments.md` v1.3 · `TransactionDetailView` sibling chrome · `docs/UI.md` · clean-maintainable-code · `domain/freemium` / `plan_tier`

- [ ] Detail strip reuses shared attachment UI; no X / no Delete in fullscreen from detail
- [ ] Free: Attach / X / fullscreen Delete blocked with upgrade prompt
- [ ] Free: view / share / open still work for existing files
- [ ] Subscribed: mutate works as in 02/03
- [ ] Gate uses existing plan tier — no parallel entitlement system
- [ ] UI matches detail/form patterns; no list paperclip
- [ ] `docs/IMPLEMENTATION.md` updated
