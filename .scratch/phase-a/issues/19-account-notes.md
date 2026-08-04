# 19 — Account notes (per-account pad + attachments)

**Prototype:** `prototype/account-notes/` (throwaway HTML; UI pick **B** + sticky-note entry icons)  
**UI chrome:** `docs/UI.md` (as-built) · match transaction form footer / attachment strip patterns  
**Status:** implemented (on main)  
**Coding standard:** `/clean-maintainable-code` · library-first · DRY with transaction attachments & FormFooter  
**Blocked by:** ticket **16** attachments (shipped) · Settings Accounts manage · account months hub  

**Test seams (confirmed):**

1. **Primary (new):** `domain/accountNotes` — presence, save eligibility, icon variant, draft/dirty fingerprint  
2. **Reuse:** `domain/attachments` — same limits / freemium mutate policy / preview / zip match (generalize parent wording where needed; no parallel policy module)  
3. **Storage:** thin integration tests for load/save/delete + cascade with account (not a second domain brain)

---

## Problem Statement

Users keep free-form account facts (IFSC, passwords hints, reconcile rituals, branch details) in their head or outside the app. Transaction remarks are per-line and searchable; there is no durable **per-account** notepad with optional files, reachable from account management and the ledger months hub.

## Solution

Ship **one notes pad per account**: plain multiline text plus attachments (same rules as transaction attachments). Entry from **Settings → Accounts** cards and the **months hub** account-name row. Empty → editor; saved content → read view then edit. Cancel · Delete · Save and unsaved-edit warnings match transactions. Notes are in backup/restore and All attachments; **never** in transaction search.

## User Stories

1. As a user, I want a free-text notes pad on each account, so that I can store account-specific reminders in one place.
2. As a user, I want optional file attachments on that pad, so that I can keep passbook photos or PDFs with the account.
3. As a user, I want the same attachment limits and paid add/remove rules as transactions, so that policy stays consistent.
4. As a user, I want to open notes from Settings → Accounts on the account card, so that I can edit notes while managing accounts.
5. As a user, I want to open the same notes from the account months hub, so that I do not leave the ledger flow to find them.
6. As a user, I want a circular header-style notes control (not a new visual language), so that it matches SMS / Add / Search rings.
7. As a user, I want an outline sticky-note icon when the pad is empty, so that I can see I can still open notes.
8. As a user, I want a filled sticky-note icon when notes exist, so that I can spot accounts that already have content.
9. As a user, I do not want a notes control on Home account cards, so that Home stays a money overview.
10. As a user, I want opening an empty pad to go straight to the editor, so that I am not stuck on a useless empty read screen.
11. As a user, I want opening a pad with content to show a read-only view first, so that I can scan without accidental edits.
12. As a user, I want an edit icon on the read view, so that I can switch to editing deliberately.
13. As a user, I want the read/edit notes screens to feel like a notepad (text dominates; attachments docked), so that writing is primary.
14. As a user, I want Cancel · Delete · Save on the editor, so that chrome matches other forms.
15. As a user, I want Cancel/back with unsaved text or attachment changes to warn me, so that I do not lose work.
16. As a user, I want Save to persist text and attachments then leave the notes flow, so that behavior matches transaction Save.
17. As a user, I want Save disabled or rejected when there is no trimmed text and no attachments, so that empty pads are not “saved blanks.”
18. As a user, I want Delete (with confirm) to wipe text and note attachments and leave, so that clearing an account pad is one action.
19. As a user, I want Delete hidden when nothing is saved yet, so that the footer stays honest.
20. As a user, I want to attach via camera / gallery / files like transactions, so that I reuse muscle memory.
21. As a user, I want to view, share, and open note attachments on free tier, so that paid gate only blocks mutate.
22. As a user, I want note attachment files included in the attachments zip backup/restore story, so that files survive device moves.
23. As a user, I want note text included in normal DB / full backup restore, so that notes are not orphaned after restore.
24. As a user, I want note attachments listed on Settings → All attachments, labeled by account name (not T-id), so that files are discoverable.
25. As a user, I never want account notes to appear in transaction search, so that search stays transaction-only.
26. As a user, I want deleting an account to remove its notes and note attachments, so that no orphan data remains.
27. As a user, I want plain text only (no markdown editor), so that the pad stays simple and reliable.
28. As a user, I want one pad shared whether I opened from Settings or the months hub, so that I never maintain two copies.
29. As a user, I want failed saves to show an error and not claim success, so that honesty matches the rest of the app.
30. As a user, I want draft attachment temps discarded on Cancel after warning, so that disk does not fill with abandoned files.
31. As a developer agent, I want a pure `domain/accountNotes` seam for presence and save rules, so that UI stays dumb.
32. As a developer agent, I want attachment policy to stay in `domain/attachments`, so that freemium and limits are not forked.

## Implementation Decisions

### Product / UX (locked from grill + prototype)

- **Scope:** exactly one notes document per account (not per month).
- **Entry:** Settings → Accounts manage cards only (not Home). Months hub: sticky-note ring on the **account-name line**, right end, above balance.
- **Icon:** `MaterialCommunityIcons` `note-outline` (empty) / `note` (has notes), inside the same circular ring chrome as `HeaderIconButton`. Ionicons has no sticky-note pair; MCI already used in-app.
- **Card trail order (Settings):** notes ring → chevron → reorder handle (when present).
- **Navigation:** dedicated notes routes (read + edit). Empty content → land on edit. Non-empty → land on read; edit via header edit icon.
- **Notes UI structure (prototype B):** full-bleed notepad text surface; attachments as a dock / strip above the form footer — not Settings-style section cards and not a pure transaction-detail clone.
- **Footer:** shared FormFooter Cancel (`warning`) · Delete (`danger`) · Save (`success`).
- **Dirty leave:** same unsaved-edits warning pattern as transaction edit.
- **Save:** requires trimmed text **or** ≥1 attachment; then navigate back.
- **Delete:** confirm → wipe text + all note attachments → leave; omit Delete when no saved content.
- **Search:** account notes must never appear in transaction search (permanent out of scope, not “later”).
- **Coding:** follow `/clean-maintainable-code` — reuse FormFooter, attachment prepare/strip/read, WarningDialog; no custom rich-text engine.

### Data model

- New **account notes** entity: one row per account (unique on account), nullable/empty body allowed only as transient editor state — persisted row exists when user successfully Saves with text and/or attachments; Delete removes the row (and files).
- New **note attachments** metadata table mirroring transaction attachment columns, FK to the account-note row (or account with 1:1 note), `ON DELETE CASCADE` with account/note.
- Bytes on device under the existing attachment storage layout; never cloud-synced.
- Prefer generalizing shared attachment validation messages to “per parent” / reuse the same numeric caps (5 files, 10 MB/file, 25 MB total) rather than inventing note-specific limits.
- Schema version bump; CREATE TABLE source of truth for new installs (same migration style as transaction_attachments).
- Full `.embackup` must include note rows + note attachment metadata; attachments zip must include note file bytes with UUID rematch (extend manifest parent kind if needed).
- Account delete cascades notes + note attachment rows + bytes cleanup (same honesty as txn attachments).

### Modules / interfaces (conceptual — no frozen paths)

- **`domain/accountNotes`:** pure helpers — `hasAccountNotesContent`, `canSaveAccountNotes`, `accountNotesIconName` (outline vs filled), draft fingerprint for dirty detection.
- **`domain/attachments`:** keep as the single policy seam; extend list/sort/aggregates/All-attachments labeling to support an account-note parent without a second freemium module.
- **Storage:** CRUD for note body; attach/detach note files reusing attachment file helpers; presence query for icon paint on manage list + hub.
- **UI:** notes ring control reusable on manage card trail and `AccountBalanceStack` name line; read screen; edit screen with notepad field + attachment form section + FormFooter.
- **All attachments index:** rows show account name (or “Account notes · {name}”) instead of transaction display id when parent is a note.
- **Paint / focus:** manage list and hub must refresh outline/filled after return from notes (focus reload or targeted invalidate — match existing list refresh patterns).

### Prototype capture

- Validated UI: **B** notepad + real entry chrome + sticky-note MCI pair — `prototype/account-notes/`.
- Fold into production components; do not ship the HTML prototype or switcher.

## Testing Decisions

- Test **external behavior** of pure helpers and storage contracts — not React tree internals.
- **`domain/accountNotes`:** empty vs has content (text whitespace, attachments-only); save eligibility; icon name mapping; dirty fingerprint changes when text or attachment draft set changes.
- **`domain/attachments`:** existing limit/freemium tests still pass; any generalized parent API keeps the same numeric caps; All-attachments sort still well-defined for note rows.
- **Storage integration:** save text+files; reload; delete wipe; account delete cascades; backup round-trip includes note text + metadata (follow full-backup / attachments test prior art).
- **Prior art:** `domain/attachments/__tests__`, `storage/local/__tests__/attachments.test.ts`, transaction edit dirty/discard patterns, FormFooter tests.
- **Phone smoke:** empty account → editor; save text; icon fills; reopen read → edit → dirty cancel warn; delete confirm clears; All attachments shows account label; transaction search unaffected.

## Out of Scope

- Per-month or multiple titled notes per account  
- Markdown / rich text / checklists  
- Notes entry on Home account cards  
- Account months **txn list** month page as a separate required entry (hub name-row is the ledger entry; month drill may reuse the same stack header if already sharing `AccountBalanceStack`, but product lock is Settings cards + months hub name row)  
- Including account notes in **transaction search** (never)  
- Cloud sync of note bytes  
- Separate “Account note attachments” settings screen  
- Changing transaction attachment product caps  

## Further Notes

- Grill locks (2026-08-04): one pad/account; Settings cards + hub entry; read→edit / empty→edit; Cancel·Delete·Save + dirty warn; plain text; attachment policy identical; backup yes; All attachments yes; search never; icon outline/filled sticky via MCI; UI structure B.
- Agent decision on seams (owner: “make decision for me”): primary `domain/accountNotes`, reuse `domain/attachments`, thin storage tests.
- After ship: update `docs/IMPLEMENTATION.md` and schema inventory; keep prototype on a throwaway branch or leave under `prototype/` marked throwaway as with attachments.
