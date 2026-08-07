# PROTOTYPE — Home period control (6 options)

**Throwaway.** Not production UI.

## Question

Which **structure** should the Home period control use for the fresh repaint?

Features stay the same:

- Modes: Day · Week · Month · Financial year · Custom · All time  
- Steppers ‹ › when the mode allows  
- Custom opens start/end range  

Only chrome / layout changes.

## Open

```text
prototype/home-period-control/index.html
```

Open in a browser. Interactive: open mode picker, step dates, apply custom.

## Variants

| ID | Name | Idea |
|----|------|------|
| **A** | Refined field bar | Same as today (`‹ \| label ▾ \| ›`), soft white + purple |
| **B** | Ivy center pill | Compact pill under balance; mini circular steppers |
| **C** | Mode chips + date row | Horizontal chips for mode; separate date stepper row |
| **D** | Split control | Left mode card · right ‹ › only; popover mode list |
| **E** | Two-line period card | Mode badge + large range label (most readable) |
| **F** | Purple hero strip | Gradient period card; mode opens 2×3 icon grid |

## Navigation

- Left rail  
- Bottom switcher ‹ ›  
- Keys: `←` `→`, or `A`–`F`  
- Hash: `#A` … `#F`

## After you pick

Fold the winner into `ui/components/HomePeriodControl.tsx` + tokens.  
Do not ship this HTML.
