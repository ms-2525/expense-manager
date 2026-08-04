# 01 — Domain + local attachment store

**What to build:** The attachment **domain rules** and **on-device store** so later tickets can attach, open, and zip files. Users do not see a new screen yet; behaviour is verified by tests and storage. Stable attachment UUIDs, transaction FK with cascade delete of records + file bytes, present vs missing bytes, caps and preview-kind / freemium / extension / sort helpers in `domain/attachments`. Bytes stay local forever (never cloud).

**Blocked by:** None — can start immediately.

**Status:** done (2026-08-02)

**Canonical:** `PRD/PRD-attachments.md` v1.3 · UI reference `docs/UI.md` (no UI required this ticket) · clean-maintainable-code

- [x] `domain/attachments` exposes limits (5 / 10 MB / 25 MB), preview kind, freemium mutate policy helpers, missing-file state, filename extension parse (last suffix; bare `image` = no ext), sort + aggregate helpers — with unit tests
- [x] Local schema + storage CRUD for attachment records; file bytes under app documents; cascade hard-delete with transaction
- [x] Present vs missing resolvable when bytes absent
- [x] No cloud / sync upload path for attachment bytes or paths
- [x] No `.embackup` / full-backup wiring (ticket **15** owns that later)
- [x] Follow clean-maintainable-code; no god files; Zod at boundaries where shapes are validated
