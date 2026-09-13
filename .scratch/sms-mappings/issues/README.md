# SMS mappings — implement tickets

**Parent spec:** `.scratch/sms-mappings/spec.md`  
**Prototype (chrome lock — do not copy HTML):** `prototype/sms-mappings/`

Work tickets **in number order**. A ticket is not done until its acceptance boxes are checked. The next ticket must not start until then.

| # | Title | Blocked by | Delivers |
|---|--------|------------|----------|
| **01** | Mapping engine | None | Parse, overlap, Analyse partition, winning fill. Tests only. |
| **02** | Store + backup | 01 | Persist mappings; overlap at write; wipe + backup. No tile. |
| **03** | Live list + SMS Add fill | 02 | Intelligence tile, three-line rows, add/edit. SMS Add fills. |
| **04** | Suggestions screen | 03 | Sparkle → Analyse, dotted already-mapped box, A–Z add. |
| **05** | Retire silent Autofill + docs | 04 | Autofill gone; IMPLEMENTATION / ledger match mappings. |

```
01 → 02 → 03 → 04 → 05
```
