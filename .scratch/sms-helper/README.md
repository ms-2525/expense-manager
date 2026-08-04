# SMS Helper — implementation tickets (S01–S08)

**Canonical product:** `PRD/PRD-sms.md` **v1.5**  
**Prototype (throwaway):** `prototype/sms-helper/`  
**Parent epic (do not replace):** `.scratch/phase-a/issues/14-sms-helper.md`  
**Status:** ready-for-agent — implement **one ticket at a time in order S01 → S08**

## Order (blocking graph)

```
S01 SMS helper store          [start]
S02 domain/sms parse          [start after S01 if running strictly sequential]
     └─ S03 Android permission + capture
          ├─ S04 Live notify → Add → Save
          └─ S05 SMS Helper settings
               └─ S06 One SMS inbox
                    └─ S07 Catch-up + Full Rescan
S04 + S06 → S08 Detach + polish
```

**Strict sequential agents:** run **S01 → S02 → S03 → S04 → S05 → S06 → S07 → S08**.

## Every ticket — agent must

1. Follow **`/clean-maintainable-code`**: libraries first, KISS/YAGNI, separate UI from domain/storage, no god files.  
2. Match UI to **[`docs/UI.md`](../../docs/UI.md)** + live components (see [AGENT-UI.md](AGENT-UI.md)) — not HTML prototypes.  
3. After implementation, **verify Logic** (PRD rules + tests) **and UI** (sibling screens + tokens) before claiming done.  
4. Prefer seam **`domain/sms`** for rules; thin Android capture; storage for helper tables.  

## Files

| Ticket | File |
|--------|------|
| S01 | [issues/S01-sms-helper-store.md](issues/S01-sms-helper-store.md) |
| S02 | [issues/S02-domain-sms-parse.md](issues/S02-domain-sms-parse.md) |
| S03 | [issues/S03-android-permission-capture.md](issues/S03-android-permission-capture.md) |
| S04 | [issues/S04-live-notify-add-save.md](issues/S04-live-notify-add-save.md) |
| S05 | [issues/S05-sms-helper-settings.md](issues/S05-sms-helper-settings.md) |
| S06 | [issues/S06-sms-inbox.md](issues/S06-sms-inbox.md) |
| S07 | [issues/S07-catch-up-full-rescan.md](issues/S07-catch-up-full-rescan.md) |
| S08 | [issues/S08-detach-polish.md](issues/S08-detach-polish.md) |
