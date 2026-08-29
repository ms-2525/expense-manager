# Budget + Cards re-audit fixes

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (this session: inline, with a logic+chrome gate after each milestone). Owner already asked to plan **then** implement.

**Goal:** Land every `B-*` / `C-*` finding in `docs/BUDGET-CARDS-REAUDIT.md` by reusing gold siblings — no new lock, paint cache, FY helper, overlay shell, or FormFooter.

**Architecture:** P2 paint/empty gates first (user-visible), then P3 a11y/docs/tripwire. Decision logic stays in existing pure helpers (`cardsHubPaintGate`, new tiny `cardStatementLandingPaint`, `listRefreshPaint`, `budgetCardOpensBreakup`). Screens only map those enums onto shipped chrome (`LoadErrorState`, `EmptyState`, `Screen` edges).

**Tech Stack:** Expo SDK 57 / RN / TypeScript / Jest. No new dependencies.

## Global Constraints

- Spec: `docs/BUDGET-CARDS-REAUDIT.md`. Parked items stay parked (`wouldExceedBudgets` unwired; no Budget Hide-archived; no Cards T1/T2; no restyle).
- Exclusive Save already lives on FormFooter / MasterEditorModal / WarningDialog via `createExclusiveActionLock`. Do **not** add another mutex.
- Tracker writes stay on `notifyBillTrackerBooksChanged` only — no `invalidatePaints*`.
- Chrome: `LoadErrorState` / `EmptyState` / tokens / `selectSheetStyles` — copy the named gold sibling, do not invent padding.
- User-visible behaviour → update `docs/IMPLEMENTATION.md` in the same milestone. Architecture map → `AI_LEDGER.md` only if a shared hook/gate rule changes.
- Do **not** git commit unless the owner asks.
- After each milestone: targeted tests + a written logic+UI gate before starting the next.

## Files

| File | Responsibility |
|------|----------------|
| `features/billTracker/ui/cardsHubSelect.ts` | C-01: full-screen cards error only when **no** cards **and** **no** trackers |
| `features/billTracker/__tests__/cardsHubSelect.test.ts` | Lock that gate |
| `ui/cards/cardStatementLandingPaint.ts` | C-02: loading / error / notFound / cycleMissing / ready |
| `ui/cards/__tests__/cardStatementLandingPaint.test.ts` | Lock statement empty vs last-paint |
| `ui/cards/CardStatementCategoryScreen.tsx` | Map paint → `AccountLedgerLoading` / `AccountLedgerError` / `EmptyState` |
| `app/settings/bill-trackers.tsx` | C-04: `useSoftRefreshLoading` + `listRefreshPaint` + inline `LoadErrorState` |
| `features/budget/ui/budgetCardLines.ts` | B-04: press a11y label from `budgetCardOpensBreakup` |
| `features/budget/ui/BudgetCard.tsx` | Use that label |
| `features/budget/__tests__/budgetCardLines.test.ts` + `BudgetCard.test.tsx` | Lock labels |
| `features/budget/__tests__/wouldExceed.unwired.test.ts` | B-03: walk `ui/components` + `storage/local` |
| `features/budget/domain/project.ts` | B-02: comment only |
| `docs/IMPLEMENTATION.md` | B-01 + C-05 + C-01/C-02/C-04 shipped sentences |
| `docs/BUDGET-CARDS-REAUDIT.md` + `AUDIT_PROGRESS.md` | Mark IDs Fixed; session-log row |
| `AI_LEDGER.md` | One hub-gate sentence if the cards-error rule changes |

---

### Task 1 — C-01: hub keeps tracker tiles when the credit-card query fails

**Files:**
- Modify: `features/billTracker/ui/cardsHubSelect.ts`
- Test: `features/billTracker/__tests__/cardsHubSelect.test.ts`
- Docs: `docs/IMPLEMENTATION.md` Hub load row; `AI_LEDGER.md` `cardsHubPaintGate` sentence

**Gold:** Tracker-fail already keeps cards (`showTrackersErrorInline`). Mirror that for cards-fail + trackers present.

**Interfaces:**
- Consumes: `CardsHubPaintGateInput.hasCards` / `hasTrackers` / `cardsError`
- Produces: `showCardsError` true only when `cardsError && !hasCards && !hasTrackers`; `showCardsErrorInline` when `cardsError && (hasCards || hasTrackers)` (and not spinner / not full-screen)

- [x] **Step 1: Write the failing test** (append in `cardsHubSelect.test.ts`)

```ts
  it('keeps loaded tracker tiles when the credit-card query fails', () => {
    const gate = cardsHubPaintGate({
      ...ready,
      hasCards: false,
      hasTrackers: true,
      hasFilteredItems: true,
      cardsError: 'disk',
    });
    expect(gate.showCardsError).toBe(false);
    expect(gate.showCardsErrorInline).toBe(true);
    expect(gate.showEmpty).toBe(false);
    expect(gate.showTrackersErrorFull).toBe(false);
  });
```

Keep the existing test “full-screen cards error only when there are no tiles” (`hasTrackers: false`) — that path stays full-screen.

- [x] **Step 2: Run it — expect FAIL** (`showCardsError` currently true)

Run: `npx jest features/billTracker/__tests__/cardsHubSelect.test.ts --no-coverage`

- [x] **Step 3: Minimal gate change**

```ts
  const showCardsError =
    Boolean(input.cardsError) && !input.hasCards && !input.hasTrackers;
  const showCardsErrorInline =
    !showSpinner &&
    Boolean(input.cardsError) &&
    (input.hasCards || input.hasTrackers);
```

Do not change spinner / tracker-fail rules.

- [x] **Step 4: Tests pass + IMPLEMENTATION Hub load sentence**

Add: a credit-card load fail with **no** ledger tiles still keeps **tracker** tiles + inline Try again. Full-screen cards error only when there are no cards **and** no trackers.

- [x] **Milestone 1 gate (logic + UI)**
  - Logic: tracker-only user + cards SQLite throw → scroll + tracker tiles + `LoadErrorState` “Could not load cards” (same card as today’s tracker-fail banner). No second tabs shell. Retry still calls `reload()` + `trackersHub.reload()`.
  - UI: reuse existing inline `LoadErrorState` in `app/(tabs)/cards.tsx` — **no new chrome**. Hub still uses `FilterChip` title cycle + `FilterChipStrip` payment chips.
  - Do not invent a tracker paint cache.

---

### Task 2 — C-02: statement not-found / missing cycle (not a blank page)

**Files:**
- Create: `ui/cards/cardStatementLandingPaint.ts`
- Create: `ui/cards/__tests__/cardStatementLandingPaint.test.ts`
- Modify: `ui/cards/CardStatementCategoryScreen.tsx`
- Docs: `docs/IMPLEMENTATION.md` §5.3b2 tap-statement row

**Gold chrome:** `AccountLedgerError` (`Screen` `edges={['left','right','bottom']}` + centered body). Copy: card detail EmptyState **Card not found** / **This card is not on this phone.** / **Back to Cards**; cycle log **Statement not found** / **This cycle is not on this phone.** / **Back**. Last-paint: `error && hasLedger` stays **ready** (do not steal M7-05).

**Interfaces:**
- Produces:

```ts
export type CardStatementLandingPaint =
  | 'loading'
  | 'error'
  | 'notFound'
  | 'cycleMissing'
  | 'ready';

export function cardStatementLandingPaint(input: {
  loading: boolean;
  error: string | null;
  hasLedger: boolean;
  hasStatus: boolean;
  notFound: boolean;
  hasCycle: boolean;
}): CardStatementLandingPaint
```

Order: loading (`loading && (!hasLedger || !hasStatus)`) → error (`error && !hasLedger`) → notFound (`notFound || !hasLedger`) → cycleMissing (`!hasCycle`) → ready.

- [x] **Step 1: Failing tests** — loading; refresh fail keeps ledger; missing account; ledger but unknown `closeIso`.
- [x] **Step 2: Implement helper + wire screen** — all hooks stay **above** the paint return. `EmptyState` `icon="card-outline"` like card detail. `onAction={() => router.back()}`.
- [x] **Milestone 2 gate**
  - Logic: deleted card / non-CC → notFound, never `return null`. Stale `closeIso` → cycleMissing, not empty categories + Paid ₹0. Cached ledger + error → still the category list.
  - UI: same Screen inset as `AccountLedgerError`; stack header still from `useStackPathTitle`; no nested `Modal`; tokens only.

---

### Task 3 — C-04: Settings bill-trackers last-paint

**Files:**
- Modify: `app/settings/bill-trackers.tsx`
- Docs: `docs/IMPLEMENTATION.md` Bill trackers shipped row (one clause)

**Gold:** Settings → Recurring list — `useSoftRefreshLoading` + `beginSoftLoad('bill-trackers')` + `markSoftPainted` + catch `setError` only (never `setRows([])`). Inline retry chrome = Cards hub `LoadErrorState` (not Recurring’s muted `Text` — audit asked for Try again on the list).

```tsx
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  // load: beginSoftLoad('bill-trackers'); setError(null); try { setRows(...); markSoftPainted('bill-trackers'); } catch { setError(...) }
  const paint = listRefreshPaint({ loading, error, rowCount: rows.length });
```

Render: `loading` spinner → `error` full-screen `LoadErrorState` `onRetry={() => void load()}` → empty `EmptyState` → else optional inline `LoadErrorState` + existing `ScrollView` cards (`GradientSurface` `custom`, `space[14]` pad — **do not restyle rows**).

Remove load-path `showError` popup (duplicate of LoadErrorState). Remove `setLoading(true)` on retry. Drop `useNoticeDialog` if unused.

- [x] **Milestone 3 gate**
  - Logic: first fail = full-screen Try again; later fail with rows = list stays + inline Try again; retry does not blank the list.
  - UI: header **+** stays `add-outline` `HeaderIconButton`; empty CTA unchanged; `Screen` edges `left/right/bottom` unchanged.

No new unit file required if the screen only composes `listRefreshPaint` (already tested). Do not add a tracker paint cache.

---

### Task 4 — B-04 a11y + B-03 tripwire + B-02 comment

**Files:**
- `features/budget/ui/budgetCardLines.ts` — add `budgetCardPressAccessibilityLabel(card, name)`
- `features/budget/ui/BudgetCard.tsx` — use it on parent header/metrics and each child
- Tests: `budgetCardLines.test.ts`, `BudgetCard.test.tsx`
- `features/budget/__tests__/wouldExceed.unwired.test.ts` — `SAVE_GLOBS` add `ui/components`, `storage/local`
- `features/budget/domain/project.ts` — comment only (do **not** clamp `remainingMinor`)

```ts
export function budgetCardPressAccessibilityLabel(
  card: { isLeftover: boolean; parentBudgetId: string | null },
  name: string,
): string {
  return budgetCardOpensBreakup(card)
    ? `View ${name} breakup`
    : `View ${name} transactions`;
}
```

- [x] **Milestone 4 gate**
  - Logic: parent + leftover announce breakup; named sub still “transactions”; Remaining still signed (Over by).
  - UI: no visual change. TalkBack copy only.
  - `wouldExceedBudgets` still unwired; test still empty hits.

---

### Task 5 — B-01 + C-05 docs honesty

**Files:** `docs/IMPLEMENTATION.md`

- §2 `/(tabs)` tree: insert `budget` after `transactions` (live order: Home · Transactions · **Budget** · Analysis · Cards · Settings).
- `/cards` tree: add `trackers/[trackerId]`, `cycle/[closeIso]`, `notes/*`.
- `/settings/*`: add `bill-trackers · bill-trackers-new · bill-trackers-edit`.
- Budget shipped cell: delete “the parent + is the add affordance”; keep ⋮ as Add sub / Linked. Fix `\buildDaySections` → `` `buildDaySections` ``.
- §5.3b2 purpose: scope “No new DB tables” to **ledger** FIFO status; trackers = schema v29.
- Reminder **Who**: complete ledger cards **and** bill trackers. **Tap:** `navigateToTab` → `/(tabs)/cards` (do not `push`).

- [x] **Milestone 5 gate:** grep IMPLEMENTATION for `parent + is the add`, `uildDaySections`, `No new DB tables` without “ledger”. No live chrome change.

---

### Task 6 — Close the paper trail + verify

- Mark every B/C ID **Fixed** in `docs/BUDGET-CARDS-REAUDIT.md`.
- `AUDIT_PROGRESS.md` session-log row only (do **not** reopen closed 12-module tables).
- Run: `npx jest` on touched tests, then `npm test` + `npm run typecheck`.
- Confirm parked items still unwired.

---

## Out of scope

Parked `wouldExceed` wiring · Budget Hide-archived · Cards T1/T2 · restyle · second Save lock · tracker paint cache · lookalike merge.
