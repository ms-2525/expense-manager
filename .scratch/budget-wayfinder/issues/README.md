# Budget / Wayfinder — implement tickets

**Parent spec (canonical):** `.scratch/budget-wayfinder/spec.md`  
**Docs mirror:** `docs/superpowers/specs/2026-08-20-budget-wayfinder.md`  
**Prototype (chrome lock only — do not copy HTML):** `prototype/budget-wayfinder/`  
**Follow-on CMC backlog (docs/tests, not tickets 09+ of this ship):** `.scratch/budget-cmc-audit/`

Work tickets **in number order** unless two agents run **02** and **03** in parallel after **01**.  
A ticket is **not done** until its **Validation audit (Logic + UI)** is checked off. The next ticket must not start until then.

---

## Implement order

| # | Title | Blocked by | Delivers |
|---|--------|------------|----------|
| **01** | Discardable folder + empty table | None | Feature folder, schema, README hooks. No screen. |
| **02** | Project + sort engine | 01 | Dummy-data fill / leftover / % / tones / FY halves. No screen. |
| **03** | Save rules + parked over-check | 01 | assertWrite + wouldExceed tests. Not wired to Save. |
| **04** | Persist + Settings delete + backup | 02, 03 | CRUD + host hooks. Still no Budget page. |
| **05** | Analysis pill + Budget page + parent cards | 04 | First tappable Budget UI (no sub slices). |
| **06** | Sub leftover inner cards | 05 | Fruit/leftover on the parent group. |
| **07** | Linked N sheet | 06 | Linked list under parent +. |
| **08** | Docs + full spec walk | 07 | IMPLEMENTATION + AI_LEDGER + 100-story audit. |

```
01 → 02 → 04 → 05 → 06 → 07 → 08
 ↘ 03 ↗
```

---

## Agent checklist (every ticket)

Mandatory. Copy this workflow; do not skip because the ticket looks small.

### Clean-maintainable-code (Before / During / After)

**BEFORE**

1. Read `AI_LEDGER.md`, `AGENTS.md`, this README, the **parent spec**, and **this ticket**.
2. Inspect the existing code this ticket touches (SMS Autofill folder shape, Analysis chrome, money/dates, schema, backup). Do not scan the whole repo.
3. **Consolidation gate:** if the UI already exists on 2+ screens, **reuse it**. If you would copy-paste a component, **stop** and reuse or extract once. Do not silently fork.
4. List the symbols you will **call** (not reimplement) in the ticket notes / PR.

**DURING**

1. Smallest change that meets **this** ticket only. No drive-by restyle, no unrelated refactors.
2. Domain stays pure (no SQLite, no React). Storage does not import UI. Routes stay thin.
3. **No repeats:** one `project`, one `assertWrite`, one editor, one fill-row. Do not add a helper that already exists in `domain/money`, `domain/dates`, or `domain/analysis`.
4. **No unnecessary lines:** no narrating comments, no placeholders, no unused exports, no “for later” UI, no second paint cache, no second amount/date formatter, no new hex, no new npm package.
5. Files that grow past ~500 lines and mix jobs: split with the **same public exports**. Do not split for a line-count vanity threshold.

**AFTER**

1. Run the tests this ticket owns, then `npm test` and `npm run typecheck` before claiming done.
2. Complete **Validation audit — Logic** and **Validation audit — UI** on the ticket file.
3. Update `AI_LEDGER.md` only when architecture / schema / shared hooks changed (tickets **01**, **04**, **08**; earlier tickets only if you added a host hook).
4. Never claim it works without the audit + tests.

### DRY reuse (do not reinvent)

| Need | Reuse | Do not |
|------|--------|--------|
| Discardable feature shape | `features/smsAutofill` (domain / storage / ui / README / create-statements) | A second top-level architecture |
| Money math | `domain/money` integer minor units | Float rupees, `/ 100` in comparisons, Budget-only formatter |
| Date math | `domain/dates` + Analysis grain bounds for day/week/month/quarter/year | `new Date(userString)`, calendar-year Year |
| Half-year | **New** in Budget domain, from Settings FY start month only | Jan–Jun calendar halves |
| Amount / date display | Profile `amountDisplayFormat` + `dateDisplayFormat` at the UI edge | Engine branching on display presets |
| Analysis door pill | Analysis scope-chip geometry (pill, 1.5 primary border, primarySoft, sm medium) | Title-sized text; Excel Download-template chip |
| Header + | `HeaderIconButton` `add-outline` (same ring as Home / Transactions / manage lists) | Solid `add`; full-width body Add when cards exist |
| Expense / Income / Investment tabs | `FilterChipStrip` + existing money-flow / investment tones | A second chip kit |
| Screen / empty / buttons | `Screen`, `EmptyState`, `Button` / `AppPressable` | A second empty card or button system |
| Fields | `AmountField`, `DateField`, `FormFooter` | A second amount keypad or date picker |
| Notices | `WarningDialog` / `useNoticeDialog` + `confirmPaint` (no solid `filled`) | `Alert.alert`; a second paint helper |
| Unsaved editor | `UnsavedChangesDialog` / `useUnsavedLeaveGuard` | Silent overlay close |
| Stack Budget route | `SheetEnterShell` + `useEnterTransitionReady` before SQLite | Load during `fade_from_bottom` |
| Re-focus | `useSoftRefreshLoading` | Flash spinner on every focus |
| Keyboard | `KeyboardAwareScroll` descendant-only | Nested `Modal` under keyboard scroll; measuring search fields |
| Spend lines | `listAnalysisLines` (already has date, type, amount, category, sub, investment) | A second line type |
| Sheets | `CenteredOverlay` + `OverlayHost` | Nested `Modal` under keyboard scroll |
| Parent + inner subs | Settings → Subcategories **layout** (outer box, inner cards, 36px primary-soft +). Do **not** import manage drag-sort. | Text-only sub rows; a second group-card system |
| Not-active | Dashed 1.5 `strokeStrong` border (same family as dashed fields) | Opacity-only grey on a solid border |
| Tokens | `ui/theme/tokens.ts` | New hex |
| Category delete / wipe / backup | Existing delete write, wipe list, full-backup table columns (SMS Autofill pattern) | A parallel delete API or Budget Settings page |
| Paint | Reload on focus; existing `invalidatePaints*` | A Budget paint cache |
| Master-scope | Delete **all** budget rows inside existing conversion write + Settings warning | Re-point or duplicate one card per account |
| Investment flag | Live join (tab moves). Settings **warns** if that category has budgets | Store kind on the budget row; silent flip |

**Prototype HTML is not production source.** Match look by using the components above + tokens. Do not paste `prototype/budget-wayfinder/index.html` into Expo.

### Spec seams (do not fork)

- One pure **`project`** (definitions + lines + visible box + FY start month → spent / leftover fill / remaining / tone / percent / active).
- One pure **`assertWrite`**.
- One **`sortCards`** helper next to project (not a second engine).
- Parked **`wouldExceedBudgets`** — unit-tested, **never** imported from Add / Edit / SMS / recurring / Excel in this spec.
- Income tones (same 90% integer split as spend, flipped): `spent >= fill` → `cleared`; `spent * 10 >= fill * 9` and still under → `close`; else `behind`.
- Residual leftover (typed parent stored; leftover derived):

```
fillAmount(parent) = parent.typedAmount − sum(slices on THAT parent)

parent line matches when category/kind match
  AND line.subcategory is NOT a slice on THIS parent
sub line matches when category/kind match AND line.subcategory = that slice
```

### Error codes (map to owner-readable notices in UI tickets)

`overlap_open_ended` · `overlap_range` · `end_before_start` · `amount_not_positive` · `sub_without_parent` · `sub_sum_exceeds_parent` · `parent_below_sub_sum`

Notices must name the **category** and leftover **rupees**, not “constraint violation.”

### Out of scope (whole feature — never in a ticket)

Save warnings on write paths · account filter · Analysis last-N · prorate · auto-end open cards · independent sub dates · Fruit-only with no parent · transfer budgets · calendar-year Year · rollover · Budget Excel/PDF/charts · Budget paint cache · restyle Analysis reports · copy prototype HTML.

---

## Validation audit protocol (after every ticket)

The implementing agent fills the ticket’s **Validation audit** checkboxes.

- **Logic:** dummy tests or on-device behaviour for **this** ticket’s stories. Engine tickets prove with tests; UI tickets prove the screen matches `project` output.
- **UI:** even engine tickets must prove **no accidental UI**. UI tickets walk the screen as a non-coder would (tap, add, error, back).
- Failures are **bugs in this ticket**, not notes for later, unless the spec parked them (Save warning).
- Ticket **08** re-walks **all 100** spec stories. Local audits do not replace 08.
