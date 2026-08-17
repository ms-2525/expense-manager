# AI LEDGER & ARCHITECTURE SOURCE OF TRUTH

> **AI DIRECTIVE:** You MUST read this file before modifying the codebase.
>
> This file stores important architectural knowledge that may not be obvious from the code. It is NOT a complete project documentation file.
>
> **Do NOT duplicate functionality documented here.**
>
> **Conflict Rule:** If this Ledger conflicts with the actual codebase, inspect the codebase and update this Ledger to reflect the actual implementation.
>
> **Keep this file short.** Only document information that future AI sessions genuinely need to know.

---

## 0. HOW TO FILL THIS FILE (delete this section after the first fill)

This is a **blank template**. It is not a stack choice.

1. Copy this file to the **project root** as `AI_LEDGER.md` (not into `docs/` unless the project already keeps it there).
2. Fill every `[bracket]` from **this repo**: `package.json` / lockfile, `*.csproj`, `build.gradle`, `Cargo.toml`, `pubspec.yaml`, folder names, existing docs.
3. Delete example rows, unused sections, and this §0 block once the stack is real.
4. **Do not** leave Vite / Zustand / React Router / Expo / SQLite here unless those files exist in *this* project.
5. **Do not** paste another product’s filled ledger. Reuse headings only.

---

## 1. PROJECT CONTEXT

- **App Name:** `[Insert App Name — what the user sees]`
- **Description:** `[1–2 sentence description]`
- **Platform:** `[web | Android | iOS | Windows | desktop | mixed]`
- **Tech Stack:** `[runtime + UI kit + language + routing + persistence — as installed, e.g. Expo / RN / TypeScript / SQLite  OR  Vite / React / Zustand  OR  .NET MAUI / C#  OR  whatever this repo actually uses]`
- **UI/UX:** `[Where tokens / theme live. One design system only. Note dark mode / platform chrome if relevant.]`

---

## 2. APPROVED DEPENDENCIES & IMPORTANT LIBRARIES

> Inspect the project manifest (`package.json`, `*.csproj`, Gradle, etc.) before installing anything. Reuse existing dependencies whenever possible.

Replace the example rows below with **this project’s** real libraries. Delete any row that is not installed.

| Package | Purpose | Rule |
|---|---|---|
| `[library already in the repo]` | `[why it is here]` | `[Reuse existing X. Do not add a second Y.]` |
| `[library already in the repo]` | `[why it is here]` | `[Reuse existing X. Do not add a second Y.]` |
| `[library already in the repo]` | `[why it is here]` | `[Reuse existing X. Do not add a second Y.]` |

### Dependency Rules

- Do not install a library for trivial functionality.
- Do not replace an existing library without a clear reason.
- Before adding a dependency, check the project manifest and the existing codebase.

---

## 3. ARCHITECTURE & STATE

### Where code goes (fill the real folders)

```
[e.g. app/ thin routes]
[e.g. ui/ chrome]
[e.g. domain/ pure rules]
[e.g. storage/ persistence]
```

### Global State

- **Store / provider / service:** `[path to store(s) — Context, Zustand, Redux, Riverpod, WinUI service, etc.]`
- **Purpose:** `[What shared state is responsible for]`

```
{
  // Document only important shared state here.
}
```

### Important State Rules

- **Authoritative data** lives in `[DB / files / API]`. Screens read via existing APIs. Do not recompute source-of-truth values in a view.
- **Ephemeral UI** (modals, hover, draft field text) stays in local component / screen state — not a new global store.
- `[Important rule future AI must know]`
- `[Important rule future AI must know]`

### URL / Route State

Use the project’s router (URL, deep link, or navigation args) for state that should be:

- Shareable
- Bookmarkable
- Restorable after refresh (web)
- Represented by the current screen (entity id, search, filters, sorting, pagination)

Do **not** put ephemeral UI state such as modal visibility, hover state, or temporary form input in the URL / route.

If this platform has **no** URL router, keep that state local. Do not invent a web-style query string.

### Persistence

- **Method:** `[SQLite / files / localStorage / IndexedDB / server API / other]`
- **Schema / version source of truth:** `[path, or N/A]`
- **Important Rule:** `[Anything future AI must know — e.g. wipe after hard DDL; online sync not built; do not add a second cache]`

---

## 4. SHARED COMPONENTS

> **AI RULE:** Before creating a new component, check this section and inspect the referenced file. Reuse an existing component when appropriate.

### `[ComponentName]`

- **File:** `path/to/Component`
- **Purpose:** `[What it does]`
- **Use When:** `[When it should be reused]`
- **Important Props:** `[prop1]`, `[prop2]`

### `[ComponentName]`

- **File:** `path/to/Component`
- **Purpose:** `[What it does]`
- **Use When:** `[When it should be reused]`
- **Important Props:** `[prop1]`, `[prop2]`

> Only document components that are genuinely shared or important. Do not list every component in the application.

---

## 5. SHARED UTILITIES & HOOKS

> **AI RULE:** Before creating a utility, hook, helper, or service, check this section and the existing codebase for an existing implementation.

### `[utilityOrHookName]`

- **File:** `path/to/file`
- **Purpose:** `[What it does]`
- **Use Instead Of:** `[Duplicate implementation to avoid]`

### `[utilityOrHookName]`

- **File:** `path/to/file`
- **Purpose:** `[What it does]`
- **Use Instead Of:** `[Duplicate implementation to avoid]`

> Only document reusable utilities that future AI sessions are likely to accidentally recreate.

---

## 6. ARCHITECTURAL DECISIONS & PROJECT RULES

> Record decisions that are **not obvious from the code** and could cause a future AI session to make the wrong architectural choice.

### `[Decision Name]`

- **Date:** `YYYY-MM-DD`
- **Decision:** `[What was decided]`
- **Reason:** `[Why]`
- **Important:** `[What future AI must not change or forget]`

### Project Rules

1. **Testing:** Non-trivial business logic, state changes, data processing, persistence, validation, and important UI behavior require tests.

2. **Refactoring:** Prefer the smallest safe change. Do not perform large refactors unless necessary.

3. **Dependencies:** Reuse existing libraries before introducing new ones.

4. **UI/UX:** Follow existing application patterns instead of creating a new design system or component style.

5. **Errors:** Do not silently suppress errors. Existing error boundaries and visible error handling must remain intact.

6. **Code Organization:** Keep business logic separate from UI when complexity warrants it.

7. **File Size:** If a file becomes excessively large and splitting it improves clarity, extract cohesive modules. Do not split files merely to satisfy an arbitrary line count.

8. **No Duplication:** Search the relevant codebase before creating new components, hooks, utilities, services, or state logic.

---

## 7. AI MODIFICATION LOG

> Record **ONLY significant changes** that future AI sessions need to know.
>
> Do NOT log ordinary UI changes, bug fixes, styling changes, or small refactors.

### YYYY-MM-DD HH:MM (24h IST) — `[Short Change Title]`

- **Changed:** `[What changed]`
- **Reason:** `[Why]`
- **Impact:** `[What future AI sessions need to know]`

### YYYY-MM-DD HH:MM (24h IST) — `[Short Change Title]`

- **Changed:** `[What changed]`
- **Reason:** `[Why]`
- **Impact:** `[What future AI sessions need to know]`

---

## AI MAINTENANCE RULE

> **If information can be easily discovered by inspecting the code, do not add it to this Ledger.**
>
> The Ledger exists only to preserve **important architectural knowledge, decisions, reusable patterns, and constraints that a future AI session could otherwise miss.**
>
> **Keep it concise.**
