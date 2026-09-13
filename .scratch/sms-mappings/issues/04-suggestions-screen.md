# 04 — Suggestions screen

**What to build:** Sparkle on the live list opens **SMS suggestions**. Nothing runs until Analyse. After Analyse, already-mapped keywords sit in a dotted box (cards inside); new suggestions are A–Z. The owner can inspect mixed values, open the SMS rows, and add a mapping from a suggestion (mixed fields show options on the form).

**Blocked by:** 03 — Live list + SMS Add fill

**Status:** ready-for-agent

**Parent spec:** `.scratch/sms-mappings/spec.md`  
**Chrome lock:** `prototype/sms-mappings/` (dotted already-mapped shell, boxed fields, mix popup, centered Suggestions title). Rewrite with shipped primitives; do not paste HTML.

- [ ] Sparkle opens suggestions; Back returns to the live list
- [ ] Dropdown **At least 2–6 SMS**; Analyse required; changing the dropdown clears results until Analyse again
- [ ] Analyse uses SMS-status transactions and the engine from ticket 01
- [ ] Summary states scanned count, min used, new vs already mapped, and words below the min
- [ ] **Already mapped** is one dotted-border section, collapsed by default, header shows rule count; expanded cards render **inside** the box
- [ ] Tick-only when analysis matches the live field (no extra “Live (netflix)” line); mismatch shows live value + cross; fields independent
- [ ] New suggestions A–Z; Category / Subcategory / Payee each in their own bordered well
- [ ] Mixed values one per line with counts; more than three shows three + **Show more** in a popup
- [ ] **N SMS** opens those saved SMS transactions (body + category / subcategory / payee)
- [ ] Add mapping works when a field is mixed; form labels mixed and lists those SMS options; always fields pre-fill
- [ ] Saving a suggestion puts it on the live list and removes it from new suggestions (already-mapped on the next or current Analyse)
- [ ] Overlay editor / popups use CenteredOverlay + FormFooter / sheet footer; listRefreshPaint on the host
- [ ] Engine tests already cover partition; this ticket adds enough UI/host tests that Analyse is on-demand and already-mapped words are not in the A–Z list
