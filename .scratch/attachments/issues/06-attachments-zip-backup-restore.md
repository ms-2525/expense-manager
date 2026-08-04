# 06 — Attachments zip backup + restore

**What to build:** On **Backup & Restore**, a separate **Attachments** card (not mixed into Excel/Full backup) with **Backup attachments** and **Restore attachments**. Export one `.zip` (Format UI shows **`.zip` only**; `manifest.json` inside keyed by attachment UUID). Restore rematches UUID → records; zero matches → reject entire import; partial → restore matched + skip summary. Allowed on free tier. Does **not** implement full `.embackup` (ticket **15**).

**Blocked by:** 01 — Domain + local attachment store; 02 — Attach on Add/Edit form

**Status:** ready-for-agent

**Canonical:** `PRD/PRD-attachments.md` v1.3 · prototype hub/backup/restore · `docs/UI.md` (§9 hubs, soft note, Excel action patterns as reference) · clean-maintainable-code

- [ ] Backup & Restore hub: **Data** card unchanged; new **Attachments** SettingsGroup (Data blue accent)
- [ ] Backup attachments: summary (count, total size, Format `.zip`) → create & share
- [ ] Restore attachments: document picker → validate → match plan → apply or reject-all
- [ ] Manifest + Zod at boundary; domain owns match/reject; thin zip I/O module OK
- [ ] Free tier can export/import zip
- [ ] UI matches SettingsList / soft-note / share patterns — no prototype-only styling
- [ ] No `.embackup` changes (ticket **15**)
- [ ] `docs/IMPLEMENTATION.md` updated
