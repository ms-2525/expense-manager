# 03 — Fullscreen viewer

**What to build:** Tapping an attachment opens a **shared fullscreen** experience: images with library **pinch zoom + pan**; PDF per PRD library tree (vanilla in-app or system); other types “Preview not available” + Open in system app; top chrome **Share** when bytes present; **Delete** top-right only on Add/Edit when subscribed. Single-file only (no swipe gallery).

**Blocked by:** 02 — Attach on Add/Edit form

**Status:** ready-for-agent

**Canonical:** `PRD/PRD-attachments.md` v1.3 (§ fullscreen chrome + image zoom) · prototype fullscreen demos · `docs/UI.md` · clean-maintainable-code

- [ ] Shared viewer used from form (and ready for detail / All attachments in later tickets)
- [ ] Image: maintained zoom library on Gesture Handler + Reanimated — no custom pinch math
- [ ] PDF: vanilla library in-app if acceptable; else system app
- [ ] Other: Preview not available + Open in system app; Share in chrome
- [ ] Share when file present; Delete only Add/Edit + subscribed
- [ ] No swipe-between-attachments gallery
- [ ] Chrome matches app (soft wells / danger delete / primary share) — reference shipped overlays, don’t invent neon UI
- [ ] `docs/IMPLEMENTATION.md` updated
