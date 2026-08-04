# S07 — Catch-up + Full Rescan

**What to build:** **Catch-up** on every app foreground: read SMS with `receivedAt` ≥ last sync − **15 minutes**, honor Cancelled + Added, then stamp watermark (never stamp before scan). **Full Rescan** (Helper Rescan, inbox ↻, pull-to-refresh): last **90 days** ∩ max **100** SMS (newest first); **clear cancelled** so matching SMS can return; keep **added** while linked. First install / null watermark uses Full Rescan window once.

**Blocked by:** S01 store; S02 domain/sms; S03 capture; S06 SMS inbox

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` v1.5 §7.0–§7.2, §7.3 Full Rescan row  
**Prototype:** sync strip + Full Rescan button copy on screens 3–4

## Agent instructions (required)

1. Follow **`/clean-maintainable-code`**: reuse S03 capture for queries; domain for include/exclude; storage for watermark + clear cancelled; no duplicate sync engines.  
2. After implementation, **check Logic** (scan-then-stamp; 15m overlap; 90d ∩ 100; clears cancelled only on Full Rescan; Added stays; live still one-SMS) **and UI** (sync strip / Rescan affordances honest; inbox updates after rescan).  
3. Boot auto-start remains **out of scope**.

## Acceptance criteria

- [ ] Every foreground runs catch-up (permission granted)  
- [ ] Catch-up overlap = last sync − 15 minutes; watermark only after scan  
- [ ] Catch-up keeps Cancelled + Added hidden  
- [ ] Full Rescan = last 90 days ∩ max 100 SMS, newest first  
- [ ] Full Rescan clears cancelled; Added while linked stays hidden  
- [ ] Triggers: Helper Rescan, inbox refresh icon, pull-to-refresh  
- [ ] Opening list alone still does not Full Rescan  
- [ ] Null watermark → one-time Full Rescan-equivalent window  
- [ ] Logic + UI verified  

## Out of scope

Detach, freemium polish beyond existing Save path, custom notification UI.
