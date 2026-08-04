# 02 — Attach on Add/Edit form

**What to build:** Subscribed users can attach files on **Add/Edit transaction** at the **end** of the form: one **Attach** control → camera / gallery / files; strip with thumbs (images) or icon+filename; per-file **X**; always compress images; enforce caps with clear errors; temps discard on cancel; changes apply on Save. Match existing `TransactionForm` chrome (`docs/UI.md`).

**Blocked by:** 01 — Domain + local attachment store

**Status:** done (2026-08-02)

**Canonical:** `PRD/PRD-attachments.md` v1.3 · prototype `prototype/attachments/` (flow) · `docs/UI.md` · clean-maintainable-code

- [x] Attachments section at **end** of form (after existing fields / SMS block)
- [x] One Attach entry → camera / gallery / files (action sheet or equivalent using existing pickers)
- [x] Max 5 files; 10 MB/file; 25 MB/tx; clear reject messages
- [x] Images always compressed via maintained library; docs stored as-is within caps
- [x] Strip: image thumb / PDF icon+name / other icon+name; per-file X on Add/Edit
- [x] Temp until Save; cancel/back discards; edit applies on Save
- [x] UI matches shipped form field styles — no prototype restyle
- [x] Freemium mutate can stub subscribed if ticket 12 not shipped; do not invent a second paywall
- [x] `docs/IMPLEMENTATION.md` updated for form attachments
