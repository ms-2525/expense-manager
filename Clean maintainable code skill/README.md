# Clean maintainable code — portable skill

For a **non-coder** using AI on any project: Android, Windows, web, or mixed.

This folder is a **copy you can take**. It is not wired into Expense Manager’s runtime.

## What’s inside

| File | Who reads it | Job |
|---|---|---|
| `SKILL.md` | The AI | Same structure as the global skill: parse English, risk gate, Before/During/After, tests, stack-from-ledger. Works on Android, Windows, or web. |
| `AI_LEDGER.md` | The AI | Same 7-section ledger as the global template, plus a first-fill §0. Copy to each **new** project root and fill from that repo. |

Expense Manager already has its own filled `AI_LEDGER.md` at the **repo root**. Do not replace that with this blank template.

## Use it in *this* chat

Say `/clean-maintainable-code` or “use the clean maintainable code skill” and point at this folder if the agent does not pick up the global skill.

## Use it on a **new** project

1. Copy this whole folder, **or** copy `SKILL.md` + `AI_LEDGER.md` into the new repo (any name is fine).
2. First message, say something like:

   > Use clean-maintainable-code. Create `AI_LEDGER.md` in the project root from the template. Fill the stack from this repo. Do not assume Vite, Zustand, or Expo.

3. The agent must write a **new** ledger for that app. Do not paste Expense Manager’s ledger.

## Optional: make `/clean-maintainable-code` always available

Copy `SKILL.md` and `AI_LEDGER.md` over the files in:

`%USERPROFILE%\.agents\skills\clean-maintainable-code\`

(Keep the folder name `clean-maintainable-code` there so the slash-command still works.)

## What this does *not* do

- It does not copy a ledger into a new project by itself.
- It does not choose a stack. The new repo’s files do.
- It does not replace `AGENTS.md` on a project that already has one.
