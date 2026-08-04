# 07 — All attachments index

**What to build:** From the Attachments card, **All attachments** lists every file on device with top **count** and **total size** summary cards and a **Sort dropdown** (SelectField): name A↔Z/Z↔A, extension A↔Z/Z↔A (last suffix; bare `image` last), size largest/smallest, transaction display id ↑/↓. Tap → same open rules as detail (share/open; no delete). No drag reorder.

**Blocked by:** 06 — Attachments zip backup + restore

**Status:** ready-for-agent

**Canonical:** `PRD/PRD-attachments.md` v1.3 · prototype All attachments · `docs/UI.md` (SelectField for many sorts; summary card density) · clean-maintainable-code

- [ ] Attachments card row → All attachments screen
- [ ] Two top cards: attachment count · total size (missing bytes count as 0 toward size, still in count)
- [ ] Sort dropdown with all PRD options including extension rules (`image.exe.jpg` → jpg; `image` last)
- [ ] List rows: name + txn id + size; tap uses shared fullscreen (no Delete)
- [ ] Domain sort/aggregates tested; UI thin
- [ ] Match Settings / list chrome; SelectField not chip strip
- [ ] `docs/IMPLEMENTATION.md` updated
