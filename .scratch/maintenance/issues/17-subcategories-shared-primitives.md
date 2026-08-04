# 17 — Subcategories on shared manage primitives

**What to build:** Subcategories settings list grouped by parent category, with reorder within parent, scope gate, and CRUD — reusing shared manage-list toolbar, sortable list, and hooks instead of a standalone 700+ line screen.

**Blocked by:** 16 — Scope-aware categories manage config

**Status:** ready-for-agent

- [ ] Subcategories screen uses shared manage primitives (toolbar, sortable list, reorder chain)
- [ ] Parent-category grouping presented via dedicated presenter component
- [ ] Account-wise scope + account picker unchanged
- [ ] Subcategory CRUD, reorder, and delete behaviour unchanged on device
- [ ] `npm test` and `npm run typecheck` pass
