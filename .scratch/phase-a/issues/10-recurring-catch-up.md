# 10 — Recurring templates + catch-up

**PRD:** A9 · §13, freemium hooks §15  
**Blocked by:** 05 — Transactions + running balances + transfers  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.19**

## Problem Statement

Salary, rent, and similar repeating items must create real transactions on the correct dates, including catch-up when the app was closed.

## Solution

Templates for income/expense/transfer with full pattern set. **Template create/edit/pause/stop only under Settings → Intelligence → Recurring** (Phase A — no “make from existing transaction”). On open, compute missed candidates with **scheduled dates** (cap 24 per template). **Never post silently** — one **full-screen modal** lists **all** pending items (1 or many) in **Global Transactions** chrome; per row **Accept / Edit / Cancel** (+ optional Accept all / Cancel all). Instance vs template edit rules; pause/stop keep history. Excel does not create templates.

## User Stories

1. As a user, I want monthly rent templates, so that I do not retype every month.
1a. As a user, I want **Settings → Intelligence → Recurring** as the only place to add/edit/pause templates (Phase A).
1b. As a user, I do **not** need “turn this existing transaction into a template” in Phase A.
2. As a user, I want weekly and multi-weekday patterns, so that irregular weeks work.
3. As a user, I want monthly day-31 to land on last day of short months, so that dates stay valid.
4. As a user, I want catch-up when I open the app, so that missed posts are **offered** with correct scheduled dates.
5. As a user, I want a cap of 24 candidates per template per open, so that a long pause does not flood forever in one go.
6. As a user, I want **one review surface** for catch-up (whether 1 or many items) — never silent auto-add.
7. As a user, I want that list to look like **Global Transactions** (day sections, Option E cards), so that preview feels native.
8. As a user, I want **Accept** on a row to post that transaction as-is (template fields + scheduled date).
9. As a user, I want **Edit** on a row to open the form prefilled so I can change fields before save.
10. As a user, I want **Cancel** on a row to skip that occurrence without writing, and not be re-prompted for the same due next open.
11. As a user, I want optional **Accept all** / **Cancel all** for remaining rows when many are pending.
12. As a user, I want closing the modal without resolving items to **defer** (ask again next open), with no writes.
13. As a user, I want an optional summary after accepts (“Created N recurring transactions”).
14. As a user, I want to edit one saved occurrence without changing the template, so that exceptions are easy.
15. As a user, I want to edit the template for future only, so that history stays stable.
16. As a user, I want pause/stop without deleting history, so that I can suspend safely.
17. As a free-tier user (when 12 ships), I want Accept blocked with a clear subscribe prompt if remaining creates are exhausted, so that limits stay honest.

## Implementation Decisions

### Owner lock — catch-up review UI (2026-08)

**No silent catch-up writes.** PRD §13.5 updated to match.

#### Popup vs separate screen — decision

| Option | Verdict |
|--------|---------|
| Small Alert / tiny dialog | **No** — cannot host Global Transactions list chrome |
| Permanent Settings / tab **screen** | **No** — catch-up is an interrupt, not a destination users browse to |
| **Full-screen modal** (overlay / `presentation: 'modal'`) | **Yes — preferred** |

**Ship as a full-screen modal popup**, not a permanent nav screen:

- Feels like a **popup** (covers current UI; dismissible; not in Settings IA).
- Enough height for **virtualized Global Transactions chrome** (same list building blocks as Global list / Excel import preview).
- **Same UI for 1 candidate or many** — always the list modal (no special-case single Alert).

Route implementation detail (when coding): Expo Router modal stack entry or root `Modal` host is fine; product rule is **modal overlay**, not “Recurring catch-up” under Settings tiles.

#### List + actions

| Action | Behavior |
|--------|----------|
| **Accept** (row) | Create that candidate (scheduled date, template defaults). Save honesty applies. Row leaves the list. |
| **Edit** (row) | Open transaction form prefilled (template + scheduled date + `recurring_template_id`); **Save** creates; leave without save → candidate stays in the modal list. |
| **Cancel** (row) | Skip that scheduled occurrence; **advance** past that due so it does not re-prompt next open. Row leaves the list. |
| **Accept all** | Accept remaining candidates in order (same rules; freemium may stop mid-batch with prompt). |
| **Cancel all** | Cancel remaining candidates (each advances past due). |
| **Close / Later** | Dismiss modal; **no writes** for unresolved rows; same candidates offered next open. |

- Domain **lists** candidates only; UI owns actions; storage creates only after Accept or Edit→Save.
- Cap 24 remains a **candidate** cap per template per open.
- Freemium (ticket 12): check on Accept / Accept all / Edit→Save.

### Template home — Settings → Intelligence (owner lock 2026-08)

| Rule | Decision |
|------|----------|
| **Group** | **Intelligence** (purple accent `#c084fc`) — same Settings section as SMS Helper (see `prototype/sms-helper/` Settings) |
| **Tile** | **Recurring** → manage list (count summary) → add/edit form |
| **Create templates** | **Settings-only** (minimal Phase A) |
| **From existing transaction** | **Out of scope Phase A** |
| **Posted occurrences** | Appear in normal Global / account ledger lists — **not** only in Settings |
| **Catch-up** | Modal only — **not** an Intelligence tile |

When implementing Settings root: insert **Intelligence** group after **Masters**, before **Coming soon**. SMS Helper tile can sit in the same group as muted/Phase B or ship later per ticket 14.

### Other

- **Library-first (§5.8 / §19.1 / §28.0):** schedule math via **`date-fns`** in `domain/recurring` / `domain/dates`. Reuse **DateField**, amount calculator, and **ledger day-section list** / Option E cards from Global Transactions / Excel preview.
- Patterns §13.2; types §13.3; start required; end optional §13.4.
- Catch-up §13.5: scheduled dates; cap 24; **full-screen modal list**; optional post-session notice.
- Edit rules §13.6 for rows already in the ledger.
- Occurrences: `status=recurring`, `recurring_template_id`, T-ids, balances.
- Domain: `domain/recurring`; storage via same txn path as manual where possible.
- Excel does not create templates (§13.7).

## Testing Decisions

- Candidate dates; monthly 31→Feb last day; cap 24 candidates; **no write without Accept/Edit-Save**.
- Single candidate still opens the **same list modal** (one row).
- Cancel advances past due; Close defers without advancing.
- Freemium: Accept blocked when remaining &lt; 1 (full with ticket 12).
- Pure domain tests with fixed “today” for candidate list only.

## What to build (demoable)

**Settings → Intelligence → Recurring** template CRUD + pause/stop + catch-up **full-screen modal** (Global list chrome, Accept/Edit/Cancel, Accept all/Cancel all) + instance/template edit rules for ledger rows. Amount calculator + category-specific sub rules as manual txs.

## Acceptance criteria

- [ ] **Settings → Intelligence → Recurring** is the only Phase A path to create/edit/pause/stop templates
- [ ] Intelligence group uses purple accent; sits after Masters, before Coming soon
- [ ] Patterns: daily; weekly once; weekly multi; monthly once (missing day → last day); annually once
- [ ] Income, expense, transfer templates
- [ ] Start required; end optional
- [ ] Catch-up candidates use scheduled dates + cap 24 per template per open
- [ ] **No silent posts**
- [ ] **One full-screen modal** lists all candidates (works for 1 and for many)
- [ ] List chrome matches **Global Transactions** (day sections, Option E; virtualized)
- [ ] Per-row Accept / Edit / Cancel as specified
- [ ] Optional Accept all / Cancel all
- [ ] Close defers unresolved candidates (no write; re-offer next open)
- [ ] Cancel does not re-prompt that due next open
- [ ] Optional summary notice after accepted creates in the session
- [ ] Instance edit vs template future-only rules (ledger rows)
- [ ] Pause/stop without deleting history
- [ ] Posted occurrences appear in normal ledger lists (not Settings-only)
- [ ] Posts get status recurring + template id + T-ids + balance recalc
- [ ] Freemium: Accept/Save blocked when over limit (stub or full with ticket 12)
- [ ] Amount entry uses shared calculator path from **05**
- [ ] Subcategory (if used) stays category-specific on template form

## Out of Scope

AI scheduling, Excel template generation for recurring, multi-device catch-up races (one device v1), silent auto-post, permanent Settings tile for catch-up review, one-at-a-time Alert queue, **“Make recurring” / create template from existing transaction** (Phase A).

## Further Notes

Catch-up **candidate scan** on app open after storage ready; present modal only when candidates.length &gt; 0. Online after 11: §7.2.1 write path on Accept/Edit-Save.
