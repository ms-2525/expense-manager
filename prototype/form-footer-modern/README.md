# PROTOTYPE — Form footer (modern / chip-consistent)

**Throwaway.** Not production. Do not copy this HTML into the Expo app.

**Chosen:** **A — Three chips.** Shipped in `ui/components/formFooterStyles.tsx` (Cancel `secondary` · Delete `danger` · Save `success`).

**Question it settled:** What should Cancel / Save / Delete look like on Add / Edit so they match Settings / dialogs?

The other letters stay here as the rejected options.

## How to open

Double-click `index.html`, or:

```powershell
Start-Process "C:\Users\mayan\CascadeProjects\Expense Manager\prototype\form-footer-modern\index.html"
```

Use **← / →** or the floating bar. Toggle **Add / Edit** (Delete only on Edit). Variants are also `?variant=now|a|b|c|d`.

## Variants

| Key | Name | Idea |
|-----|------|------|
| **now** | Current dock | Production: one bar, tinted wells, icon over label |
| **a** | Three chips | Same `Button` as Settings / dialogs — Cancel · Delete · Save side by side |
| **b** | Dual + quiet Delete | Cancel \| Save on one row; Delete as a small text link under (not next to Save) |
| **c** | Save first | Full-width Save in the thumb zone; Cancel · Delete on a quieter row under |
| **d** | Dock, chip paint | Keep one-piece dock, drop the colour fills — navy cells + hue rings |

## Shared in the real app

`FormFooter` is used on **New/Edit transaction**, **New/Edit account**, **recurring template**, and **Budget editor**. Picking a winner here would restyle all of those unless you later ask for a transaction-only exception.

## Shipped

**A** is live in `FormFooter`. Keep this folder as the rejected-option record; do not paste HTML into the Expo app.
