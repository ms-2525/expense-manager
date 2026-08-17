# 01 — Archive toggle on account edit

**What to build:** On Edit account, an Archived switch. Save after flipping it asks for confirm (archive and unarchive). The account then disappears from new-money pickers. Recurring templates on that account pause on archive and stay paused on unarchive. Delete still works.

**Blocked by:** None — can start immediately

**Status:** implemented

- [ ] Edit account can persist archived on / off
- [ ] Confirm both directions before Save writes the flag
- [ ] New account cannot start archived
- [ ] Active account list / pickers omit archived accounts
- [ ] Archiving pauses templates that use the account; unarchive leaves them paused
