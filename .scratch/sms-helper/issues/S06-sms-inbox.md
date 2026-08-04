# S06 — One SMS inbox (Home + account scopes)

**What to build:** One shared **SMS inbox** screen opened from Home (all candidates) and from an account (§6.6: chips → that account only; zero chips → unmapped only). Cards show amount, date tags (In message / Arrived), account pill, full SMS, Possible duplicate badge, Cancel / Add (long-press Add → transfer can land in S08). Cancel stores **global** cancelled (hidden everywhere until Full Rescan). Badges = pending counts for that doorway. Opening the list alone does **not** Full Rescan.

**Blocked by:** S01 store; S02 domain/sms; S03 permission/capture; S05 SMS Helper settings

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` v1.5 §5.2, §6.5–§6.7, §7.1–§7.3  
**Prototype:** screens **1**, **4** (scopes), **5** (account doorway)

## Agent instructions (required)

1. Follow **`/clean-maintainable-code`**: one inbox route + scope param; reuse list/card patterns; domain for filter/duplicate; storage for Cancel; no second inbox implementation for account.  
2. After implementation, **check Logic** (Home vs HDFC vs chip-less scopes; Cancel global; Added hidden; ephemeral candidates; badges) **and UI** (prototype screens 4 / Home doorway / account doorway within app chrome).  
3. Catch-up / Full Rescan behaviour is S07 — list may show candidates already known from live/dev fixtures.

## Acceptance criteria

- [ ] Home 💬 and account 💬 open the **same** inbox screen; only scope/subtitle changes  
- [ ] Home = all candidates; account with chips = that account; zero chips = unmapped only  
- [ ] Card content per PRD (amount, date source, account pill, full SMS, badges, Cancel/Add)  
- [ ] Cancel → global cancelled; hidden on all doorways  
- [ ] Add → form with account pre-select when opened from account  
- [ ] Pending badge counts per doorway  
- [ ] Possible duplicate flag display (warning only)  
- [ ] Opening list alone does not Full Rescan  
- [ ] Permission empty state when not granted  
- [ ] Logic + UI verified  

## Out of scope

Catch-up every foreground, Full Rescan clear-cancelled window (S07), detach (S08).
