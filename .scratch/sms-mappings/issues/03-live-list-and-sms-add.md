# 03 — Live list + SMS Add fill

**What to build:** Settings → Intelligence (Android) has **SMS mappings**. The live list is what the app uses. The owner adds, edits, and deletes mappings (format and overlap errors stay on the form). Inbox Add and notification Add fill category / subcategory / payee from the winning live mapping. No “Remember this?” on Save. Suggestions screen is not in this ticket.

**Blocked by:** 02 — Store + backup

**Status:** ready-for-agent

**Parent spec:** `.scratch/sms-mappings/spec.md`  
**Chrome lock:** live-list rows in `prototype/sms-mappings/` — rewrite with shipped primitives; do not paste HTML.

- [ ] Android Intelligence shows an **SMS mappings** tile next to Recurring / SMS Helper; hidden on iOS
- [ ] Live list shows match text, then Category / Subcategory / Payee on **separate lines**; blank is —; no Live pill
- [ ] Header **+** opens add; tap a row opens edit; Delete on edit; Cancel discards
- [ ] Invalid match text shows the short format error and stays on the form
- [ ] Overlap shows a short error and is not saved
- [ ] Unique groups can both be saved
- [ ] Empty list explains + and the sparkle (sparkle may be present but suggestions can wait until ticket 04)
- [ ] First-load fail → Try again; refresh fail keeps last rows + inline error
- [ ] SMS New from inbox or tray uses the engine apply: matching mapping fills set fields; transfer stays blank; amount / date / account unchanged
- [ ] Saving an SMS transaction does **not** write a silent Autofill observation as the source of truth (no second guesser)
- [ ] Editor uses overlay + FormFooter (safeArea false) + exclusive Save lock; tokens only; no `Alert.alert`
- [ ] Tests: list/write through the store; seed fill through the same apply seam as ticket 01
