# Prototype — Master scope Account-wise UI options

**Throwaway HTML** for ticket **06** (Global ↔ Account-wise master scope).  
**Not** production UI.

## Decision (locked)

| Topic | Choice |
|-------|--------|
| Manage navigation | **Option A** — tile → **Choose account** → manage list (when Account-wise) |
| Global path | Unchanged — tile → list directly |
| Card fill | Diagonal navy **gradient** (user); **slate gradient** (system) |
| Font | **Manrope** |
| Screen canvas | Subtle vertical gradient (implemented in app `Screen`) |

App implementation: `expo-linear-gradient`, `ui/theme/tokens.ts` → `cardGradients` / `screenCanvasGradient`, `ui/components/GradientSurface.tsx`, wired into `ManageSortableList`, `AccountCard`, Settings groups, `Screen`.

Ticket: `.scratch/phase-a/issues/06-master-scope-individual.md`

## Open

```bash
start prototype/master-scope/index.html
```

## What’s in the page

| Section | Status |
|---------|--------|
| **Common** | Shared (scope toggles, Global list) |
| **Option A** | **Locked** — intermediate account screen |
| **Option B / C** | Rejected for Phase A (kept for comparison only) |
| **Form** | Shared resolution rules |
| **Compare** | Pros/cons (historical) |
