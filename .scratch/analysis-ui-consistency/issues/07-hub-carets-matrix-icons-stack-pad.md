# 07 — Hub expand carets, matrix leftover icons, report stack pad

**What to build:** Hub (and All categories) expand / collapse uses the same vector chevrons as the Categories matrix. Matrix expand chevrons use the official chevron size. Report stack screens use the official spacing token for bottom pad (not a magic `24`).

**Blocked by:** None — can start immediately.

**Status:** done

**Parent:** `.scratch/analysis-ui-consistency/spec.md`  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` (mandatory).

### Agent delivery notes

- Hub category list: replace unicode `▾` / `▸` with Ionicons `chevron-down` / `chevron-forward` at official chevron size (same as the matrix).
- Leaf rows stay without a caret (space / no icon). Expandable name still toggles; amount still opens the sheet.
- Categories matrix: expand / collapse chevrons → official chevron size. Sort carets may stay denser (12) — do not inflate them to 18 if that crowds the header.
- Report stack scroll `paddingBottom: 24` → official `space[24]`.
- `AnalysisMatrix` is a god file. Change only icon `size` props and the hub caret. Do not rewrite heat, sort, or sticky columns.

### Do not touch

- Heat-map RGBA (dynamic alpha from official money RGB).
- Matrix sort / expand-all behaviour.
- Sheet paging / `AnalysisTransactionSheet`.

### Acceptance criteria

- [x] Hub and All categories use Ionicons carets, not unicode triangles
- [x] Expand / collapse and amount-tap / sub-row tap still work as today
- [x] Matrix expand chevrons use official `iconSize.chevron`
- [x] Report stack bottom pad uses `space[24]`
- [x] No matrix layout rewrite

### After this ticket — logic audit

- [x] Expand set still per category id; leaf rows still open the category sheet
- [x] Sub-row tap still opens the subcategory sheet
- [x] Matrix cell tap still opens the period sheet via the existing cell-press payload
- [x] Heat / sort / expand-all unchanged

### After this ticket — UI audit

- [x] Analysis hub top categories: expand a parent, collapse it; carets match the matrix
- [x] All categories: same carets; View-all dashed field unchanged
- [x] Categories report: expand / sort headers still tappable
- [x] Nearby regression: report gallery still below the hub list; stack reports still have bottom breathing room above the home indicator

### Done means

Expand / collapse looks like one product on hub and matrix. No leftover magic pad on report stacks.
