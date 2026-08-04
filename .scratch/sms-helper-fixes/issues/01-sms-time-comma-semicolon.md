# 01 — SMS time after comma/semicolon

**What to build:** Open SMS candidates whose body has a date then `,` or `;` (optional spaces) then a clock time must get that time on Soft or Hard refresh (e.g. `02-08-26, 22:44:58` → time `22:44`). 12-hour and 24-hour clocks both work. If the SMS has a date but no parseable time, time stays blank — do not fill from SMS received. Already-saved transactions are never rewritten.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**Standards:** Follow clean-maintainable-code principles (KISS/YAGNI, separate UI from logic, prefer established libraries, no over-engineering).

- [ ] Bodies like `02-08-26, 22:44:58`, `02-08-26; 22:44:58`, `02-08-26 , 22:44:58`, and `02-08-26 ; 22:44:58` yield message date + `HH:mm` time
- [ ] 12-hour forms after the same separators also yield correct `HH:mm`
- [ ] Message date without message time leaves time blank (no received-time backfill)
- [ ] Soft or Hard refresh re-parses open inbox candidates so pending SMS pick up the new time
- [ ] Already-saved ledger rows are not mutated by this change
- [ ] Tests cover the new separators at the date/time extraction seam; catalog/examples updated if the Helper format list is the product source of truth for supported patterns
