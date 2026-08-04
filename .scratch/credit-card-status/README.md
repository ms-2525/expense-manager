# Credit card status (Cards tab)

**Parent spec:** `issues/01-credit-card-status-spec.md` (`ready-for-agent`)  
**Docs mirror:** `docs/superpowers/specs/2026-08-03-credit-card-status-design.md`  

## Final prototypes (throwaway)

| Artifact | Role |
|----------|------|
| `prototype/credit-card-status/ui.html` | **UI lock** — hub C + detail A |
| `npm run prototype:cc-status` | Logic TUI (FIFO / CF) |

## Implement order (for AI agents)

Work tickets **in number order** (`02` → `07`). Each ticket is blocked by the previous unless noted.  
Every implement ticket **requires `/clean-maintainable-code`**.  
UI tickets must match the **existing app design system** (check codebase + `docs/UI.md`) while following **prototype layout/content**.

| # | Title | Blocked by | Delivers |
|---|--------|------------|----------|
| **01** | Final to-spec | — | Product + UI + domain decisions (not implementation) |
| **02** | Domain: statement cycle windows & due dates | None | Calendar windows + tests |
| **03** | Domain: credit card status engine | 02 | FIFO/CF/hub+cycles builder + tests |
| **04** | Cards data load seam | 03 | Storage → domain → hook |
| **05** | Cards hub tab UI (compact C) | 04 | Cards tab + hub screen |
| **06** | Cards statement detail UI (A cards) | 05 | Per-card cycle list |
| **07** | Docs, polish, end-to-end verify | 06 | IMPLEMENTATION.md + edge cases |

## Agent checklist (every ticket)

1. Read **parent to-spec** (`01`) for product rules.  
2. Read **this ticket** acceptance criteria.  
3. Follow **`/clean-maintainable-code`** (libraries first, KISS/YAGNI, UI≠domain≠storage, no god files).  
4. For UI: match **prototype content** + **app chrome** (tokens, tab bar, money colors).  
5. Do not start a ticket until its **Blocked by** ticket is done.
