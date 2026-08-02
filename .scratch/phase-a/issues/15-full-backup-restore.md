# 15 — Full app backup + restore

**PRD:** A8 · §14 (Excel safety net), Settings IA §12.10 / §28.7 · offline data ownership  
**Attachments product:** `PRD/PRD-attachments.md` v1.3 (metadata-in-`.embackup` owned **here**; file-byte zip owned by epic **16** / **A06**)  
**UI chrome:** `docs/UI.md`  
**Blocked by:** 09 — Excel template + import wizard + full export (share sheet, summary counts, Backup & Restore hub pattern)  
**Soft-blocked by (attachments metadata):** none — **A01** shipped (`SCHEMA_VERSION` 16 / `transaction_attachments`); older backups without attachment key still restore with zero rows  
**Status:** ready-for-agent → **implemented** (2026-08-02)  
**Canonical:** Grilling sessions + blueprint (Aug 2026) + attachments follow-up grill (wipe timing, tips, count+size, filename); attachments product `PRD/PRD-attachments.md`; supersedes ticket 09 “Full backup — later placeholder”

## Problem Statement

Users keep all financial data on the device (Offline mode). Excel export covers **transactions only**; masters, display formats, recurring templates, and SMS keyword rules are not in that file. When switching phones, reinstalling, or recovering from a mistake, users need an Android-style **one-file full backup** and **full restore** — not a partial export and not a merge. Settings already shows a muted **Full backup** tile; users expect it to work like the Excel hub next to it.

When **transaction file attachments** exist, users also need the **ledger side** of those attachments (which files were linked to which transactions) to survive a full data restore — without stuffing multi‑MB photos into the `.embackup` JSON. File bytes use a **separate attachments zip** (Attachments card on Backup & Restore). After a data-only restore, attachment slots must still show, with an honest **file not found** state until the zip is restored.

## Solution

Ship **Settings → Data → Backup & Restore → Full backup** as an active hub (same chrome as Excel) with **Create backup** and **Restore from backup**.

- **Create backup:** summary tables (master counts + Income / Expense / Transfer transaction counts + **attachments count and total size**) → **Create & share** → system share sheet with a fixed-name `.embackup` file. Soft tip when attachment count &gt; 0 (bytes need the separate zip); share is **not** blocked.
- **Restore from backup:** document picker → read file → preview **backup contents only** (same table shapes) + clear full-replace warning → confirm → **atomic** SQLite wipe-and-import → **then** clear on-disk `attachments/` folder → success screen (same summary + soft tip if count &gt; 0; tip only — no button / no auto-open) → **Done** → Home with data refreshed.

Restore is **full replace** (no merge) — product data **and** local attachment **files**. No password on the file (warning + confirm only). **Forward-only** version compatibility: older backup on newer app is allowed (migrate on import); newer backup on older app is blocked with “update the app” copy.

Excel remains the transactions-only path; full backup is the everything-except-exclusions path below.

### Two-file recovery story (attachments)

| Artifact | Owner | Contains | Does not contain |
|----------|--------|----------|------------------|
| **`.embackup`** | **This ticket (15)** | Attachment **metadata rows** (UUID, transaction id, original filename, content type, byte size, storage key string, timestamps, user id) + all other full-backup tables | File **bytes** / binary blobs |
| **Attachments `.zip`** | Epic **16** / **A06** | File bytes + internal `manifest.json` keyed by attachment UUID | Ledger / masters / prefs |

**User journey after wipe/new phone:**

1. Restore **`.embackup`** (this ticket) → money + masters + **attachment records** return; strip shows placeholders (**missing** bytes).  
2. Restore **attachments zip** (A06) → bytes rematch by UUID → previews work again.  
3. Zip alone with no matching records → **reject all** (A06 / domain).  
4. Data restore alone → never invent fake files; UI text points users to Settings → Backup & Restore → **Attachments** if they have a zip.

**Hub IA (coexistence):** Backup & Restore has a **Data** card (Excel · Full backup) and, when A06 ships, an **Attachments** card (Backup / Restore / All attachments). Full backup hub stays under **Full backup** only — do not fold zip UI into this ticket.

## User Stories

1. As a user, I want the **Full backup** tile in Backup & Restore to be active (not “Later”), so that I can open the full-backup hub.
2. As a user, I want a **Full backup hub** with **Create backup** and **Restore from backup** rows, so that the flow matches the Excel hub beside it.
3. As a user, I want **Create backup** to show a **summary screen first**, so that I see what will leave the device before sharing.
4. As a user, I want the create summary to include a **masters table** (accounts, categories, subcategories, payees, payment modes, tags, cashback rates, recurring templates) with counts, so that I trust the backup scope.
5. As a user, I want the create summary to include a **transactions table** with **Income / Expense / Transfer** counts and a **total**, so that volume matches how Excel export summarizes the ledger.
6. As a user, I want **Create & share** on the summary screen to build the backup and open the **system share sheet**, so that I can save to Drive / Files / WhatsApp like Excel export.
7. As a user, I want a **fixed backup file name** with a **date + time** stamp (`ExpenseManager-backup-YYYY-MM-DD_HH-MM.embackup`, local 24h like Excel export), so that same-day backups do not overwrite each other.
8. As a user, I want the backup file to include **all transactions** (with tags, SMS body on saved SMS rows, recurring links, excel_import / sms / manual / recurring statuses), so that the ledger is complete.
9. As a user, I want the backup to include **all masters** (account types, accounts, master scope settings, categories, subcategories, payment modes, tags, payees, cashback rates), so that names and structure restore correctly.
10. As a user, I want the backup to include **user preferences** (currency, FY start, date/amount/time display formats, home period type/custom range/anchor, master scope mode), so that the app looks and behaves like before.
11. As a user, I want the backup to include **recurring templates** (including skip dates), so that scheduled money rules return after restore.
12. As a user, I want the backup to include **SMS keyword settings** (global expense/income/skip keywords and per-account “must contain” rules), so that SMS Helper filters are not retyped.
13. As a user, I want the backup to preserve **display transaction id sequencing** (`next_display_txn_seq` or equivalent post-restore fix), so that new `T-######` ids never collide with restored rows.
14. As a user, I want **Restore from backup** to use the **system document picker**, so that I can pick a file from Drive / Files.
15. As a user, I want restore to **parse and validate the file before any wipe**, so that a bad or too-new file cannot destroy live data.
16. As a user, I want a restore **preview** showing **backup contents only** (masters table + I/E/T table), so that I know what I am about to apply.
17. As a user, I want the restore preview to state clearly that restore will **replace all data currently on this device**, so that full replace is never ambiguous.
18. As a user, I want a **confirm step** after preview (no password), so that accidental restore is unlikely.
19. As a user, I want restore to be **all-or-nothing**, so that a failed import leaves my existing data unchanged.
20. As a user, I want restore to **wipe all local product data** then import the backup in one transaction, so that the result matches the backup file exactly (full replace, no merge).
21. As a user, I want a **success screen** after restore with the same summary tables, so that I can verify what was applied.
22. As a user, I want **Done** on success to return me to **Home** with lists and balances reflecting restored data, so that I can continue working immediately.
23. As a user, I want restoring a backup from an **older app version** on a **newer app** to work (with migration), so that upgrades do not strand my safety file.
24. As a user, I want restoring a backup from a **newer app** on an **older app** to be **blocked** with clear copy to update the app, so that I do not corrupt data.
25. As a user, I want a **corrupt or unrecognized file** to show a clear error with **no wipe**, so that I can pick a different file.
26. As a user, I want **PIN not restored** from backup, so that I set a fresh PIN after migrate (security and simplicity).
27. As a user, I want **freemium create counter not restored** from backup; after restore it should reflect restored reality (e.g. derived from transaction row count when limits ship), so that free tier is not reset to zero creates on top of a full ledger.
28. As a user, I want **device session** omitted from backup, so that session state stays device-local.
29. As a user, I want **SMS Cancel/Added fingerprint memory** omitted from backup, so that cancelled SMS may reappear until I use the app again (Full Rescan path remains available).
30. As a user, I want **SMS last sync watermark** omitted from backup, so that the first foreground after restore runs a fresh catch-up with my restored keyword rules.
31. As a user, I want **Excel import/export** to keep working unchanged, so that transactions-only backup remains available alongside full backup.
32. As a user, I want offline copy on the hub to mention periodic backup, so that I remember to export before risky operations.
33. As a developer, I want a **single import/export module seam** for full backup (validate → summarize → commit restore; load → summarize → serialize), so that UI stays thin and tests hit one boundary like Excel.
34. As a developer, I want the backup format to reserve a **format version** header (and optional future `encrypted` flag), so that encryption can ship later without breaking v1 files.

### Attachments (full data backup) — user stories

35. As a user with attachments, I want `.embackup` to include **attachment records** (which files belong to which transactions), so that after restore I still see attachment slots on those transactions.
36. As a user, I want `.embackup` to **exclude file bytes**, so that the data backup stays a manageable JSON file and photos are not duplicated inside it.
37. As a user restoring only `.embackup`, I want attachment strips to show **missing / file not found** placeholders (not silent omission), so that I know evidence is expected but bytes are absent.
38. As a user on create/restore summary, I want to **always** see an **Attachments** line with **record count + total size** (e.g. `12 · 48.2 MB`, or `0 · 0 B` when empty), so that metadata scope and zip size are visible without embedding bytes.
39. As a user, I want a **soft tip only** (not a blocking confirm, not a deep-link button) when attachment count &gt; 0 on create, restore preview, and restore success — reminding me that **receipts/files need the separate Attachments zip** — so that two-file recovery is honest without friction.
40. As a user, I want a successful full restore to wipe prior attachment **records** and then clear the on-disk **attachments folder**, so that full replace is honest and leftover files cannot falsely show as present.
41. As a user, I want the attachments folder wiped **only after** the SQLite restore commits successfully, so that a failed restore leaves my previous files intact with my previous data.
42. As a developer, I want attachment table rows in `FullBackupFileV1.tables` with stable UUIDs preserved, so that a later attachments zip rematch works.
43. As a developer, I want backups from apps **before** the attachments table to restore cleanly (empty/omitted attachments key), so that forward compatibility holds.

## Implementation Decisions

### Settings IA & navigation (owner lock)

- Path unchanged: **Settings → Data → Backup & Restore → Full backup** → hub.
- Remove muted **Later** state; hub mirrors Excel hub layout (two primary rows + soft offline tip).
- Stack routes under settings for: hub, create summary (+ share action), restore preview (+ confirm), restore success — same navigation patterns as Excel import/export screens.
- Reuse **SettingsList** / Data (blue) accent and **Screen** + footer button patterns from Excel export summary (`docs/UI.md`).
- Do **not** implement the Attachments card / zip flows here — those are **A06** (same Backup & Restore parent screen may already show the Attachments group when A06 has shipped).

### Backup scope — included tables / fields

**Include** (full row export for product tables, respecting FK order on restore):

| Domain | Tables / fields |
|--------|-----------------|
| Profile prefs | `user_profile` except exclusions below |
| Masters | `account_types`, `accounts`, `master_scope_settings`, `categories`, `subcategories`, `payment_modes`, `tags`, `payees`, `cashback_rates` |
| Ledger | `transactions`, `transaction_tags` |
| Recurring | `recurring_templates` |
| SMS config | `sms_helper_settings`, `sms_account_keywords` |
| **Attachments (metadata)** | Attachment table rows when schema exists (see below) — **records only** |

**Exclude** (omit or reset on restore):

| Item | Restore behaviour |
|------|-------------------|
| `user_profile.pin_hash` | `NULL` — user sets PIN again |
| `user_profile.lifetime_creates_used` | Recalculate (e.g. `COUNT(transactions)` for user when ticket 12 wires limits; until then harmless) |
| `device_session` | Empty — do not export |
| `sms_fingerprint_state` | Empty — do not export |
| `sms_sync_state.last_sms_sync_at` | `NULL` on restore (row may exist with null watermark) |
| `schema_migrations` | Rebuilt by normal app migration path after restore |
| **Attachment file bytes** | **Never** embed in `.embackup`; do not copy binary into JSON |
| **On-disk attachment files** | Not part of `.embackup`; after **successful** SQLite restore commit, **always delete** the app `attachments/` directory contents so every restored record is **missing** until zip restore |

**Must preserve:** `next_display_txn_seq` from backup **or** set to `max(parsed display id sequence) + 1` after import so new ids never reuse restored `T-######`.

### Attachment metadata rows (owner lock — this ticket)

When the attachments store from epic **16** / **A01** exists, each exported row includes at least:

| Field | Role |
|-------|------|
| `id` | Stable attachment **UUID** (must round-trip unchanged — zip rematch key) |
| `user_id` | Same as other local tables |
| `transaction_id` | FK to restored transaction |
| `original_filename` | Display / extension sort |
| `content_type` | MIME / kind hints |
| `byte_size` | Declared size (metadata; bytes may be missing after restore) |
| `storage_key` | Relative path key as stored in DB (bytes may be absent on disk after restore) |
| `created_at` (and updated if present) | Timestamps |

**After restore:**

- Insert attachment rows in FK-safe order **after** transactions.
- Do **not** create empty placeholder files on disk.
- UI (A05) treats absent bytes as **missing** → broken placeholder + File not found text (restore zip from Settings → Attachments).
- **Owner lock (grill):** after SQLite restore **commits successfully**, **always** clear the on-disk attachments directory. Do **not** clear files before/during a failed restore — leave prior files intact with the rolled-back DB.
- Full replace means: product tables replaced **and** attachment **files** deleted (bytes return only via A06 zip).

**Summary counts (owner lock — grill):**

- Always show an **Attachments** summary line: **record count + total size** (sum of `byte_size` from metadata; e.g. `12 · 48.2 MB`).
- When empty: still show **`0 · 0 B`** (do not hide the row).
- Include `attachments: number` and `attachmentsBytes: number` (or equivalent) in `counts` for honesty tests.

**Create/restore tip copy (owner lock — grill):**

- Soft amber tip **only when count &gt; 0** (create summary, restore preview, restore success).
- Copy: file contents are **not** in this backup — use **Backup attachments** / **Restore attachments** (Attachments card) for the zip.
- **Do not** block Create & share; **do not** add a navigation button; **do not** auto-open Attachments restore after success.

### Backup file format (v1)

- Extension: **`.embackup`**
- Payload: **JSON** (UTF-8), not raw SQLite copy — validates, diffs in tests, forward migration.
- Top-level shape (decision-rich; trim in implementation):

```typescript
type FullBackupFileV1 = {
  formatVersion: 1;
  schemaVersion: number; // SCHEMA_VERSION at export time
  exportedAt: string; // ISO-8601
  counts: {
    masters: {
      accounts: number;
      accountTypes: number;
      categories: number;
      subcategories: number;
      payees: number;
      paymentModes: number;
      tags: number;
      cashbackRates: number;
      recurringTemplates: number;
    };
    transactions: {
      income: number;
      expense: number;
      transfer: number;
      total: number;
    };
    /**
     * Always present when schema has attachments (0 when empty).
     * Size is sum of metadata byte_size — not embedded file bytes.
     */
    attachments: number;
    attachmentsBytes: number;
  };
  tables: {
    // keyed by Phase A product table names; omitted keys = empty on restore
    user_profile: UserProfileRow[];
    account_types: AccountTypeRow[];
    // ... all included tables
    // transaction_attachments when present — metadata rows only, never byte payloads
  };
};
```

- **No encryption in v1** (`formatVersion: 1` plain JSON). Header reserved for future `encrypted: true` without breaking readers.
- Filename stamp (**owner lock — grill**): `ExpenseManager-backup-YYYY-MM-DD_HH-MM.embackup` — local **24h** date **+** time, same spirit as Excel (`all_transactions_export_YYYY-MM-DD_HH-MM.xlsx`).
- Older backups without an attachments key: restore with **zero** attachment rows and show **0 · 0 B** (valid).

### Version compatibility (owner lock)

- **Forward only:** `backup.schemaVersion <= app.SCHEMA_VERSION` → allow restore + run normal post-import migration if needed.
- `backup.schemaVersion > app.SCHEMA_VERSION` → fail validation before wipe; user-facing “backup requires a newer app”.
- Unknown `formatVersion` → fail before wipe.

### Restore pipeline (owner lock)

1. Pick file → read UTF-8 → parse JSON → validate `formatVersion`, `schemaVersion`, required keys, table shapes (Zod at boundary).
2. Build preview from **`counts` in file** (recompute from `tables` in tests to ensure honesty; UI may trust stored counts after validate) — include attachment count **and** total bytes.
3. Show masters + I/E/T tables + **Attachments** line (always; `0 · 0 B` when empty) + full-replace warning + soft tip when count &gt; 0; **no password**.
4. On confirm: **single SQLite transaction** — delete product data in safe FK order (include attachment rows) → insert all rows from backup → apply exclusions (null PIN, null SMS sync, empty fingerprint table) → fix `next_display_txn_seq` if needed → recalc freemium used → **commit**. **Do not** write attachment file bytes from `.embackup` (there are none). **Do not** delete on-disk files inside this transaction yet.
5. On any SQLite error: **rollback** — device DB **and** on-disk attachment files **unchanged**.
6. **Only after successful commit:** clear the app `attachments/` directory (idempotent). Restored records are now **missing** until A06 zip restore.
7. Success screen → soft tip if attachment count &gt; 0 (text only) → **Done** navigates Home; trigger existing data refresh paths (same class as post–Excel import).

### Module seam (owner lock — **one primary test boundary**)

New package **`importExport/fullBackup`** (parallel to `importExport/excel`), public surface:

| Export | Role |
|--------|------|
| `buildBackupSummary(db, userId)` | Load counts for create summary UI (masters, I/E/T, attachments count + bytes) |
| `serializeBackup(db, userId)` | Build `FullBackupFileV1` + counts (attachment **metadata** only) |
| `parseBackupFile(raw: string)` | Parse + Zod validate; return typed file or structured errors |
| `buildBackupSummaryFromFile(file)` | Preview counts for restore (from validated file; count + bytes) |
| `validateBackupForRestore(file, appSchemaVersion)` | Forward-only version gate |
| `commitRestore(db, userId, file)` | Atomic full replace (metadata rows; no byte hydrate) |
| `clearAttachmentFilesAfterRestore()` | Wipe on-disk `attachments/` **after** successful commit only |
| `buildBackupFileName(at?: Date)` | `ExpenseManager-backup-YYYY-MM-DD_HH-MM.embackup` |

UI screens call only this module + file I/O helpers (document picker, cache uri, sharing) — **no business rules in screens**.

Reuse **pure count aggregation** patterns from Excel export (`emptyTypeCounts` / I-E-T bump logic) for transaction summary; masters counts are simple `COUNT(*)` per table filtered by `user_id`.

**Do not** call `importExport/attachments` zip packers from this module — keep seams separate (fullBackup vs attachments zip).

### UI summary tables (owner lock)

**Masters table rows:** Accounts, Account types, Categories, Subcategories, Payees, Payment modes, Tags, Cashback rates, Recurring templates.

**Transactions table rows:** Income, Expense, Transfer, **Total** (same tones/labels as Excel export grand grid where practical).

**Attachments (owner lock — grill):** always show one summary line — **count + total size** (e.g. `12 · 48.2 MB` or `0 · 0 B`). Size is from metadata `byte_size` sums; bytes are not in `.embackup`.

Restore preview adds prominent copy: **“This will replace all data on this device.”**  
Soft tip when count &gt; 0 (create, restore preview, restore success): file contents are **not** included — use Backup & Restore → **Attachments** for the zip. Tip text only — no button, no auto-navigate.

### Freemium & ticket 12

- On restore, set `lifetime_creates_used` from restored transaction count (or ticket-12 policy when shipped) — **never** copy from backup.
- Until ticket 12, behaviour is stub-unlimited; field still set honestly for forward compatibility.

### Excel relationship

- Do not remove or fold Excel into full backup.
- Full backup is superset for offline disaster recovery; Excel remains CA-friendly transactions interchange.

### Attachments zip relationship (not built in this ticket)

Canonical zip behaviour: `PRD/PRD-attachments.md` + `.scratch/attachments/issues/06-attachments-zip-backup-restore.md`.

This ticket only guarantees:

- UUIDs and FK metadata round-trip in `.embackup`
- Post-restore missing-byte honesty via **post-commit** attachments-dir clear
- Soft tip when count &gt; 0 (create / preview / success) — no button / no auto-open
- Summary always shows attachments **count + bytes** (`0 · 0 B` when empty)
- No byte payloads in JSON

## Testing Decisions

**What makes a good test:** assert **external behaviour** at the `importExport/fullBackup` seam — round-trip integrity, version gates, atomic failure, exclusion rules, **attachment metadata without bytes** — not screen implementation details.

**Modules tested:**

| Layer | Focus |
|-------|--------|
| `importExport/fullBackup` (primary) | `serializeBackup` → `parseBackupFile` → `commitRestore` round-trip on in-memory / test SQLite DB with representative fixtures |
| Pure helpers | `buildBackupSummaryFromFile`, `validateBackupForRestore`, `buildBackupFileName` |
| Storage integration | `commitRestore` leaves DB matching export; rollback on mid-insert failure; `next_display_txn_seq` correctness after restore |
| Attachments | Round-trip attachment **rows** with stable UUIDs; serialized JSON has **no** file byte fields; after successful restore, on-disk dir cleared → bytes **missing**; failed restore leaves prior files; backup without attachments key restores empty attachments; summary count+bytes honesty |

**Prior art:** `importExport/excel/__tests__` (validate/commit all-or-nothing), `storage/local/__tests__/schema.test.ts`, Excel export count tests in `exportCounts` / `commitImport.test.ts`; later `domain/attachments` missing-state tests (A05).

**Minimum scenarios:**

- Round-trip: seed DB with masters + mixed I/E/T + recurring + SMS keywords → export → wipe → restore → row counts and key fields match.
- Forward version: backup `schemaVersion` < app → succeeds.
- Newer version: backup `schemaVersion` > app → fails before wipe.
- Corrupt JSON / wrong `formatVersion` → fails before wipe.
- Exclusions: restored DB has `pin_hash` null, no `sms_fingerprint_state` rows, `last_sms_sync_at` null.
- Atomicity: simulate failure mid-restore → prior data still present.
- Counts in file match recomputed counts from `tables` (export honesty).
- **Attachments:** seed transactions + attachment metadata (+ real files on disk) → export → assert JSON has rows / UUIDs / counts+bytes / **no** embedded binaries → successful restore → rows present, **attachments dir cleared**, files **missing** → (optional integration) A06 zip rematch restores bytes.
- **Attachments rollback:** files on disk + failed mid-restore → prior DB **and** prior files still present.
- **Pre-attachments backup:** file without attachments table key → restore succeeds with zero attachment rows / `0 · 0 B` summary.

## What to build

End-to-end **full app backup and restore** from Settings: active Full backup hub, create summary + share, restore picker + preview + confirm + atomic full replace + success → Home. One `.embackup` file containing all agreed data **including attachment metadata when available**; **excluding** attachment file bytes; Excel path unchanged; Attachments zip remains a separate product path (A06).

## Acceptance criteria

- [ ] **Full backup** tile is active and opens a hub with **Create backup** and **Restore from backup** (Excel hub parity).
- [ ] **Create backup** shows masters + I/E/T summary tables and **always** an Attachments line (**count + total size**, including `0 · 0 B`), then **Create & share** produces `.embackup` via system share sheet with name `ExpenseManager-backup-YYYY-MM-DD_HH-MM.embackup`.
- [ ] Backup file contains all included domains (transactions, masters, preferences, recurring, SMS keywords, display id sequence, **attachment metadata rows**) and omits excluded domains (PIN, freemium counter value, device session, SMS fingerprints, SMS last sync, **attachment file bytes**).
- [ ] When attachment count &gt; 0, create / restore preview / restore success show a **soft tip only** (no block, no button, no auto-open) that **file bytes** need the separate Attachments zip.
- [ ] **Restore** validates file before wipe; preview shows backup-only masters + I/E/T + Attachments count/size + full-replace warning; confirm performs atomic SQLite full replace.
- [ ] After **successful** restore with attachment metadata: records exist; on-disk `attachments/` cleared → **missing** presentation (coordinate with A05 UI); UUIDs unchanged for later zip rematch.
- [ ] Failed restore leaves prior DB **and** prior on-disk attachment files unchanged.
- [ ] Backup from app **without** attachments table restores cleanly (no attachment rows; summary `0 · 0 B`).
- [ ] Restore success screen shows summary; **Done** navigates to Home with restored data visible.
- [ ] Forward-only version rules enforced; corrupt/too-new files never wipe device.
- [ ] `importExport/fullBackup` seam tested with round-trip, version gate, exclusions, attachment metadata-without-bytes, post-commit file wipe, rollback-preserves-files, and rollback scenarios.
- [ ] Excel import/export unchanged.
- [ ] Does **not** implement Attachments card / zip pack-unpack (A06).
- [ ] UI matches `docs/UI.md`; clean-maintainable-code; update `docs/IMPLEMENTATION.md` when shipped.

## Blocked by

- 09 — Excel template + import wizard + full export (share sheet, summary counts, Backup & Restore hub pattern).
- Soft: none for attachments schema — **A01** done (`SCHEMA_VERSION` 16).

## Out of Scope

- Password or encryption on backup file (optional encryption deferred; format header may reserve flag).
- Merge restore (partial or additive import).
- SMS Cancel/Added fingerprint memory in backup.
- Cloud auto-backup / scheduled backup.
- iOS SMS or non-Android backup paths.
- Replacing Excel as the transactions-only interchange format.
- Plaintext password gate (rejected in grilling — warning + confirm only).
- **Attachments `.zip` export/import UI and pack logic** (epic **16** / **A06**).
- Embedding file bytes or base64 blobs in `.embackup`.
- Auto-opening Restore attachments after full restore; deep-link / button from tip (text tip only).
- Blocking Create & share until user also builds the attachments zip.

## Further Notes

- Grilling decisions (Aug 2026) + attachments follow-up grill are canonical for this ticket; supersedes ticket 09 placeholder copy.
- **Attachments grill locks:** wipe on-disk folder after successful SQLite commit only; soft tip when count &gt; 0; always show count + size (`0 · 0 B` when empty); filename date+time stamp.
- Offline tip on hub: keep periodic backup reminder; full backup is the “everything” **data** safety net; Excel remains transactions-only; attachments zip is the **bytes** safety net.
- When ticket **12** (freemium limits) ships, restore must already set `lifetime_creates_used` honestly — do not re-open backup format for that.
- Post-ship doc touch: `docs/IMPLEMENTATION.md` §5.4 / §9 item 18 (remove “placeholder only”); document attachment metadata vs zip split.
- Product detail for zip / missing UI / All attachments: **`PRD/PRD-attachments.md`**; implement zip in **A06**, missing UI in **A05**, store in **A01** (done).
