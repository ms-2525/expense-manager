# Backup, restore, Excel audit + chained attachments

**Labels:** `ready-for-agent`  
**Date:** 2026-08-16  
**Status:** ready-for-agent  
**Source:** Code audit of full backup / Excel / attachments + owner P1 (offer attachments zip right after Create and Restore)

---

## Problem Statement

The owner uses two safety nets: a **full app backup** (`.embackup`) and **Excel**. They also keep receipt photos in a **separate attachments zip**. Today those three paths are wired and mostly safe, but:

1. After **Create backup**, nothing asks them to save the receipt zip — they can walk away with records only and lose photos.
2. After **Restore**, they land on a success screen with a tip. They must remember to leave, open Attachments → Restore, and pick a zip. Easy to skip; photos stay missing.
3. Restore always **clears the PIN in storage** but the lock screen in memory can still think a PIN is on. Backgrounding the app can lock them out; **Forgot PIN wipes the ledger they just restored**.
4. Restore trusts a valid-looking JSON file. Foreign keys are off during write. A damaged file can replace the books with broken links.
5. An **older** full backup made before account archive can fail restore because the archived flag has no default.
6. Excel is easy to misuse as “restore”: same file imported twice **doubles** money; links in an export often **fail** on a new phone; amounts typed with `₹` block the whole file; Import masters is not one undo-able write.

They need the existing flows made safe, and Create / Restore to **offer the attachments zip in one tap** when attachments exist.

---

## Solution

Keep three formats. Do not invent a fourth.

- **`.embackup`** remains full **replace** of the books (records only for attachments).
- **Attachments `.zip`** remains file **bytes**, rematched by id.
- **Excel `.xlsx`** remains **add** transactions / create-missing masters — not a phone-to-phone migrate.

Then:

1. After a **successful Create & share** of a full backup, if any receipt **files** are on the device, **ask immediately** to also share the attachments zip. One confirm tap builds and shares it. No extra Settings screen.
2. After a **successful Restore**, if the backup has attachment **records**, **ask immediately** to restore the zip. One confirm tap opens the file picker and runs the existing rematch. Skip stays on the success screen.
3. After restore succeeds, **refresh live chrome** so PIN, SMS Helper, and card-reminder jobs match the restored books (PIN off if the backup cleared it).
4. Restore **validates more than the file wrapper**: required profile, then after write a foreign-key check; orphans roll back; the old ledger stays.
5. Missing `is_archived` on old backups defaults to **not archived**.
6. Excel: strip currency symbols on amounts; Import masters in **one** database transaction; resolve links to T-ids that appear in the **same export file**; preview/confirm copy says this **adds** rows and will **duplicate** if imported again.

---

## User Stories

### Full backup — create

1. As a user, I want Create backup to still show counts (masters, income/expense/transfer, attachment records and size), then share a `.embackup`, so that I can save the books first.
2. As a user, after that share **succeeds**, if I have receipt **files** on this phone, I want to be asked **right then** whether to also save the attachments zip, so that I do not forget photos.
3. As a user, I want that ask to be one confirm tap that builds and shares the zip, so that I do not open Backup & Restore → Attachments myself.
4. As a user with **no** present receipt files, I do **not** want that ask, so that an empty prompt never appears.
5. As a user who taps **Not now**, I want to stay on Create backup with the books file already shared, so that I can leave or try attachments later from the Attachments card.
6. As a user, if the zip share fails, I want a clear error and I still keep the `.embackup` I already shared, so that one failure does not undo the books backup.
7. As a user, I still understand the zip is **bytes only** and the `.embackup` is **records only**, so that I keep both files.

### Full backup — restore

8. As a user, I want Restore to stay pick → validate → preview → **Replace all data?** → write, so that replace is never a surprise.
9. As a user, I want a damaged or not-JSON file to fail **before** anything is deleted, so that my current books stay.
10. As a user, I want a file from a **newer** app version to be refused with “update the app”, so that I do not half-restore.
11. As a user, I want a file that looks valid but has **broken links** (transaction with no account, and similar) to be refused and my current books kept, so that restore never installs a broken ledger.
12. As a user restoring an **older** backup from before account archive, I want restore to succeed with those accounts **not archived**, so that old files still work.
13. As a user, after a successful restore I want the success screen to say the ledger matches the backup, so that I know replace finished.
14. As a user, if that backup has attachment **records**, I want to be asked **immediately** whether to restore the zip now, so that photos are not a second chore.
15. As a user, I want one confirm tap to open the zip picker and rematch files by id, so that I do not navigate to Attachments → Restore.
16. As a user who skips, I want **Done** to still go Home, and I can restore the zip later from the Attachments card, so that skip is safe.
17. As a user, if the zip has **no** matching ids, I want the same reject-all as today and the **ledger still restored**, so that a wrong zip does not undo the books.
18. As a user, if some files match and some do not, I want matched files written and a skip count, so that a partial zip still helps.
19. As a user with **zero** attachment records in the backup, I do **not** want the zip ask, so that the prompt only appears when it can help.

### After restore — live chrome

20. As a user who had a PIN on this phone, I want restore to still **not** copy the old PIN onto this device, so that a backup cannot unlock with someone else’s PIN.
21. As a user, after restore I do **not** want the lock screen to still think a PIN is on, so that I am not asked for a PIN that no longer exists.
22. As a user, I must **not** be pushed into Forgot PIN after restore, so that I cannot wipe the books I just restored by accident.
23. As a user, I want SMS Helper on/off and the inbox badge to match the restored keywords and fingerprints, so that the header does not show the previous phone’s counts.
24. As a user on Android with card reminders, I want pending and statement tray jobs to match the **restored** cards, so that I am not reminded for accounts that no longer exist.

### Excel — import transactions

25. As a user, I want Import transactions to stay validate-all → preview → confirm → one write, so that one bad row never half-saves.
26. As a user, I want account / category / payee names to **already exist**, so that Excel does not invent pots.
27. As a user, I want archived account names to fail the file, so that I cannot post onto a closed pot.
28. As a user, I want dates as `YYYY-MM-DD` or a real Excel date cell, so that `01/08/26` cannot land on the wrong day.
29. As a user, I want amounts that include `₹` or `$` or spaces to import when the number is valid, so that a typed symbol does not block the file.
30. As a user, I want Confirm import to say these rows will be **added** with new T-ids and status Excel Import, so that I do not think this replaces the ledger.
31. As a user, I want to be told that importing the **same file again will duplicate** those rows, so that I do not double my balances by accident.
32. As a user importing an **export** that has Transaction Id and Linked Transaction Id, I want a single link to a T-id that exists **in this file** to attach to the newly imported row, so that a new phone is not blocked by links that only exist in the sheet.
33. As a user, if that T-id already exists **on this device**, I want the new row to link to that existing transaction, so that a refund can attach to a live parent.
34. As a user, if a single T-id exists neither on the device nor in this file, I want the whole file blocked (as today), so that we do not invent a silent unlink.
35. As a user, I want parent export rows that list **several** T-ids to still import with **no** link, so that we do not guess a parent from a child list.

### Excel — import masters and export

36. As a user, I want Import masters to create only missing names and leave existing rows untouched, so that I can grow lists safely.
37. As a user, if Import masters fails halfway, I want **none** of those creates kept, so that I do not get a half list.
38. As a user, I want the Excel hub to say the real master-sheet cap (**150**), so that the screen matches the template.
39. As a user with no transactions but with accounts/masters, I want Export to still work when Include masters is on, so that I can share lists from an empty ledger.
40. As a user, I want the picker to prefer `.xlsx`, so that `.csv` / old `.xls` fail with a clear “xlsx only” message.

### Attachments card (unchanged home)

41. As a user, I still want Backup & Restore → Attachments Backup / Restore / All, so that I can run the zip without a full backup.
42. As a user restoring a zip from that card, I want an optional confirm when files will be overwritten, so that a second tap is conscious.

### Safety / chrome

43. As a user, I want danger confirms to stay on the shared warning dialog, so that restore never uses a system alert.
44. As a user, I want loading spinners on validate / restore / zip share, so that I know the app is working.
45. As a user, I want Home / ledger / Cards to show the restored or imported books after the write, not a stale snapshot.

---

## Implementation Decisions

- **Formats stay split.** Do not put file bytes inside `.embackup`. Do not turn Excel into replace.
- **Overwrite vs merge stays as shipped.** Full restore = delete this user’s product rows, then insert the file (profile updated, PIN cleared, freemium used set from transaction count). Excel = insert only.
- **Chained attachments reuse the existing zip seams** (build zip from present files, rematch by attachment id, reject-all when nothing matches). Create and Restore call that runner; they do not navigate to the Attachments screens and they do not copy a second zip implementation.
- **Offer chrome** is the shared warning dialog (danger/notice as appropriate), not a new modal system and not a new route. Create: after share returns successfully. Restore: as soon as the success step paints, if record count > 0.
- **“Any attachments” on Create** means at least one **file byte** is present on disk (same rule as today’s Backup attachments). Records with missing files do not trigger the ask.
- **“Any attachments” on Restore** means the restored backup’s attachment **record** count > 0 (transaction + note attachments). Bytes were just cleared; the ask is how the user puts them back.
- **One tap** means: confirm on the dialog → immediately share zip (create) or immediately open the zip picker (restore). Not “go to another Settings page.”
- **Skip** never deletes the `.embackup` already shared and never undoes a finished restore.
- **Post-restore chrome** must refresh PIN status, SMS helper in-memory toggles/badge, and Android card-reminder schedule (including statement-generated jobs, not only pending). The statement “already synced today” memory must not skip a refresh after restore.
- **Restore validation** stays Zod on the file wrapper, plus: backup must include a user profile; after insert, run a foreign-key check; any violation rolls back the same way a thrown write already does; the UI still says the ledger was not changed.
- **Older columns** keep the existing default table. Add archived-account default **off**. Do not invent new defaults that change product meaning.
- **Excel amounts:** strip currency symbols and grouping spaces after commas are stripped; then the existing minor-unit parser. Numeric cells unchanged.
- **Import masters** must use one database transaction (same rollback story as transaction import).
- **Excel links:** optional Transaction Id column (present on export, absent on the official template) is a **file-local** map only. New rows still get new T-ids. Never write the file’s T-id as the stored display id.
- **Excel duplicates:** no fingerprint engine in this effort. Preview and confirm copy must say add + duplicate-if-repeated.
- **Paints:** keep the existing clear-all-paints after restore and after Excel transaction commit. Do not add a second cache.
- **Layers:** rules in domain / importExport; SQLite only via storage public APIs; screens stay thin. Follow `AGENTS.md` and `AI_LEDGER.md`.
- **No schema version bump** unless a ticket discovers a real DDL change (none planned).

### Test seams (prefer existing)

1. Full backup parse / validate / remap / commit restore (already tested).
2. Attachments zip plan + import/export (already tested).
3. Excel validate / commit / masters validate (already tested).
4. New: “should we offer the zip?” (counts / present files) as a tiny pure helper so UI stays dumb.
5. New: Excel amount cells with symbols; Excel same-file T-id link map; masters commit rollback.

Do not add a second backup format just to make tests easier.

---

## Testing Decisions

- Test **observable behaviour**, not private SQL strings.
- Restore: old file without archive column succeeds; file with orphan transaction fails and store is unchanged; PIN hash stays null and a refresh would report PIN off.
- Offer helper: zero files → no create offer; records > 0 → restore offer.
- Excel: `₹1,234.50` and `$10` become the right minor units; official template without Transaction Id still works; export-shaped sheet with a child linking to a parent T-id in the same file validates.
- Masters commit: if the last create throws, earlier creates are not visible after rollback (test at the commit seam).
- Prior art: full-backup round-trip and validate tests; Excel validateImport / commitImport / validateMastersImport suites; attachments manifest tests.
- Every ticket: `npm test` + `npm run typecheck`. Every ticket: **logic audit + UI audit** written on the ticket before it is done.

---

## Out of Scope

- Combining `.embackup` + zip into one archive
- CSV or old `.xls` as a supported import
- Excel skip-duplicates / hash fingerprint / merge-by-T-id
- Using Excel as a full replace of the device
- Cloud / Online backup
- Changing PIN-exclusion, device-session exclusion, or putting bytes inside `.embackup`
- Progress bars (optional later; spinner is enough)
- Restyling Backup & Restore hubs

---

## Further Notes

Audit source table (for ticket traceability):

| Pri | Area | Finding |
|---|---|---|
| P1 | Restore UI | PIN lock not refreshed after restore |
| P1 | Restore | Envelope-only validate; FKs off; orphans possible |
| P1 | Create + Restore UI | **New:** offer attachments zip in one tap when attachments exist |
| P2 | Restore | Missing `is_archived` default on old files |
| P2 | Excel | Re-import duplicates (copy only this effort) |
| P2 | Excel | Links only see existing device T-ids |
| P2 | Excel | Currency symbols fail amounts |
| P2 | Excel | Masters commit not one transaction |
| P2 | Restore UI | SMS + card-reminder memory stale |
| P3 | UI | Pickers too wide; hub says 100 vs 150; empty export blocked; zip restore has no confirm |

Owner will tag later work `[Fix]` / `[Deliberate - Ignore]` only if they want to drop a ticket. Until then, implement **01–12** in order.
