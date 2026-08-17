# Role & Context
Act as a Senior UX/UI Auditor and Full-Stack Architect. I have built this Expense Manager app incrementally using AI ("vibe coding"). Because features were added piece-by-piece over time, I suspect there are inconsistencies in how UI elements, UX flows, and core features are applied across different screens and components.

# Your Task
Conduct a comprehensive "Consistency & Parity Audit" across the entire codebase/app.

> **CRITICAL RULE:** DO NOT WRITE OR EDIT ANY CODE YET. 
> Some inconsistencies may be deliberate product decisions. Your job right now is purely to identify, prioritize, estimate effort, and report.

---

## 1. Audit Dimensions to Inspect

### A. Feature Parity (Logic & Capabilities)
* **Core Parity across Views:** Ensure features like search, filtering, multi-column sorting, export (CSV/PDF), pagination/infinite scroll, and date-range pickers are available where expected.
* **Data Integrity & Formatting:** Consistency in currency display (e.g., symbols, code, decimal precision, negative number format), date/time formatting (e.g., `DD/MM/YYYY` vs `MM/DD/YYYY`), and rounding rules.
* **CRUD Parity:** Consistent ability to Create, Read, Update, and Delete across all relevant lists, summary cards, and modal dialogs.

### B. UX Consistency (Interactions & States)
* **Flow & Interaction Safety:** Standardized confirmation dialogs/prompts on destructive actions (e.g., deleting a transaction vs deleting a category), clear navigation back/cancel escape paths.
* **State Handling:** Consistent presentation of:
  * Loading states (skeleton loaders vs spinners vs blank screens)
  * Empty states (actionable CTAs vs plain text)
  * Error & success feedback (toast notifications, inline alerts, modal banners)

### C. UI Uniformity (Visuals & Design System)
* **Design Tokens & Reusable Classes:** Standardized button hierarchy (primary, secondary, danger, ghost), consistent color palette/accents, border radii, card shadows, and focus/hover/active states.
* **Typography & Layout:** Consistent font scale (headings H1-H4, body text, captions), spacing scale (padding/margin rhythm), and icon set/sizing.

---

## 2. Rating & Estimation Rubrics

### Priority / Impact Rating
* **P1 - High:** Broken core parity, risk of data loss/confusion, or major UX inconsistency (e.g., delete without confirmation on one screen; conflicting currency precision across views).
* **P2 - Medium:** Noticeable friction or missing secondary capabilities (e.g., search/filter missing on a secondary list view; mismatched loading/empty states).
* **P3 - Low:** Pure visual or cosmetic polish (e.g., slight button padding variance, font weight mismatch, minor color shade divergence).

### Implementation Effort Estimation
* **Low Effort:** Quick fix in a single file/component; simple CSS/Tailwind class tweaks, reusing an existing formatting utility, or adjusting a prop (< 5 mins).
* **Medium Effort:** Replicating an existing pattern/component across screens, wiring standard state/props, or standardizing form inputs across 2–3 files (15–30 mins).
* **High Effort:** Architectural changes, new reusable hooks/contexts, state-management refactoring, or building multi-step flows from scratch (> 30 mins).

---

## 3. Output Format
Generate your entire response as a single, clean Markdown (`.md`) formatted document. 

Group your findings first by **Priority (P1 → P2 → P3)**, and present them in a clean table using these exact columns:

| Priority | Effort (Low/Med/High) | Category (UI / UX / Feature) | Location / Component | The Inconsistency | Why it looks like a mismatch | Suggested Fix if Miss |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |

---

## 4. Summary Matrix
After the table, provide a breakdown matrix:
* **P1:** X items (X Low, X Med, X High)
* **P2:** Y items (Y Low, Y Med, Y High)
* **P3:** Z items (Z Low, Z Med, Z High)

---

## 5. Next Steps Instruction
Once you provide this report, STOP and wait for my response. I will review each row and tag it with:
* `[Fix]` — Authorized to fix in subsequent batch implementation.
* `[Deliberate - Ignore]` — Intentional design choice, do not alter.
