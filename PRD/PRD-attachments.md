# PRD — Transaction Attachments

**Product:** Personal Expense / Finance Manager (working title)  
**Feature:** File / photo attachments on transactions  
**Document version:** 1.3  
**Status:** **Product-locked** (grill freeze Aug 2026 + UI refinements) — not yet implemented  
**Canonical parent:** `PRD/PRD.md` (master PRD)  
**Implementation ticket:** `.scratch/phase-a/issues/16-transaction-attachments.md`  
**Prototype:** `prototype/attachments/` (throwaway HTML; must match this PRD)  
**Related:** Full data backup (ticket **15** / `.scratch/phase-a/issues/15-full-backup-restore.md`); freemium (`domain/freemium`, ticket **12**); SMS body attachment is **text-only** and **out of scope** here (`PRD/PRD-sms.md`)

**Conflicts:** This document owns **file attachment** behaviour. Master PRD owns money rules, freemium **transaction row** create limits, transaction form validation, and Phase A schema inventory. SMS `sms_body` remains SMS-only and is **not** a generic file attachment.

---

## 0. Document policy

| Rule | Decision |
|------|----------|
| Status | Product-locked **v1.3**; implement only after owner kickoff |
| Parent PRD | Master `PRD/PRD.md` remains source for ledger, freemium create counting, form field rules |
| This file wins | Attachment UX, file limits, local-only storage, zip backup/restore, missing-file states, paid mutate gate |
| As-built | When shipped, keep `docs/IMPLEMENTATION.md` aligned in the same change |
| Coding standard | **Must** follow **Clean Maintainable Code** (§1 below) — libraries first, deep `domain/attachments` seam, thin UI |

---

## 1. Clean Maintainable Code (mandatory)

Implementation of this feature **must** follow the project’s `/clean-maintainable-code` skill. Non-negotiable:

| Rule | Application here |
|------|------------------|
| **Libraries first** | Do **not** invent custom image codecs, PDF engines, zip writers, MIME sniffers, or **custom pinch-zoom/pan math** when a maintained Expo-friendly library exists. Prefer battle-tested packages (e.g. image/document pickers already in stack, image manipulator for compress, zip library, Zod at boundaries, **image zoom viewer** built on existing Gesture Handler + Reanimated). PDF: use a maintained viewer **vanilla**; if none acceptable → open with system app (see §7). |
| **KISS / YAGNI** | Ship grilled v1 only: no cloud sync, no swipe gallery, no drag reorder, no account-level vault, no encryption on zip. |
| **Separation of concerns** | Product rules live in **`domain/attachments`**. Persistence in **`storage/local`**. Zip pack/unpack I/O thin beside domain (or tiny `importExport/attachments` that **calls** domain for match/reject). Screens stay thin. |
| **DRY** | One attachment strip/fullscreen/missing-state UI shared by form + detail + global index — do not fork three behaviours. |
| **Fail fast** | Reject oversize / over-count **before** persist; reject zip-only restore when no matching records; clear user-facing errors (no silent swallow). |
| **No god files** | Split pickers, compress, strip, fullscreen, zip export/import into focused modules. |
| **Do not break** | SMS body attachment, Excel, and full data backup flows stay intact; attachments never upload in Online mode. |

Agents implementing this PRD should re-read `/clean-maintainable-code` before coding.

---

## Problem Statement

Users need proof and reference material on a transaction — receipt photos, invoice PDFs, spreadsheets, Word docs, and occasional other files — without leaving the expense app. Today the ledger only supports optional **SMS text** on a row; there is no way to attach files. After phone wipe or reinstall, money data may restore from a full backup while file bytes do not, so users also need a clear missing-file state and a separate attachments zip backup/restore.

## Solution

Add **up to five device-local files per transaction**, with:

- One **Attach** entry (camera / gallery / files)
- Small strip previews for **images** (and PDF strip treatment per PDF decision tree); fullscreen open rules by type
- Image fullscreen: **pinch zoom + pan** via library; chrome **Share** always (if file present); **Delete** top-right only on **Add/Edit** when subscribed
- Always-on **image compression**; size caps (**10 MB**/file, **25 MB**/tx)
- **Paid** add/remove; free users keep view/share/open and zip recovery
- Files **never sync online**
- Full data backup stores **attachment metadata only** (owned by **ticket 15** / `.embackup` when that ships); separate **attachments `.zip`** (internal `manifest.json` + UUID-keyed files) rematches bytes — UI Format shows **`.zip` only**. A01–A07 implement the zip path + UI; **not** `.embackup` wiring.
- Backup & Restore hub: **Data** card (Excel, Full backup) + **Attachments** card (Backup / Restore / All attachments)
- **All attachments** page: top **count** + **total size** summary cards; **Sort dropdown** for name, **extension**, size, or transaction display id; no drag
- Missing file fullscreen: **text hint only** (restore from Settings if you have a backup) — no deep-link button

Primary test seam: **`domain/attachments`**.

---

## Glossary

| Term | Meaning |
|------|---------|
| **Attachment** | One file linked to exactly one **transaction**, identified by a stable **UUID** |
| **Attachment record** | DB metadata (uuid, transaction id, original filename, content type, size, relative storage key, timestamps) — **not** the file bytes |
| **File bytes** | On-device file content under app storage; **never** uploaded or included in Online sync |
| **Preview kind** | `image` \| `pdf` \| `other` — drives strip and fullscreen behaviour |
| **Missing file** | Record exists; bytes absent (typical after data-only restore) |
| **Temp attachment** | Picked on Add/Edit form but not yet committed; discarded if Save does not succeed |
| **Attachments zip** | One `.zip` archive the user backs up/restores. Internally contains `manifest.json` + files keyed by attachment UUID — **not** shown as a separate format in UI |
| **All attachments index** | Settings → Backup & Restore → **Attachments** card → All attachments; summary cards (count + total size); sort dropdown (name / extension / size / transaction display id) |
| **Filename extension** | Last segment after the final `.` in `original_filename`, lowercased. Example: `image.exe.jpg` → `jpg`. Filename with **no `.`** (e.g. `image`) → **no extension** → sorts **last** when sorting by extension. Also no extension: trailing `.` (`notes.`) or empty suffix |

---

## User Stories

1. As a subscribed user, I want to attach files to a transaction, so that receipts and invoices stay with the expense.
2. As a subscribed user, I want one **Attach** control that offers camera, gallery, and files, so that I am not hunting separate buttons.
3. As a subscribed user, I want to attach a photo from the camera, so that I can capture a paper receipt immediately.
4. As a subscribed user, I want to attach a photo from the gallery, so that I can use an existing receipt image.
5. As a subscribed user, I want to attach any file type the system picker returns, so that PDF, Excel, Word, and other docs work.
6. As a subscribed user, I want at most **5** attachments per transaction, so that the form stays usable.
7. As a subscribed user, I want each file capped at **10 MB**, so that huge dumps cannot be stored.
8. As a subscribed user, I want all attachments on one transaction capped at **25 MB** total, so that storage stays bounded.
9. As a subscribed user, I want a clear error when a pick exceeds size or count limits, so that I know why attach failed.
10. As a subscribed user, I want photos **always compressed** on attach, so that camera shots fit limits and save space.
11. As a subscribed user, I want non-image documents stored as-is (within size caps), so that invoices are not altered.
12. As a subscribed user, I want image thumbnails in a small strip on the form, so that I can see receipts at a glance.
13. As a subscribed user, I want tapping an image to open an in-app fullscreen preview with **pinch zoom** and **pan while zoomed** (library-powered), so that I can read fine receipt detail.
13a. As a subscribed user on Add/Edit fullscreen, I want a top-right **Delete** and a **Share** control, so that I can remove or export without leaving the preview.
13b. As a user on detail or All attachments fullscreen, I want **Share** but **not** Delete, so that browsing cannot wipe attachments.
14. As a subscribed user, I want PDF strip treatment and fullscreen per the PDF library decision tree (§7), so that invoices are usable.
15. As a subscribed user, I want non-previewable files to show icon + filename in the strip, so that I still know what is attached.
16. As a subscribed user, I want tapping a non-previewable file to open a fullscreen “Preview not available” screen, so that next actions are clear.
17. As a subscribed user, I want **Share** on that screen (system share sheet), so that I can save via Files / Downloads or send elsewhere.
18. As a subscribed user, I want **Open in default system app** on that screen, so that I can view with a capable app.
19. As a subscribed user, I want Attachments at the **end** of the transaction form, so that money fields stay above the fold.
20. As a subscribed user, I want a per-file **X** on Add and Edit, so that I can remove a wrong file before or after save.
21. As a subscribed user, I want temp picks discarded if I leave without saving, so that abandoned forms leave no orphan files.
22. As a subscribed user, I want attachment changes on Edit applied only when I Save, so that Cancel restores the previous set.
23. As a user viewing transaction detail, I want to see the same attachment strip, so that I can open files without editing.
24. As a user on detail, I want open / share / fullscreen but **not** remove, so that browsing cannot accidentally delete evidence.
25. As a user on the transactions list, I do **not** need a paperclip indicator in v1, so that the list stays simple.
26. As a user, I want deleting a transaction to **hard-delete** its attachment records and file bytes, so that storage stays clean.
27. As an Online or Offline user, I want attachment files to **never sync to the cloud**, so that receipts stay on this device only.
28. As a multi-device user, I accept that another device will not show file bytes even if transactions sync later, so that the local-only rule is honest.
29. As a free-tier user, I want Add/Remove locked with an upgrade prompt, so that attachments are a paid capability.
30. As a free-tier user who previously attached files while subscribed, I want to still view, open, and share them, so that downgrade does not hide my receipts.
31. As a free-tier user, I want Add/Remove blocked after downgrade until I resubscribe, so that mutate stays paid.
32. As any user, I want full **data** backup to include attachment **records** but not file bytes, so that the money backup stays manageable.
33. As any user restoring a full data backup, I want transactions to still show attachment slots, so that I know files were expected.
34. As any user with restored metadata but missing bytes, I want a broken placeholder per file, so that missing state is visible.
35. As any user tapping a missing file, I want fullscreen “File not found” with **text only** telling me that if I have an attachments backup I can restore it from Settings, so that recovery is clear without a navigation button.
36. As any user on a missing file screen, I want no Share / Open / Delete / deep-link buttons, so that I am not offered broken or extra actions.
37. As any user, I want a separate **Backup attachments** action that builds one **`.zip`** of all file bytes (manifest kept inside the zip), so that I can keep receipts safe.
38. As any user, I want a separate **Restore attachments** action that imports that zip, so that bytes rematch onto existing records by UUID.
39. As any user restoring the zip after data restore, I want files to reappear on the correct transactions automatically, so that placeholders clear.
40. As any user importing an attachments zip with **no** matching transactions/records, I want the import **rejected entirely**, so that orphan files are not dumped on the device.
41. As any user, I want zip entries matched by attachment **UUID** via `manifest.json`, so that restore is deterministic.
42. As a free-tier user, I want attachments zip export and import allowed, so that recovery is not paywalled.
43. As any user, I want an **Attachments** card on Backup & Restore (separate from Excel/Full backup), containing Backup / Restore / All attachments, so that file tools are easy to find.
44. As any user, I want **All attachments** from that card, so that I can browse every file in one place.
44a. As any user on All attachments, I want two summary cards at the top for **total count** and **total size**, so that I see storage at a glance.
45. As any user on that page, I want a **Sort dropdown** with name (A→Z / Z→A), **extension** (A→Z / Z→A, no-extension last), size (largest/smallest first), and transaction id (↑/↓) — not a row of many chips — so that sorting stays compact.
45a. As any user sorting by extension, I want `image.exe.jpg` treated as **jpg** (last suffix only) and a bare name like **`image`** (no dot) treated as **no extension** and listed **last**, so that multi-dot and extensionless names match how filenames work.
46. As any user on that page, I want tap → same open rules as detail, plus Share/Open where allowed, so that behaviour is consistent.
47. As any user on that page, I do **not** want delete, so that global browse cannot destroy evidence (delete only via Edit transaction).
48. As a developer, I want a single primary pure seam **`domain/attachments`**, so that limits, preview kind, freemium mutate policy, missing-file rules, zip match/reject, and filename sort are testable without UI.
49. As a developer, I want Zod validation at zip/manifest boundaries, so that corrupt archives fail fast.
50. As a developer, I want implementation to follow Clean Maintainable Code (§1), so that the feature stays maintainable and library-first.

---

## Implementation Decisions

### Product locks (grill freeze)

| Topic | Decision |
|-------|----------|
| Scope | Attachments on **transactions** only |
| Count / size | Max **5** per tx; **10 MB** per file; **25 MB** total per tx |
| Types | **Any** file the OS picker returns |
| Strip preview | **Images** = thumbnail; **PDF** = icon + filename (first-page thumb only if library makes it free); **other** = icon + filename |
| Add UX | One **Attach** → camera / gallery / files |
| Tap image | In-app fullscreen preview (single file; no swipe gallery in v1). **Pinch zoom in/out** + **pan while zoomed** via a maintained library (not custom gesture math). Double-tap zoom OK if the library provides it vanilla. Fullscreen chrome: **Share** (top); **Delete** top-right **only on Add/Edit** when subscribed |
| Tap PDF | In-app fullscreen if a maintained library works **vanilla**; else system app (**C**). Same Share / Delete chrome rules as images when in-app |
| Tap other | Fullscreen “Preview not available” → **Share** + **Open with system app**; **Delete** top-right **only on Add/Edit** when subscribed |
| Compress | **Always** compress images on attach; docs unchanged |
| Form placement | Attachments section at **end** of form |
| Remove | Per-file **X** on Add/Edit strip; fullscreen **Delete** (top-right) only on Add/Edit when subscribed. Detail + All attachments: **no** delete |
| Detail | View / open / **Share**; no remove |
| List | No paperclip in v1 |
| Save lifecycle | Temp until successful Save; cancel/back discards temps; Edit applies on Save |
| Tx delete | Cascade hard-delete records + bytes |
| Sync | **Never** online — device-local always |
| Full data backup | Includes attachment **metadata**; **excludes** file bytes — **implement in ticket 15 only** (not attachments A-series) |
| Attachments backup | Separate zip + `manifest.json` keyed by UUID |
| Zip-only import | **Reject all** if no matching records/transactions |
| Missing UI | Broken placeholder; tap → File not found + **text hint** to restore attachments backup from Settings (no “Go to restore” button) |
| Freemium | Subscribe to **add/remove**; view/share/open after downgrade; zip export/import **allowed on free** |
| Global index | Backup & Restore → **Attachments card** → All attachments; top **count** + **total size** cards; **Sort dropdown** (name / **extension** / size / txn display id); view/share/open; no delete |
| Backup hub IA | Hub has two cards: **Data** (Excel, Full backup) and **Attachments** (Backup / Restore / All attachments) |

### Module seams

| Module | Responsibility |
|--------|----------------|
| **`domain/attachments`** (primary test seam) | Count/size validation; preview-kind classification; freemium mutate vs view policy; committed vs temp rules (as pure inputs/outputs); missing-file state; zip restore planning (UUID match, reject-all); **filename extension parse** (last suffix); All-attachments sort (name / extension / size / txn display id) + aggregate count/total bytes |
| **`storage/local`** | Attachment table CRUD; filesystem paths; cascade delete with transaction; resolve present vs missing bytes |
| **Thin I/O** (`importExport/attachments` optional) | Build/read zip bytes; share/pick files — **must call domain** for validate/match/reject; no product rules in UI |
| **`domain/freemium` / plan tier** | Reuse `plan_tier` (`free` \| `subscribed`) for mutate gate; do not invent a second paywall counter for files |
| **`ui/*`** | Form end section, detail strip, fullscreen hosts, Backup & Restore cards, All attachments list — thin |

### Schema (product shape — exact DDL at implement time)

New attachment store (name TBD at implement; one row per file):

- Stable **`id`** (UUID string)
- **`transaction_id`** (FK; cascade delete with transaction)
- **`original_filename`**
- **`content_type`** (MIME or equivalent)
- **`byte_size`**
- **`storage_key`** / relative path under app documents (bytes on disk)
- **`created_at`** (and updated if needed)
- **`user_id`** consistent with other local tables

Full data backup (**ticket 15**): export/import these **rows**; never embed file bytes in `.embackup`. After data restore, UI treats absent files as **missing**.

### Attachments zip format (v1)

```typescript
// Decision-rich shape (grill lock) — not a runnable demo
type AttachmentsZipManifestV1 = {
  formatVersion: 1;
  exportedAt: string; // ISO-8601
  files: Array<{
    attachmentId: string; // UUID — match key
    originalFilename: string;
    contentType: string;
    byteSize: number;
    relativePath: string; // path inside zip to the bytes
  }>;
};
```

- Archive is a single **`.zip`**. Internally: `manifest.json` + file blobs at `relativePath`.
- **User-facing Format label:** `.zip` only (never “zip + manifest.json”).
- Restore: parse → Zod validate → domain plans matches → write bytes only for matched UUIDs → if **zero** matches, **reject entire import**.
- Partial match (some UUIDs found): allowed — restore matched; report skipped (transaction/record not found). *Zip with zero matches = reject all.*

### Fullscreen chrome (Share / Delete)

| Control | When shown |
|---------|------------|
| **Share** | File bytes **present** — from form, detail, or All attachments (system share sheet). Hidden on **missing** |
| **Delete** (top-right) | **Add/Edit only**, and only when **subscribed**. Same effect as strip **X** (temp or pending removal until Save on edit). **Never** on detail or All attachments |
| **Open in system app** | Non-previewable (and PDF fallback **C**) — keep as body action; Share stays in chrome too |
| Missing | No Share / Delete / Open / navigation buttons — **text hint only** (if you have an attachments backup, restore it from Settings → Backup & Restore → Attachments) |

### Image fullscreen zoom (product + library lock)

- **Pinch** zoom in/out and **pan** when zoomed are required for image fullscreen.
- **Must use a maintained library** (vanilla) — no hand-rolled pinch/pan with Gesture Handler/Reanimated math in app code.
- Peers already in the app: `react-native-gesture-handler`, `react-native-reanimated`, `react-native-worklets`. Prefer a zoom package that uses those.
- At implement time: compare 1–2 maintained candidates (e.g. `@likashefqet/react-native-image-zoom` / similar Reanimated+GH zoom wrappers, or a single-image mode of a gallery lib with swipe **disabled** so v1 stays one-file). Pick the best Expo/Android fit; document the choice in `docs/IMPLEMENTATION.md`.
- Double-tap zoom is optional if the chosen library provides it with no extra custom work.
- Still **out of scope**: swipe between multiple attachments in the viewer.

### PDF decision tree

1. Evaluate maintained Expo-friendly PDF libraries.
2. If one works **vanilla** for in-app fullscreen → strip = PDF icon + filename; tap = in-app viewer (**B**).
3. Else → open PDF with system app; no custom in-app PDF engine (**C**).
4. First-page strip raster thumb (**A**) only if the same library makes it essentially free.

### Image compression (product intent)

- Always run on image attaches (camera and gallery).
- Target: keep receipts readable; aim under per-file cap (e.g. max edge ~1600–2000px, JPEG quality ~0.7 — exact knobs at implement time via library defaults, tunable).
- Use a maintained image manipulator — no custom bitmap pipeline.

### Settings IA

Under **Settings → Data → Backup & Restore**:

- **Existing Data card** (unchanged pattern): Excel · Full backup  
- **New Attachments card** (separate Settings group / card on the same hub):  
  1. **Backup attachments** (export zip + share)  
  2. **Restore attachments** (pick zip → validate → apply / reject)  
  3. **All attachments** → list page with:
     - Top summary cards: **attachment count** · **total size**
     - **Sort** = single **dropdown** (SelectField / native select pattern), options:
       - Name A→Z · Name Z→A  
       - Extension A→Z · Extension Z→A (groups same ext together; **no-extension last**; within same ext sort by name)  
       - Size (largest first) · Size (smallest first)  
       - Transaction ID ↑ · Transaction ID ↓  
       (transaction id = display id e.g. `T-######`; **no** chip strip)

**Extension parse (domain lock):** take the substring after the **last** `.` in `original_filename`, trim, lowercase.  
- `receipt.JPG` → `jpg`  
- `image.exe.jpg` → `jpg`  
- **`image`** (no `.` at all) → **no extension** → **last** when sorting by extension  
- `notes.` / empty suffix after final `.` → **no extension** → last  

Do **not** mix attachment rows into the Excel/Full backup card — own card, same Data (blue) accent as the hub.

**Backup attachments summary UI:** show counts/size and **Format: `.zip` only**. Do not surface `manifest.json` in the UI — it is an internal entry inside the zip for restore matching.

### UI chrome

- Follow master **§28** / as-built `docs/UI.md` (Screen, footers, WarningDialog where destructive).
- Reuse existing picker patterns (`expo-document-picker`, image picker) rather than new custom sheets where possible; one Attach entry may present an app action sheet that launches those pickers.

### Online mode

- Attachment **bytes and paths never** go to Supabase / sync pipeline.
- If Online sync later copies transactions, attachment records may need explicit **exclude-from-cloud** handling so metadata does not imply bytes exist on other devices — prefer **local-only table** not mirrored to cloud.

---

## Testing Decisions

**What makes a good test:** assert **external behaviour** of `domain/attachments` (and zip validate/match at that boundary) — not picker UI, not native compress internals, not screen layout.

**Primary module:** `domain/attachments`

| Scenario | Expectation |
|----------|-------------|
| Count | 6th file rejected |
| Per-file size | > 10 MB rejected |
| Total size | Sum > 25 MB rejected |
| Preview kind | Image MIME/extensions → `image`; PDF → `pdf`; else `other` |
| Freemium | Free cannot add/remove; can view; subscribed can mutate |
| Missing | Record without bytes → missing; with bytes → present |
| Zip restore | UUID match rematches; zero matches → reject all; partial → restore matched + skip summary |
| Sort | Name A↔Z / Z↔A; **extension** A↔Z / Z↔A with **no-extension last**; size asc/desc; txn display id asc/desc |
| Extension | Last `.` suffix only; case-insensitive; `image.exe.jpg` → `jpg`; bare `image` → no ext → **last** |
| Aggregates | Count of attachment rows; sum of byte sizes (missing bytes count as 0 toward total size, but still in count) |

**Prior art:** `domain/sms/__tests__`, `domain/freemium`, `importExport/excel/__tests__` (validate/commit), `storage/local/__tests__/transactions.test.ts` for cascade delete integration.

**Storage/integration (fewer tests):** cascade delete with transaction; temp discard does not leave files; present vs missing after deleting bytes but keeping row.

---

## Out of Scope

- Cloud sync / upload of attachment bytes (ever, per product lock)
- Attachments on accounts, payees, categories, or a standalone vault
- Transactions list paperclip indicator
- Swipe-between-attachments fullscreen gallery
- Drag-and-drop reorder of attachments
- In-app editing of PDFs/Office docs
- Encrypting the attachments zip
- Merging zip restore that creates new transactions
- Free-tier partial attach (images-only / 1-file) — rejected; paid mutate or nothing
- Wiping files on subscription downgrade
- Replacing SMS `sms_body` with file attachments
- Custom PDF engine if no vanilla library fits (use system app)
- Deep-link / “Go to Restore attachments” button on File not found (text hint only)
- Surfacing `manifest.json` as a user-facing backup format

---

## Further Notes

- Grill freeze (Aug 2026) + v1.1 / v1.2 / **v1.3** UI refinements are canonical.
- Phase placement in master roadmap was “attachments optional” under Analysis; this satellite **product-locks** behaviour whenever the owner schedules implementation (does not by itself reorder Phase A tickets).
- Coordinate with ticket **15**: `.embackup` must include attachment metadata rows once the table exists; document exclusion of bytes in that ticket’s as-built notes when both ship.
- After ship: update `docs/IMPLEMENTATION.md` and master §27 schema inventory; link this file from master §0 / §26.
- **SMS attachment** (text) and **file attachments** can both appear on one transaction; they are separate UX blocks (SMS above / per UI.md; files at end of form).
- Throwaway UI reference: `prototype/attachments/index.html`.

### Document history

| Ver | Notes |
|-----|--------|
| **1.0** | Initial grill freeze → to-spec |
| **1.1** | Pinch zoom+pan (library); fullscreen Share + Delete (Delete Add/Edit only); Backup hub **Attachments** card; Format **`.zip` only**; File not found **text-only** (no restore deep-link) |
| **1.2** | All attachments: **count + total size** summary cards; sort by **name / size / transaction display id** via **dropdown** (not chip strip) |
| **1.3** | Sort by **extension** (last suffix; `image.exe.jpg` → jpg; no-extension last) |

---

## Acceptance criteria (agent checklist)

- [ ] `domain/attachments` implements limits, preview kind, freemium mutate policy, missing state, zip match/reject, filename sort — with unit tests
- [ ] Attach on form (end); detail view; no list paperclip
- [ ] Caps 5 / 10 MB / 25 MB enforced with clear errors
- [ ] Images compressed; any type allowed; preview rules per PDF decision tree
- [ ] Image fullscreen: library pinch zoom + pan; Share chrome; Delete only Add/Edit subscribed
- [ ] Temp discard on cancel; cascade delete with transaction
- [ ] Never sync bytes online
- [ ] Full data backup metadata-only — **ticket 15 only** (not A-series); A-series ships missing-file UI + attachments zip independently
- [ ] Missing placeholders + **text-only** Settings restore hint (no deep-link button) — A05
- [ ] Attachments zip export/import with internal UUID manifest; UI Format = `.zip`; reject-all when nothing matches
- [ ] Backup & Restore: **Data** card + **Attachments** card (Backup / Restore / All); All attachments shows count + total size + **Sort dropdown** (name / extension / size / txn id); extension = last suffix, no-ext last
- [ ] Unit tests: `image.exe.jpg` → `jpg`; bare `image` / no-extension sorts **last** under extension sort
- [ ] Paid add/remove; free view/share + zip recovery
- [ ] Clean Maintainable Code §1 respected (libraries first, thin UI, no custom engines)
- [ ] `docs/IMPLEMENTATION.md` updated when shipped
