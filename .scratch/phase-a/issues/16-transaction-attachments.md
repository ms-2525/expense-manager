# 16 — Transaction attachments (files + photos)

**PRD:** Canonical **`PRD/PRD-attachments.md` v1.3** — this ticket does not fork product rules  
**Prototype:** `prototype/attachments/` (throwaway HTML fidelity)  
**UI chrome:** `docs/UI.md` (as-built)  
**Implement via A-series (not this file):** [`.scratch/attachments/`](../attachments/) — tickets **A01 → A07**  
**Status:** ready-for-agent (epic / product pointer)  
**Coding standard:** Must follow **`PRD/PRD-attachments.md` §1** + `/clean-maintainable-code` + match `docs/UI.md`

**Test seam (confirmed):** primary pure module **`domain/attachments`**.

**Not in A01–A07:** Full data backup (`.embackup`) attachment **metadata** — owned by **ticket 15 only**.

## Problem Statement

Users cannot attach receipt photos or invoice/docs to a transaction. SMS only stores text. After a data-only restore, they also need an honest missing-file state and a separate attachments zip safety net, with files always staying on-device (never cloud-synced).

## Solution

Ship transaction file attachments exactly as **`PRD/PRD-attachments.md` v1.3** via **A01–A07** (domain/store → form → fullscreen → detail/freemium → missing → zip backup/restore → All attachments index).

Full `.embackup` metadata inclusion remains **ticket 15**.

## User Stories

See **`PRD/PRD-attachments.md`** (stories 1–50). Do not fork product intent here.

## Implementation Decisions

- Product: **`PRD/PRD-attachments.md` v1.3**.  
- Tickets: `.scratch/attachments/issues/01` … `07`.  
- UI: match `docs/UI.md`; prototype = flow only.  
- Full backup metadata: **ticket 15**, not A-series.

## Testing Decisions

See A01–A07 and PRD Testing Decisions.

## Out of Scope (this epic’s A-series)

`.embackup` / ticket 15 full-backup wiring; cloud sync of bytes; list paperclip; swipe gallery; custom engines.

## Further Notes

- Frontier: start **A01**.  
- Post-ship: `docs/IMPLEMENTATION.md` + master §27 when schema lands.
