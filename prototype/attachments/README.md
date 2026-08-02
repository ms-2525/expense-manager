# PROTOTYPE — Transaction attachments (Ticket 16)

**Throwaway.** Visual fidelity for **`PRD/PRD-attachments.md` v1.3**. Not production UI code.

## Open

```powershell
Start-Process "prototype/attachments/index.html"
```

Opens on **All attachments**. Use the **Sort** dropdown → **Extension A → Z** to see jpg group (`receipt.jpg`, `image.exe.jpg`) and `notes-no-ext` at the end.

## All attachments (v1.3)

- Top: count + total size  
- Sort dropdown: name · **extension** · size · txn id  
- Extension = last `.` suffix (`image.exe.jpg` → jpg); bare **`image`** (no dot) = no extension → **last**  
  

## Other screens

See PRD v1.2 / phone side nav (form, Backup hub Data+Attachments cards, backup/restore zip, fullscreen demos).
