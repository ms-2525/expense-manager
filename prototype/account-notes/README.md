# PROTOTYPE — Account notes UI

**Throwaway.** Answers: *What should account notes look like across entry points, read, and edit?*

**Product pick (notes screens):** **B — Notepad canvas.**  
**Entry chrome:** Matches shipped Settings → Accounts cards and account months hub (not the first emoji mock).

## Open

```powershell
Start-Process "prototype/account-notes/index.html"
```

Default `?variant=B`. Floating bar or `←`/`→` cycles A/B/C.

## What ships (visual)

| Surface | Affordance |
|---------|------------|
| Settings → Accounts card trail | Circular `HeaderIconButton` ring before chevron/≡ — MaterialCommunityIcons `note-outline` (empty) / `note` (has notes). Ionicons has no sticky-note pair; MCI already used in app. |
| Months hub name row | Same sticky-note ring at the **right end** of the account-name line (above balance) |
| Read / Edit | **B** full-bleed notepad + attachments dock; edit uses Cancel · Delete · Save |

## Variants

| Key | Notes screens | Entry |
|-----|---------------|-------|
| **B** ★ | Notepad canvas | Real manage + hub chrome |
| A | Transaction twin | Same entry |
| C | Section cards | Same entry |

## Reference screenshots (user)

Settings Accounts + months hub — used to correct entry fidelity (2026-08-04).
