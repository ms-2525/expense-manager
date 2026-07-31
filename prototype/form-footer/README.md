# PROTOTYPE — Form footer (segmented dock + icons)

**Throwaway.** Not production. Do not copy this HTML into the Expo app.

**Chosen direction:** Variant **D** (segmented dock) **with icons** above each label.

## What it is

- One continuous dock (surface + light border + soft shadow)
- Inner vertical dividers between actions
- Each segment: **icon + short label**
  - Cancel — amber (X)
  - Delete — rose (trash) — **edit only**
  - Save — green check + label only (no green well/tint)
- Toggle **Edit mode** in the page to show/hide Delete

## Where this ships in the real app

| Screen | Component |
|--------|-----------|
| New account | `AccountForm` → `FormFooter` |
| Edit account | `AccountForm` → `FormFooter` (+ Delete) |
| New transaction | `TransactionForm` → `FormFooter` |
| Edit transaction | `TransactionForm` → `FormFooter` (+ Delete) |

Shared: `ui/components/formFooterStyles.tsx` + `Button` (or a dedicated dock control).

## How to open (Windows)

```powershell
start "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\form-footer\index.html"
```

Or double-click `index.html` in File Explorer (Chrome / Edge).

## Next

When ready: implement this once in `FormFooter` for all four screens. Master editor modals can match later if you want parity.
