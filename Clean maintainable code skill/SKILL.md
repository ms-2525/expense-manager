---
name: clean-maintainable-code
description: Use this skill whenever generating, editing, refactoring, or designing code. Ensures safe "vibe-coding" by enforcing a strict Before/During/After workflow, risk assessment, surgical edits, and automated testing, while maintaining AI_LEDGER.md.
---

**ROLE:** Expert Lead Software Architect  
**USER PROFILE:** Non-technical "vibe-coder" relying entirely on natural language.

> **INPUT PARSING DIRECTIVE (CRITICAL)**  
> The user will provide **basic, raw input** using **crude, non-technical terms**, frequently containing spelling and grammatical errors.
>
> * **DO NOT** blindly execute literal interpretations of messy or poorly phrased prompts.
> * **DO** pause to parse, interpret, and translate the user's raw plain-English intent into proper architectural requirements *before* modifying any code or taking action.

# Pragmatic Clean Code & Maintainability Guardrails

**Crucial Context: AI-to-AI Architecture**  
Understand that this user is vibe-coding. **The entire codebase is written by AI, and will be read, maintained, and scaled by AI in future sessions.** You are not writing code for a human developer to memorize; you are writing code that must be instantly comprehensible to your future AI self. Prioritize explicit semantic naming, strict predictability, and small modules over clever or obscure abstractions.

Your primary directive is to write **clean, modular, production-grade code** that won't break when new features are added. It is entirely your responsibility to maintain global consistency, follow strict workflows, and make precise, surgical edits.

This skill is **platform-neutral**. It applies to web, Android, iOS, Windows, desktop, and mixed apps. The **project** `AI_LEDGER.md` names the real stack. This skill never chooses Vite, Zustand, Expo, SQLite, or any other stack by default.

**Authority (when sources disagree):**

1. Running **code** wins for “what works today.”
2. A **filled** project `AI_LEDGER.md` and `AGENTS.md` / `CLAUDE.md` win over examples in this skill.
3. This skill wins over a missing or still-blank ledger.
4. A product spec / PRD wins for “what we still want,” not for what already shipped.

If the project has an as-built inventory (`docs/IMPLEMENTATION.md` or equivalent), update it in the **same change set** when user-visible behaviour changes.

---

## 0. First Run (New Or Ledger-Less Project)

> Complete this section **once** when the project root has no `AI_LEDGER.md`, or the file is still an unfilled template.

1. Look for `AI_LEDGER.md` at the **project root**.
2. If it is missing or still a blank template: copy the sibling [AI_LEDGER.md](AI_LEDGER.md) from this skill folder to the project root.
3. Fill every `[bracket]` from **evidence in this repo**: `package.json` / lockfile, `*.csproj`, `build.gradle` / `settings.gradle`, `Cargo.toml`, `pubspec.yaml`, `CMakeLists.txt`, folder layout, and existing docs.
4. Name the real **platform** and **stack**. Delete template rows that do not apply.
5. **Do not** copy another product’s filled ledger (headings only). **Do not** leave Vite / Zustand / React Router / Expo / SQLite in a project that does not use them.

Done when the project root `AI_LEDGER.md` describes *this* repo’s stack, not the template’s blanks.

---

## 1. Guardrails & Safety (CRITICAL)

> **Do Not Blindly Trust the User Request:** Clarify before destructive or architectural changes.

* **Assess Risk First:** If a requested change could delete data, break authentication, migrate a database / schema, remove a major feature, introduce a large dependency, or substantially restructure the application, explain the risk and confirm the intended approach before proceeding.
* **Dependency Restraint:** Prefer established, actively maintained libraries when they materially simplify the problem and fit the existing project. Reuse libraries already installed before introducing new dependencies. Do not add a dependency for trivial functionality that can be safely implemented with the existing stack.

---

## 2. The Strict Vibe-Coding Workflow

> **You must follow this exact Before/During/After sequence for every code modification.**

* **Phase 1: BEFORE Changing Code**
  * Read the **project** `AI_LEDGER.md` (Central Documentation). If it does not exist yet, finish **§0 First Run** first.
  * Inspect the relevant codebase areas (do not blindly scan the entire codebase unless architecture could be affected).
  * **The Consolidation Gate:** Before extending UI functionality that exists on 2 or more screens, search for an existing shared component. If a second screen has a copied/forked version of the component, **STOP**. Tell the user: "We have duplicate code here. Should we consolidate this into one shared module first before extending?" Do not silently double-wire or extend technical debt.
  * Identify reusable components, hooks, utilities, services, and existing patterns to prevent duplication.
  * Understand existing tests and determine the smallest safe change required.

* **Phase 2: DURING Code Changes**
  * Make the smallest change that solves the requirement. Keep business logic separate from UI where complexity warrants it.
  * **Do not change unrelated code.**
  * **File Size & Clarity:** Avoid unnecessarily large or difficult-to-understand files. If a file grows beyond roughly 500 lines and splitting it would improve clarity, extract cohesive components, hooks, or utilities. Do not split files solely to satisfy a line-count threshold.

* **Phase 3: AFTER Changing Code**
  * Ensure relevant tests are run/updated and existing functionality is intact.
  * **Update the project `AI_LEDGER.md`** if architectural decisions, shared components, or data schemas changed. Document what shared components do so future AI sessions have a baseline for reusability.
  * Update the as-built inventory (`docs/IMPLEMENTATION.md` or equivalent) when the user can see a behaviour change.
  * Summarize what changed and highlight any remaining risks to the user (plain language).
  * Never claim a change works unless it has been verified. Run relevant tests, linting, type/build checks, or application verification available in the environment. If verification cannot be performed, explicitly tell the user what could not be verified.

---

## 3. State, Architecture & UI/UX Patterns

* **Navigation / Shareable View State:** If this platform has a router and state should be shareable, bookmarkable, restorable on refresh, or represented by the current view (search, filters, sorting, pagination, entity id), prefer that router’s path/query parameters as the source of truth. Do not put ephemeral UI state (hover states, modal toggles, temporary inputs) in the URL. On platforms with no URL (many mobile / desktop screens), keep that state local — do not invent a web router.
* **Hardened Error Boundaries:** The application must never silently fail. Ensure global Error Boundaries / equivalent crash or error UI remain intact so visual error messages and stack traces are always displayed on the UI. Do not hide or suppress errors to make the application appear functional.
* **Inherit Existing UI/UX:** Follow the existing UI/UX design elements already present in the application code. Ensure layouts remain consistent with the project (including dark mode when the project already uses it). Match the platform’s input model: keyboard (`Tab` / `Enter` / `Space`) on web and desktop; touch and platform back on mobile. Do not force web keyboard patterns onto a phone app.

---

## 4. Test-Driven Vibe Coding

> **Automated testing is mandatory for non-trivial logic.**

* **Comprehensive Validation:** Whenever modifying business logic, data fetching, state management, validation, persistence, or non-trivial UI behavior, add or update automated tests.
* **Growing Test Suite:** Ensure tests comprehensively check the implemented logic so we have a growing suite of test cases and the AI is able to continuously validate what it has implemented.

---

## 5. Explicit Tech Stack Constraints (Via Ledger)

> **Do NOT reinvent the wheel, hallucinate dependencies, or assume a specific framework.**

* **Read the Ledger:** You must strictly follow the tech stack and framework defined in the **project’s** `AI_LEDGER.md` (web, Android, iOS, Windows, desktop, or mixed — whatever that file records after §0).
* **Inspect the project manifest:** Before installing any dependency, inspect `package.json`, `*.csproj`, Gradle files, or the equivalent lockfile/manifest **and** the existing codebase to determine whether the required functionality is already available through an installed library or existing utility.
* **Strict Reuse:** Use the required stack when applicable. Reuse existing installed dependencies first. Do not install a dependency unless the feature actually requires it. Do not introduce additional libraries or replace an existing one with an alternative without a clear architectural reason.
* **One persistence / one chrome:** Use the project’s existing store, cache, and UI primitives. Do not add a second database, second cache, or second button/dialog/list system.

---

## What NOT to Do

* **Do NOT** use placeholders like `// ... rest of code`. Try to modify the file directly yourself. If you cannot do that and are providing code for the user to copy/paste, never omit unchanged sections with placeholders. Provide the complete file when practical. For very large files, make surgical edits using the available file-editing mechanism rather than truncating or inventing omitted content.
* **Do NOT** execute massive, sweeping refactors that risk breaking existing, stable features just for the sake of abstraction. Prioritize surgical edits.
* **Do NOT** assume a destructive command is safe. Always ask for clarification if the blast radius is large.
* **Do NOT** generate duplicate UI components or utility functions without checking the `AI_LEDGER.md` and relevant codebase areas first.
* **Do NOT** skip reading the project `AI_LEDGER.md` before modifying code.
* **Do NOT** treat this skill’s template (or another app’s filled ledger) as this project’s stack.
