# 03 — Last-paint primitive + first consumers

**What to build:** One shared rule: if a list has already painted, a failed refresh **keeps those rows** and shows an inline error + Try again. Full-screen `LoadErrorState` only when there is **nothing** to show. Wire that rule into Settings→Accounts (already gold — fold into the helper without behaviour change), **Transactions tab**, **All attachments**, **Excel export**, and **Create backup**.

**Blocked by:** None — can start immediately. **Tickets 04 and 05 must not start until this helper exists and tests pass.**

**Status:** done

**Plan:** Task 3 (primitive + first family only)  
**Findings:** M4-02, M10-01, M10-02, M10-03 (backup count fail looks like 0 — Create backup / attachments backup summary)

---

## Agent contract

**Gold:** `accountsSettingsPaint` + Settings → Accounts inline `{error ? <Text style={styles.error}>…` + `useSoftRefreshLoading`. Spinner only before the first successful paint.

**Do not:** invent a second paint cache. Do not clear rows/`summary` in `catch`. Do not restyle. Do not “fix” Analysis/Budget/Cards/SMS/Settings lists in **this** ticket (04 / 05).

**Prefactor:** extract `listRefreshPaint` so copies cannot drift. `accountsSettingsPaint` becomes a thin wrapper (same outputs as today).

---

## Files (this ticket only)

- Create `ui/presentation/listRefreshPaint.ts` + `ui/presentation/__tests__/listRefreshPaint.test.ts`
- `ui/accounts/accountsSettingsPaint.ts` — call the helper; keep exported names
- `ui/attachments/attachmentsAllPaint.ts` + tests — **today** `error` wins even when `rowCount > 0`. Change: error + rows → `'list'`
- `ui/excel/excelExportPaint.ts` / `ui/backup/fullBackupCreatePaint.ts` — same gate if they still full-screen when a summary exists; spinner only before first success (`useSoftRefreshLoading`)
- Attachments backup **count** load: try/catch; first-load fail = `LoadErrorState`, not wells at 0 (M10-03)
- `app/(tabs)/transactions.tsx` — stop `error ? LoadErrorState` when `rows.length > 0`; keep list + inline error (copy Accounts `Text` error chrome / tokens)
- `docs/IMPLEMENTATION.md` + `AI_LEDGER.md` — describe last-paint **only for screens this ticket actually changed**
- `AUDIT_PROGRESS.md` — M4-02, M10-01, M10-02, M10-03

**Helper lock:**

```
loading → loading
error && rowCount === 0 → error   // full-screen LoadErrorState
rowCount === 0 → empty
else → list                       // even if error is set → inline error
```

**Catch lock:** `setError(message)` only — never `setRows([])`.

---

## Acceptance criteria

- [x] Tests: refresh fail + rows → `'list'`; error + 0 rows → `'error'`
- [x] Settings → Accounts behaviour unchanged (regression: still not “No accounts yet” on fail with 0 rows)
- [x] Transactions tab with rows: failed reload keeps the list + error + Try again
- [x] Transactions tab with 0 rows + error: full-screen `LoadErrorState` (not empty “No transactions yet”)
- [x] All attachments / Excel export / Create backup: same gate; no spinner-every-visit after first paint
- [x] Attachments backup first-load fail is not “0 files”
- [x] Ledger mentions last-paint only for these surfaces
- [x] `npm test` targeted + `npm run typecheck`

## Validation audit — Logic

- [x] No new SQLite cache
- [x] `accountsSettingsPaint` still used by Settings Accounts (wrapper OK)
- [x] 04/05 screens **not** edited in this ticket

## Validation audit — UI

- [x] Inline error on Transactions matches Accounts (muted/error token text, not a second banner kit)
- [x] `LoadErrorState` still the only full-screen fail card
