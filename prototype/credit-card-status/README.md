# PROTOTYPE — Credit card status (final lock)

**Throwaway.** Do not ship as production UI.

## Design lock

| Screen | Design |
|--------|--------|
| **Hub** (Cards tab list) | Compact **variant C** |
| **Detail** (inside one card) | Statement cards **variant A** style |

No A/B/C switcher. One path only.

## Open UI

Open in a browser:

```text
prototype/credit-card-status/ui.html
```

## Logic TUI (optional)

Money model experiments (FIFO / CF / open-no-pay) — separate from UI lock:

```bash
npm run prototype:cc-status
```

Pure math: `logic.mjs`

## Spec

- `docs/superpowers/specs/2026-08-03-credit-card-status-design.md`
- `.scratch/credit-card-status/issues/01-credit-card-status-spec.md`
