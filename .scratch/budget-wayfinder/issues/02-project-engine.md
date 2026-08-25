# 02 — Calculation engine (project + sort) with dummy tests

**What to build:** One pure **project** function (plus a **sort** helper next to it) that turns budget definitions + dummy reporting lines + one visible time box + FY start month into spent, leftover fill, remaining, integer %, bar tone, and active / not-active. Verified only by tests. **No SQLite, no React, no Budget screen.**

**Blocked by:** 01 — Discardable Budget folder + empty table

**Status:** ready-for-agent

**Parent spec:** `.scratch/budget-wayfinder/spec.md` (stories 23–37, 49–68, 59–65, 77–79; Testing Decisions)  
**Code standard:** `/clean-maintainable-code` + issues README agent checklist — mandatory.

---

## Clean-maintainable-code (this ticket)

**Before:** Read `domain/money`, `domain/dates`, `domain/analysis` period bounds (day / week / month / quarter / year, week starts Monday, quarter/year use FY start). Reuse those bounds; **do not copy-paste Analysis last-N window code.** Half-year is the only new grain: H1 = FY months 0–5, H2 = 6–11 from Settings FY start month.

**During:** One public `project` + one `sortCards`. Residual matching lives **once** inside project (later `wouldExceed` in ticket 03 must call the same match rule, not a copy). No UI formatters in the engine. No `/ 100` for comparisons.

**Do not repeat:** a second line type unless Analysis lines are missing a field; a Budget paint cache; float percent; calendar Jan–Jun halves; parent-always-includes-all-subs (that rule was **overturned**).

**After:** Feature-folder dummy tests covering the list below. `npm test` + `npm run typecheck`. Audit.

---

## Seams (from spec — implement this, not a parallel design)

**`project` inputs:** definitions (id, category id, optional sub id, optional parent budget id, grain, typed amount minor, start ISO, end ISO or open) · reporting lines (date, type, amount minor, category id, sub id, investment flag) · visible window (grain + start ISO + end ISO) · FY start month.

**`project` outputs per definition:**

- `active` | `not_active`
- `spentMinor` (net; refunds reduce). Parent spent **excludes** lines whose sub has a slice on **this** parent card
- `fillAmountMinor` (parent leftover, or sub amount)
- `totalAmountMinor` (typed; parent caption uses this)
- `remainingMinor` (`fillAmountMinor − spent`; negative = over)
- `percent` integer or `null` when not active
- bar tone: expense/investment `under` | `close` | `over`; income `behind` | `close` | `cleared` (same 90% split: at/over = cleared; ≥90% still under = close; else behind)
- clip window (intersection of visible box with start/end)

**Integer rules (do not “simplify”):**

- Leftover: `fillAmountMinor = parentAmountMinor − sum(slices on THAT parent)`
- Remaining: integer subtract
- Close (≥90%, not over): `spentMinor * 10 >= fillAmountMinor * 9` AND `spentMinor <= fillAmountMinor`
- Percent when active and fill > 0: `floor(spentMinor * 100 / fillAmountMinor)` (may be > 100)
- Leftover 0 + leftover spend → over, bar full, **do not divide by zero**
- Inactive → percent `null`, spent 0

**Residual matching:**

```
fillAmount(parent) = parent.typedAmount − sum(slices on THAT parent)
parent line matches when category/kind match AND line.sub is NOT a slice on THIS parent
sub line matches when category/kind match AND line.sub = that slice
```

**Sort helper:** expense/investment highest % first; income lowest first; `null` last; name A→Z; kids sort inside parent the same way.

**Spend matching:** all accounts; transfers ignored; expense form-signed (refunds reduce); Expense tab = non-investment expense; Investment tab = investment-marked expense; Income tab = income. Visible box is **one** grain step (not last-N). Partial first/last box clips **postings**, not the fill amount (not prorated).

---

## Acceptance criteria

- [ ] Single public `project` + `sortCards` in the feature domain (no React, no SQLite)
- [ ] Dummy tests cover **every bullet in Validation audit — Logic** below
- [ ] Half-year tests include **April and a non-April** FY start (e.g. July)
- [ ] Reuses money/dates/Analysis grain bounds; only half-year + leftover projection are new
- [ ] No UI, no storage writes, no Save-path imports
- [ ] `/clean-maintainable-code` followed; tests and typecheck green

---

## Validation audit — Logic

- [ ] Month = calendar; Week = Monday–Sunday; Quarter/Year = Settings FY
- [ ] Half-year: April → H1 Apr–Sep, H2 Oct–Mar; July FY is **not** calendar Jan–Jun; offset 0 = half containing today
- [ ] Repeating amount: one card, many boxes, same fill each box
- [ ] Partial first/last box: clip spend to start/end; **full** fill amount; middle boxes full
- [ ] Open-ended card stays active in future boxes
- [ ] Outside start–end → `not_active`, spent 0, percent null
- [ ] No slices: parent spent = **all** category postings vs typed amount
- [ ] Groceries ₹15,000 + Fruit ₹12,000: leftover fill = ₹3,000; leftover spent = Veg + no-sub only; Fruit spent = Fruit only
- [ ] Adding a Veg slice moves Veg out of leftover and shrinks leftover
- [ ] Leftover ₹0 + other spend → parent **over**; no divide-by-zero
- [ ] One Fruit posting fills Fruit Month; does **not** fill Groceries Month leftover if Month has Fruit; **does** fill Groceries Year if Year has no Fruit slice
- [ ] Deleting the Fruit slice (definitions without that slice) returns Fruit spend to leftover
- [ ] Refund reduces spent on the matching card
- [ ] Transfer ignored
- [ ] Income: under 90% = `behind` (red); ≥90% still under = `close` (amber); at/over fill = `cleared` (green). Same `spent * 10 >= fill * 9` as expense.
- [ ] Close tone uses `spent * 10 >= fill * 9`, not float
- [ ] Percent = `floor(spent * 100 / fillAmount)`; parent fillAmount is leftover; overshoot > 100
- [ ] Sort: expense highest first; income lowest first; inactive last; name A→Z ties
- [ ] Engine never branches on amount-display preset; never `/ 100` for remaining/close

## Validation audit — UI

- [ ] No route, pill, overlay, or feature UI screen added
- [ ] Analysis / Home / Save / Settings screens unchanged
- [ ] No display formatter duplicated “for the engine”
- [ ] No prototype HTML copied
- [ ] Parked Save warning still absent (belongs in ticket 03, still unwired)
