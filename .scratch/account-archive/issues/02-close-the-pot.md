# 02 — Closed pot: no new money

**What to build:** An archived account cannot receive new or edited transactions. Ledger `+` and SMS are gone. Transaction detail hides Edit and Copy when either account is archived (strip does not say Tap Edit). Excel / SMS / Save refuse a write onto an archived account.

**Blocked by:** 01 — Archive toggle on account edit

**Status:** implemented

- [ ] No add / SMS on archived account hub, month, or recent
- [ ] Edit and Copy hidden when either account is archived
- [ ] Create / update transaction rejects archived accounts
- [ ] Excel import matching an archived name is refused
