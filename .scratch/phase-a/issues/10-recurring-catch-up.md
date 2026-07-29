# 10 — Recurring templates + catch-up

**PRD:** A9 · §13, freemium hooks §15  
**Blocked by:** 05 — Transactions + running balances + transfers  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.13**

## Problem Statement

Salary, rent, and similar repeating items must create real transactions on the correct dates, including catch-up when the app was closed.

## Solution

Templates for income/expense/transfer with full pattern set. Catch-up on open creates missed occurrences with **scheduled dates**, cap 24 per template per open, user notice. Instance vs template edit rules; pause/stop keep history. Excel does not create templates.

## User Stories

1. As a user, I want monthly rent templates, so that I do not retype every month.
2. As a user, I want weekly and multi-weekday patterns, so that irregular weeks work.
3. As a user, I want monthly day-31 to land on last day of short months, so that dates stay valid.
4. As a user, I want catch-up when I open the app, so that missed posts appear with correct dates.
5. As a user, I want a cap of 24 posts per template per open, so that a long pause does not flood forever in one go.
6. As a user, I want a notice “Created N recurring transactions,” so that I know what happened.
7. As a user, I want to edit one occurrence without changing the template, so that exceptions are easy.
8. As a user, I want to edit the template for future only, so that history stays stable.
9. As a user, I want pause/stop without deleting history, so that I can suspend safely.
10. As a free-tier user (when 12 ships), I want catch-up to post none of a batch if it would exceed remaining creates, so that limits apply fairly.

## Implementation Decisions

- **Library-first (§5.8 / §19.1 / §28.0):** schedule math via **`date-fns`** in `domain/recurring` / `domain/dates` — no custom calendar engine. Reuse **DateField** (library sheet) and amount calculator from **05** on template forms.
- Patterns §13.2; types §13.3; start required; end optional §13.4.
- Catch-up §13.5: scheduled dates, not “today”; cap 24; notice.
- Edit rules §13.6.
- Occurrences: real transactions, `status=recurring`, `recurring_template_id`, normal T-ids and balances.
- Domain: `domain/recurring`; storage writes via same txn path as manual where possible.
- Freemium: if batch would exceed remaining → post **none** of that batch (§13.5 / §15); wire fully in 12.
- Excel does not create templates (§13.7).

## Testing Decisions

- Catch-up dates; monthly 31→Feb last day; cap 24; freemium batch-none when limit low.
- Pure domain tests with fixed “today”.

## What to build (demoable)

Recurring screens + catch-up on open + pause/stop + instance/template edit. Amount fields reuse calculator (§9.2c). Category/subcategory rules same as manual txs (§12.7).

## Acceptance criteria

- [ ] Patterns: daily; weekly once; weekly multi; monthly once (missing day → last day); annually once
- [ ] Income, expense, transfer templates
- [ ] Start required; end optional
- [ ] Catch-up with scheduled dates + cap 24 + user notice
- [ ] Instance edit vs template future-only rules
- [ ] Pause/stop without deleting history
- [ ] Posts get status recurring + template id + T-ids + balance recalc
- [ ] Freemium catch-up batch rule stubbed or enforced (full with ticket 12)
- [ ] Amount entry on templates/occurrences uses shared amount calculator path from **05**
- [ ] Subcategory (if used) stays category-specific on template form

## Out of Scope

AI scheduling, Excel template generation for recurring, multi-device catch-up races (one device v1).

## Further Notes

Catch-up should run on app open after storage ready; Online mode after 11 must use §7.2.1 write path for creates when online.
