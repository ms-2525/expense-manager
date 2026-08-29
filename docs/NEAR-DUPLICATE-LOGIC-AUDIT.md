# Near-Duplicate Logic & Reusable Function Audit

> **Do not use this file as live truth.** It is a dated audit snapshot.
>
> Live map: [`AI_LEDGER.md`](../AI_LEDGER.md) + [`AGENTS.md`](../AGENTS.md) + [`docs/IMPLEMENTATION.md`](IMPLEMENTATION.md).
> Remaining-opens tracker: [`AUDIT_PROGRESS.md`](../AUDIT_PROGRESS.md).
> Findings: [`docs/COMPREHENSIVE-AUDIT-REPORT.md`](COMPREHENSIVE-AUDIT-REPORT.md).
>
> Unused leftover helpers in near-duplicate §4.3 were deleted 2026-08-28.

| | |
|---|---|
| **App** | Where'd my money go (WM$G) |
| **Date** | 2026-08-18 |
| **Status** | Lookalike merge still **document only**. Leftover-only pass **2026-08-28** (unused aliases / prototype sketches). |
| **Scope** | Whole codebase: `domain/**`, `storage/**`, `ui/**`, `app/**`, `application/**`, `capture/**`, `importExport/**`, `features/**` |
| **Method** | Read `AI_LEDGER.md`, then compared **implementations** (inputs, outputs, edge cases, call sites) — not names alone |
| **Audience** | Future AI sessions + the non-coder owner |
| **Related** | `AI_LEDGER.md` (reuse map). `docs/AI-MAINTAINABILITY-AUDIT.md` (structure / god files). `docs/CONSISTENCY-PARITY-AUDIT.md` (what the phone *feels* like). `AGENTS.md` (where code goes). |

---

## 0. Owner decision (read this first)

**Do not start a cleanup / consolidation session from this file.**

The app works. This audit exists so the next AI:

1. Does **not** invent a third helper when two already exist on purpose.
2. Does **not** merge lookalikes that hide a product rule (money sign, SMS keywords, paint caches, Excel bytes, Home vs Analysis periods).
3. **May** fold a listed pair **only** when already editing that file for a real user request — smallest change, tests + typecheck, update this file.

This is **not** a backlog to burn down. It is a map.

---

## 1. Plain-language verdict

The codebase is **not** full of copy-paste twins. Earlier sessions already extracted most shared brains (`matchesSearchQuery`, `cashFlowListSignedAmountMinor`, `useCountWarningConfirm`, `FilterChipStrip`, `userFacingErrorMessage`, paint invalidation).

What remains is two kinds of “similar”:

| Kind | Meaning | Action |
|------|---------|--------|
| **True duplicate / subset** | Same job, or one function is a thinner version of the other | Optional fold **when next touching** that file |
| **False positive** | Same shape, different product rule | **Keep both.** Merging would hide a regression |

**User-visible saving of doing the whole Safe list now:** almost none. No faster screens, no smaller app, no new features. You save ~80–150 lines and a bit of “don’t fork this again” for future AIs — in exchange for touching money colour, Analysis dates, Excel import, and SQLite sort keys on a green app.

**Only item with a product reason (not tidiness):** Excel cell unwrap (`M2`). Transactions import already unwraps formula / rich-text cells; Masters import is weaker. A formula cell can succeed on one sheet and fail on the other. Do that **if** Masters import with formula cells is a real pain. Otherwise skip.

---

## 2. How this audit was run

1. Read `AI_LEDGER.md` §4–5 (shared components, hooks, utilities) so documented SSOT was not re-flagged as “new debt.”
2. Scanned exported functions, hooks, formatters, paint helpers, transformers.
3. For each candidate pair, read **both bodies** and grepped call sites.
4. Classified: Safe (Low / Medium) · Keep separate · Need a product call · Unused leftover.

**Conflict rule (same as the rest of the repo):** running **code** wins for “what ships.” This file wins for “we already compared these; don’t re-litigate from names.”

---

## 3. What you save if you ever do this

| Batch | Rough saving | What the user notices |
|-------|----------------|------------------------|
| Low (`L1`–`L8`) | ~80–150 lines; 8 tiny helpers become 1 | **Nothing** |
| Medium (`M1`–`M6`) | Same, plus one real Excel edge | Almost nothing, unless Masters import uses formula cells |
| Unused aliases | A few dead exports | Nothing |

There is **no speed win**. Paint caches, SMS, search, and money math stay as they are.

**Recommendation if the app is working:** do not schedule a pass. Fold a pair only when you are already changing that file for a real request (example: next time recurring dates are edited, call `clampDayOfMonth` then).

---

## 4. Safe to consolidate (true duplicates / subset logic)

**Status:** catalogued. **Do not implement** unless the owner names IDs and a reason, or you are already in that file.

### 4.1 Low risk (first batch *if* anyone ever asks)

#### L1 — Day-of-month clamp

| | A | B |
|---|---|---|
| **Where** | `domain/dates/paymentGrace.ts` → `daysInMonth` + `clampDayOfMonth` | `domain/recurring/patterns.ts` → `clampMonthDay` |
| **Job** | Preferred day-of-month → real civil day (`31` → last day of Feb / Apr) | Same |
| **Inputs / outputs** | `(year, month 1–12, preferredDay)` → `1…daysInMonth` | Same |
| **Edges** | Feb 31 → 28/29; day `< 1` → 1. No I/O | Recurring inlines `getDaysInMonth` |
| **Call sites** | `statementCloseParts` (Cards / account form) | Monthly / annual recurrence `firstOccurrenceOnOrAfter` |

**Overlap:** same `Math.min(Math.max(1, preferred), dim)` formula.

**Unified signature (if ever folded):** Recurring calls `clampDayOfMonth`. Keep `clampMonthDay` as a one-line re-export if the old name is useful.

---

#### L2 — Money colour role (identical)

| | A | B |
|---|---|---|
| **Where** | `ui/presentation/moneyColor.ts` → `moneyColorRoleForMinor` | same file → `moneyColorRoleForSigned` |
| **Job** | Integer minor → `'positive' \| 'negative' \| 'zero'` | Same |

**Overlap:** same for every integer (`>0` / `<0` / `0`). Tests only cover `ForSigned`.

**Call sites:** `MoneyText`, `MoneyPolarityPill` use `ForMinor`. Cash-flow display, ledger cards, recurring list use `ForSigned`.

**Unified signature:** one implementation; the other name is `export const moneyColorRoleForMinor = moneyColorRoleForSigned`.

---

#### L3 — Tag-id batch load (copied SQL)

| | A | B |
|---|---|---|
| **Where** | `storage/local/transactionCrud.ts` → **exported** `loadTagIdsForMany` | `storage/local/analysis.ts` → **private** `loadTagIdsForMany` |
| **Job** | `(db, userId, transactionIds[])` → `Map<id, tagId[]>` | Same SQL (`transaction_tags` ⋈ `tags`, same `ORDER BY`) |
| **Edges** | Empty ids → empty map; pre-seeds arrays | Same |

**Call sites:** CRUD used by search / ledger enrich. Analysis only uses its private copy (comment already says tags are not in master lookups).

**Unified signature:** Analysis **imports** the CRUD function. Delete the private copy.

---

#### L4 — Cache file URI

| | A | B |
|---|---|---|
| **Where** | `importExport/excel/workbookIo.ts` → `cacheFileUri` | `importExport/fullBackup/backupIo.ts` → `cacheBackupFileUri` |
| **Job** | Filename → writable `cacheDirectory ?? documentDirectory` URI | Byte-identical, same throw |

**Unified signature:** one `cacheFileUri(fileName)`. Backup keeps the old name as an alias.

---

#### L5 — “Error to user string”

| | A | B |
|---|---|---|
| **Where** | Six `*LoadErrorMessage` helpers next to paint files | Existing `userFacingErrorMessage` in `storage/local/sqliteErrors.ts` |
| **Job** | `error instanceof Error ? error.message : fallback` | Same, plus empty-trimmed message → fallback (stricter, better) |

**Paint files:** `attachmentsAllPaint`, `accountsSettingsPaint`, `excelExportPaint`, `fullBackupCreatePaint`, `notesReadPaint`, `newAccountPaint`.

**Also inlined** in many hooks/screens (`useNoticeDialog`, `useHomeOverview`, txn save, etc.). A 60-site sweep is **out of scope** even if someone later does L5.

**Unified signature:** move `userFacingErrorMessage(error, fallback)` to a tiny `domain/errors.ts` (UI must not import storage just for a string). Each named paint helper becomes a one-line call with its own fallback.

---

#### L6 — After-keyboard next frame

| | A | B | Not this |
|---|---|---|---|
| **Where** | `leaveAfterMutation` | `afterOverlayClosed` (same file `ui/navigation/leaveAfterMutation.ts`) | `afterOverlayExit` in `ui/motion/afterOverlayExit.ts` |
| **Job** | `Keyboard.dismiss()` + `requestAnimationFrame` | Identical body; comment is “stay on screen after a sheet” | Waits `overlayExitDuration` so two Modals do not stack |

**Unified signature:** `afterOverlayClosed` calls `leaveAfterMutation`. Keep both names. **Do not** fold in `afterOverlayExit`.

---

#### L7 — Financial-year start year

| | A | B |
|---|---|---|
| **Where** | `domain/dates/homePeriod.ts` → `fyStartYearFromYearMonth` | Inlined **3 times** in `domain/analysis/periods.ts` |
| **Formula** | `month >= fyStartMonth ? year : year - 1` | `calMonth >= fyMonth ? calYear : calYear - 1` |
| **Call sites** | Ledger FY grouping | Analysis year grain + quarter window |

**Unified signature:** Analysis calls `fyStartYearFromYearMonth`.

---

#### L8 — Investment inflow / outflow predicate

| | A | B |
|---|---|---|
| **Where** | `filterAnalysisLinesForInvestmentView` (`domain/analysis/investmentReport.ts`) | Branch inside `filterAnalysisLinesForCategoryPeriod` (`domain/analysis/lines.ts`) |
| **Job** | Investment lines, then `cf < 0` (outflows) / `cf > 0` (inflows) / net = all | Same |

**Call sites:** Investments report matrix/KPI vs category-period drill sheet.

**Unified signature:** extract `lineMatchesInvestmentView(line, view)` and call it from both.

---

### 4.2 Medium risk (real duplicates, money / Excel / writes)

Do **not** pull these forward “because they are duplicates.” Only if the owner names them or you are already on that write path.

#### M1 — Inclusive ISO date membership

| | A | B |
|---|---|---|
| **Where** | `isoDateInInclusiveRange` (`domain/dates/homePeriod.ts`) | `analysisDateInRange` (`domain/analysis/lines.ts`) |
| **Job** | Inclusive `YYYY-MM-DD` string compare | Same, after `analysisDateOnly` slices a time suffix |

**Edges:** Home assumes date-only storage. Analysis defends `"2026-08-31T18:30:00"`. Empty/short strings pass through the slice helper.

**Unified signature (if ever):**  
`analysisDateInRange` = `isoDateInInclusiveRange(analysisDateOnly(d), analysisDateOnly(s), analysisDateOnly(e))`. Home stays date-only.

---

#### M2 — Excel cell unwrap (only item with a product bug class)

| | A | B | C |
|---|---|---|---|
| **Where** | `unwrapCellValue` + `cellToOptionalString` (`importExport/excel/cellValue.ts`) | `cellDisplayValue` + `headerLabel` (`parseWorkbook.ts`) | `cellStr` (`validateMastersImport.ts`) |
| **Job** | ExcelJS formula / rich-text / primitive → string | `result` only on formula; headers use `.text` | `.text` + number; **misses** formula `result` / rich-text |

**Why it matters:** a formula or rich-text cell can import on **Transactions** and fail or mis-read on **Masters**.

**Unified signature:** all three call `unwrapCellValue` + `cellToOptionalString`. That is a **correctness** fix, not just DRY.

---

#### M3 — Same-day `sort_key` MAX query

| | A | B |
|---|---|---|
| **Where** | `nextSortKeyForDate` (`storage/local/transactionCrud.ts`) | `maxSortKeyForDate` (`importExport/excel/commitImport.ts`) |
| **SQL** | `SELECT MAX(sort_key) … WHERE user_id AND transaction_date` | Same |
| **Return** | `max + 1` (one row) | `max` (Excel increments a batch cursor) |

**Unified signature:** export `peekMaxSortKeyForDate`. CRUD = peek + 1. Excel keeps its cursor on top of peek.

---

#### M4 — Bounded integer form parsers

| | A | B |
|---|---|---|
| **Where** | `parseBillingCycleDayInput` / `requireBillingCycleDay` (`domain/dates/statementPeriod.ts`) | `parsePaymentGraceDaysInput` / `requirePaymentGraceDays` (`domain/dates/paymentGrace.ts`) |
| **Shape** | trim, `/^\d{1,2}$/`, empty → null, invalid submit → throw | Same skeleton |
| **Bounds** | **1–31** | **1–45** (`MIN/MAX_PAYMENT_GRACE_DAYS`) |

**Call sites:** both from `AccountForm` (live) and `buildAccountInput` (submit).

**Unified signature:** `parseBoundedInt(raw, { min, max })` + thin wrappers that keep today’s error sentences. Do **not** mix the two product ranges.

---

#### M5 — Card period range label

| | A | B |
|---|---|---|
| **Where** | `formatPeriodRangeLabel` (`ui/cards/cardsCopy.ts`) | `formatIsoRangeForDisplay` (`domain/dates/calendarDate.ts`) |
| **Job** | Settings format, no weekday, glue **`to`** | Same |
| **Edges** | Always both sides | Missing side → `…`; **same-day collapses to one date** |

**Call sites:** Cards hub / cycle / statement header vs Search chips / ledger Recent.

**Unified signature:** Cards calls `formatIsoRangeForDisplay`. Same-day statement would print one date instead of `15 Mar 2026 to 15 Mar 2026` (almost never happens).

`formatCardDate` is a named `formatIsoForDisplay(..., { withWeekday: false })` — **keep the name** (see §5).

---

#### M6 — Global-list transfer amount text

Same snippet in three places:

- `ui/components/TransactionLedgerCard.tsx`
- `ui/recurring/recurringListAmount.ts` (`recurringListAmountDisplay`)
- `ui/presentation/transactionLinkLabels.ts` (`formatTransactionLinkLabel`)

**Rule:** global transfer → unsigned + muted; else signed +/−.

**Extra drift:** ledger card hard-codes `#b6c0d4` for neutral transfers instead of `moneyColor('zero')` (tokens rule).

**Unified signature (if ever):** `globalListAmountDisplay(type, signedMinor, symbol, format, scope)` → `{ text, color }`.

Distinct from Home/ledger **period** flow (`amt (n)` with different transfer rules).

---

### 4.3 Unused leftovers (dead aliases — not two live functions)

Exported / barrelled / tested, **not used by product screens**.

**Deleted 2026-08-28** (owner: leftover-only pass, no lookalike merge):

| Symbol | File | Notes |
|--------|------|--------|
| `cashflowListLineMinor` | `domain/money/cashflowScope.ts` | Was alias of `cashFlowListSignedAmountMinor` |
| `cashflowTransferNeutral` | same | Live rule is UI `isGlobalTransferAmountNeutral` |
| `cashflowScopeToLedgerListScope` / `ledgerListScopeToCashflowScope` | same | Types `CashflowScope` / `LedgerListScope` remain |
| `listLastTransactionDates` | `storage/local/accounts.ts` | Home last-txn already walks ledger order |
| `emptyAnalysisTotals` | `domain/analysis/lines.ts` | Type `AnalysisTotals` remains; zeros are inline |
| `reportingLineMatchesFlow` | `domain/money/reportingFlow.ts` | Analysis uses `analysisLineMatchesFlow` |
| Catch-up lock re-export | `ui/recurring/exclusiveActionLock.ts` | Callers use `ui/components/exclusiveActionLock.ts` |
| `prototype/**` | sketch HTML/TS | Never imported by the phone app |

| Symbol | File | Notes |
|--------|------|--------|
| `homePeriodTodayIso` | `domain/dates/homePeriod.ts` | **Deleted 2026-08-28** — use `todayIsoLocal` |
| `periodRangeLabel` | `domain/analysis/periods.ts` | **Deleted 2026-08-28** — use `period.range` |
| `fyQuarterRange` | `domain/analysis/periods.ts` | **Deleted 2026-08-28** — use `domain/dates` `fyChunkRange` |

Leftover-only pass is done. Do not mix with live lookalike merges in §4.1 / §5.

---

## 5. Keep separate (false positives)

Merging these would hide a product rule, create a junk-drawer helper, or fight `AI_LEDGER.md`.

### 5.1 Money, dates, search

| A vs B | Why they stay separate |
|--------|------------------------|
| `formatAttachmentBytes` vs `formatAttachmentBytesAsMb` | Lists/backup: KB→MB→GB, 1 decimal, never empty. Excel column: **always MB, 2 decimals**, empty if `≤0`. Ledger already forbids merging. |
| `formatIsoRangeForDisplay` vs `formatAnalysisWindowRange` | Both now glue with **`to`**. They stay separate: everyday helper takes Settings `DateDisplayFormat`; Analysis window helper is hardcoded English `d MMM` / period labels (Settings date-format on Analysis titles is later work). |
| `formatRelativeDayFromTodayLabel` vs Cards `inNextDaysLabel` / `pastDaysLabel` | Relative-to-today: `today` / `N days ago` / `in N days`. Cards: `tomorrow`, `yesterday`, `in next N days`, `Overdue`, `Paid`. |
| `formatMessageDateFarLabel` vs `RelativeDayHint` | Far = parsed SMS date vs device arrival (`>1` day or `>24h`). Relative hint is days-from-**today**. |
| `matchesSearchQuery` vs SMS `findKeywordIndices` | Search: every token is a **substring**, any order. Keywords: **whole-word / adjacent phrase**. Merge would miss “debited” or false-hit “credit”. |
| `matchesTransactionSearch` vs `matchesTransactionLinkSearch` vs `smsInboxSearchHaystack` | Shared token brain already (`fuzzySubsequence.ts`). Link search is intentionally broader. Inbox haystack is body + account + type + date. |
| `cashFlowListSignedAmountMinor` vs `analysisLineCashflowMinor` vs `globalListSignedAmountMinor` | One SSOT for “expense flips sign.” Account-scoped analysis **re-signs transfers**. Role-column helper first picks income/expense/transfer amount. |
| `signedCashFlowAmountDisplay` vs `homePeriodFlowLineDisplay` vs `ledgerPeriodFlowLineDisplay` | Home **transfer** is unsigned portfolio volume. Ledger month hub transfer is **this account’s signed delta**. Same `amt (n)` look, opposite money rule. |
| `stockBalanceAmountDisplay` | One-line alias of signed cash-flow. **Keep the name** so agents do not put unsigned `formatMoneyMinor` on opening / current / closing. |
| `formatCardDate` / `formatLastTxnIsoForDisplay` | Thin wrappers on `formatIsoForDisplay`. Names exist so weekday is not forgotten on last-txn, and not added on card dates. |
| `formatSignedMoneyMinor` vs `formatSignedCashback` vs `formatCalendarCellAmount` | Zero handling differs (no `+` vs always `+` vs `'0'`). Calendar cells: no ₹, drop `.00`. Already share `formatMinorAmount`. |
| `addLedgerStatLine` vs `foldReportingFlowTotals` | Account **signed delta** vs **form-signed** amounts. Same `classifyReportingFlow`. Merging mixes Rule A/B. |
| `signedDeltaForAccount` vs `classifyCardTx` / debit-credit magnitudes | Cash-flow balance vs card **debt outstanding**. Opposite product. |

### 5.2 Notifications, dialogs, chrome hooks

| A vs B | Why they stay separate |
|--------|------------------------|
| SMS tray (`ui/sms/notifications.ts` + `smsNotificationTap.ts`) vs card reminders (`ui/cards/notifications.ts`) | Shared tray colour is already `ui/notifications/androidTray.ts`. SMS: immediate post, fingerprint queue, wait for inbox. Cards: daily + 6-month oneshots, open Cards tab. |
| `useAttachmentsZipImportConfirm` vs `useAttachmentsZipOverwriteConfirm` | Thin wrappers on `useCountWarningConfirm`. Restore vs Overwrite + destructive flag. |
| `SmsCancelAllDialog` vs `CatchUpBatchConfirmDialog` | Same `WarningDialog`. SMS Dismiss is reversible on Hard refresh. Catch-up Cancel/Skip is permanent. Different words on purpose. |
| `useSmsHelperPermissionsChrome` vs `useSmsHelperFeatureChrome` vs `useCardPaymentReminderChrome` | Same “header ring + overlay” shape. Permissions / feature toggles / reminder clock are different products. |
| `useNoticeDialog` vs `useCountWarningConfirm` vs `useUnsavedLeaveGuard` | Notice vs promise+count vs dirty leave. Do not invent a fourth confirm hook. |

### 5.3 Paint, lists, loaders

| A vs B | Why they stay separate |
|--------|------------------------|
| `accountsSettingsPaint` vs `attachmentsAllPaint` vs `excelExportPaint` vs `notesReadPaint` / `newAccountPaint` / `fullBackupCreatePaint` | Same *shape*, different rules (see §6). A flag-soup `loadPaint({ keepRows, includeMasters })` is worse than six 15-line files. |
| `smsInboxEmptyPaint` / `smsAddPaint` / `outcomePaint` | Not load-error machines. Permission/scan chrome, SMS-inbox-ready gate, success/fail wash. |
| Home / Cards hub / Global recent paint caches | Same Map+epoch boilerplate. Payloads and invalidation differ. Paint is a **P0 hazard** — no generic cache factory. |
| `listAccounts` vs `listAccountsIncludingArchived` vs `listCreditCardAccounts` | Live pickers hide archived. Home/search/Excel need them. Cards adds `is_credit_card`. APIs stay. Mapping SQL *could* share `ACCOUNT_SELECT` later (opportunistic). |
| `getAccountLedger` vs `listTransactionsForSearch` vs `listAnalysisLines` vs Home money walkers | Same enrich *pattern*, different money: running balance, global signed amount, analysis date-only + transfer category drop. Search = full history; Recent pages. |
| Excel `validate*` vs `commit*` (and backup / zip plan vs write) | Intentional two-step. Never merge. |
| `headers.ts` vs `masterHeaders.ts` | Different sheets. Masters already reuse `missingExcelHeaders`. |
| Recurring / Cards hub / attachments presence filters | Same “All + buckets” shape. Status / due / file-missing are different domains. Chrome is already `FilterChipStrip` / `CountSplitCard`. |
| `createExclusiveActionLock` vs `createCoalescedAsyncRunner` | Sync mutex for a second tap vs debounce+flush for notification reschedule. |
| Recurring `dateFromIso` vs `isoToLocalDate` | Recurring uses date-fns `parse`. Calendar SSOT is noon-local validated parts (DST-safe). Switching recurring is a date hazard. |
| `firstGrapheme` vs `isLetterOrNumberIcon` vs `normalizeMasterEmoji` | Already layered: grapheme cut → monogram test / emoji normalize. |
| `canSaveAccountNotes` vs `hasAccountNotesContent` | Same boolean; save vs “does this pad have content?” Keep the names. |
| `normalizeMasterIcon` (storage) vs `normalizeMasterEmoji` (domain) | Required layer wrap. Storage must not own the emoji map. |
| Local Excel `CountCell` vs shared `CountCell` | Excel wells are **taller on purpose**. Do not swap (restyles export/import). Ledger says so. |
| Document pickers (Excel / zip / backup / attach-any) | Same Expo API, different MIME types and after-pick pipelines. |
| `useAccountLedgerData` vs `useCardStatementData` | Statement must derive FIFO from the **same walk** as the list. |
| `HomePeriod*` vs `AnalysisGrain` / last-N windows | One window (day/week/month/FY/custom/all_time) vs last-N grains + offset + quarter. Shared date-fns, different product models. |
| `createTagsManageConfig` vs categories / types / subs screens | Simple masters already share a screen. Categories (kind, investment), types (credit-card + reminder), subs (nested groups) stay forked. |
| `attachmentParentLabel` vs `attachmentParentHref` | Label vs route. Different jobs. |
| Fingerprints (`accountNotesDraftFingerprint` vs `attachmentDraftFingerprint` vs SMS fingerprint) | Different payloads. Not one “fingerprint()”. |
| Freemium stubs (`getTransactionCreateAllowance` / `getImportCreateAllowance` / `getAttachmentMutatePlanTier`) | Same stub shape, different future policy. Keep call-site names. |

### 5.4 Thin wrappers that are *intentional names*

Do **not** delete these just because the body is one line:

| Name | Delegates to | Why the name exists |
|------|----------------|---------------------|
| `stockBalanceAmountDisplay` | `signedCashFlowAmountDisplay` | Stops unsigned stock balances |
| `formatLastTxnIsoForDisplay` | `formatIsoForDisplay(..., { withWeekday: true })` | Last-txn always has weekday |
| `formatCardDate` | `formatIsoForDisplay(..., { withWeekday: false })` | Card dates never have weekday |
| `resolveMasterEmoji` | `normalizeMasterEmoji` | Display alias |
| `validateDraftAdd` | `validateAddAttachment(activeDraftItems(…))` | Draft vs stored-row caps |
| `lineBucket` (statement lines) | `statementLineBucket` after `toTx` | List adapter, not a second FIFO |
| `analysisLineMatchesFlow` | `classifyReportingFlow` + `'all'` | Analysis chip allowlist |
| `summarizePeriodFlowInWindow` / `summarizeAccountPeriodFlowInWindow` | `cashflowPeriodTotalsFromHomeLines` | Home portfolio vs one account |

---

## 6. Need a product call (do not merge yet)

**All attachments load error vs Settings → Accounts / Excel export**

| Screen | Helper | Refresh fail **with rows already on screen** |
|--------|--------|-----------------------------------------------|
| Settings → Accounts | `accountsSettingsPaint` | **Keep the list** (`error && count === 0` only) |
| Excel export | `excelExportPaint` | **Keep the summary** (same) |
| All attachments | `attachmentsAllPaint` | **Any** error → full-page Try again |

Comments say these share “the same first-load hole,” but attachments is stricter. That may be accidental.

**If the owner later wants them the same:** All attachments should keep the last good list on a refresh fail (like Accounts). Do not guess.

Other paint helpers are **not** this family:

- `notesReadPaint` / `newAccountPaint` — no empty list; any error → error
- `fullBackupCreatePaint` — missing counts **is** an error
- `excelExportPaint` also has `includeMasters` (0 txns + masters still `'ready'`)

---

## 7. What this audit is **not**

Do **not** treat this file as permission to:

- Write a mega `loadPaint({ keepRows, includeMasters, missingIsError })`
- Write a mega notification tap router (SMS + cards)
- Invent a generic paint-cache factory
- Restyle Excel count wells onto shared `CountCell`
- Merge Home vs Analysis period engines
- Sweep all 60+ `e instanceof Error ? e.message` catch blocks in one change
- Delete named aliases in §5.4
- “Clean up” money / SMS / paint because two functions *look* alike

Those are the same hazards as `AGENTS.md` §3.1.

---

## 8. If a future session *does* fold a pair

Only when:

1. The owner names the ID (`L3`, `M2`, …) **or** you are already editing that file for a real request, **and**
2. You re-read **both** implementations and current call sites (code may have moved), **and**
3. You add/keep tests for every edge listed in this file, **and**
4. `npm test` + `npm run typecheck` are green, **and**
5. You update this file (move the row to “folded on YYYY-MM-DD”) and `AI_LEDGER.md` if a new shared signature exists.

**Default = leave it.**

Suggested opportunistic order *if* you are already in the file:

1. `L3` (analysis imports `loadTagIdsForMany`) — tiny, SQL drift is real
2. `L1` / `L7` / `L8` — domain-only, no UI
3. `L2` / `L4` / `L6` — aliases
4. `M2` — only if Masters formula-cell import is a reported bug
5. Everything else — still “when touching”

---

## 9. File index (where the compared functions live)

| Area | Primary files |
|------|----------------|
| Dates / FY / ranges | `domain/dates/calendarDate.ts`, `homePeriod.ts`, `paymentGrace.ts`, `statementPeriod.ts`, `domain/analysis/periods.ts`, `domain/recurring/patterns.ts` |
| Money sign / colour | `domain/transactions/linkSearch.ts`, `domain/money/cashflowScope.ts`, `reportingFlow.ts`, `formatDisplay.ts`, `ui/presentation/moneyColor.ts`, `cashFlowAmountDisplay.ts` |
| Search | `domain/transactions/fuzzySubsequence.ts`, `transactionSearch.ts`, `domain/sms/inboxSearch.ts`, `keywordGate.ts` |
| Paint chrome | `ui/attachments/attachmentsAllPaint.ts`, `ui/accounts/accountsSettingsPaint.ts`, `ui/excel/excelExportPaint.ts`, `ui/backup/fullBackupCreatePaint.ts`, `ui/accounts/notesReadPaint.ts`, `ui/accounts/newAccountPaint.ts` |
| Notifications | `ui/sms/notifications.ts`, `ui/sms/smsNotificationTap.ts`, `ui/cards/notifications.ts`, `ui/notifications/androidTray.ts` |
| Excel | `importExport/excel/cellValue.ts`, `parseWorkbook.ts`, `validateMastersImport.ts`, `commitImport.ts`, `headers.ts`, `masterHeaders.ts` |
| Storage lists | `storage/local/transactionCrud.ts`, `transactionSearch.ts`, `transactionLedger.ts`, `analysis.ts`, `accounts.ts`, `creditCardStatus.ts` |
| Confirm / leave | `ui/hooks/useNoticeDialog.tsx`, `ui/attachments/useCountWarningConfirm.tsx`, `ui/navigation/leaveAfterMutation.ts`, `ui/motion/afterOverlayExit.ts` |

---

## 10. Change log

| Date | What |
|------|------|
| 2026-08-28 | Owner leftover-only pass: deleted §4.3 unused aliases, `listLastTransactionDates`, catch-up lock re-export, and `prototype/**` sketches. **No** L/M lookalike merge. |
| 2026-08-18 | First full scan. Owner: **document only, do not implement.** Verdict: no cleanup pass while the app works. |

When a pair is later folded or the owner changes a “keep separate” call, add a row here.
