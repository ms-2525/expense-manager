# Cards hub maintainability — parked tickets

**Date:** 2026-08-26  
**Status:** parked / ready-for-agent (one ticket at a time)  
**Owner:** non-coder CA. Agents: follow `AGENTS.md` + `/clean-maintainable-code`. Smallest valid change. No restyle of the whole Cards surface.

This is the leftover list from the 2026-08-26 Cards audit. **Do not treat this file as permission to rewrite Cards.** Pick one ticket. Confirm with the owner if the ticket says “needs a look.”

---

## Already shipped (do not redo)

| Item | What shipped |
|------|----------------|
| Tracker due-soon warning | Same rule as ledger cards: `showHubDueSoonWarning` in `ui/cards/hubDueSoon.ts` (last statement still due, not overdue, pending ≥ ₹1). Do **not** pass a looser `dueSoon` override into `CardsHubCard`. |
| Hub load vs trackers | `cardsHubPaintGate` in `features/billTracker/ui/cardsHubSelect.ts`. Cached credit-card tiles paint while trackers load. Tracker fail keeps cards + `LoadErrorState` **Try again**. |
| Tracker notes hook | `useBillTrackerNotesEntry` — same shape as `useAccountNotesEntry`. Tracker detail route must stay thin (no `openAppDatabase`). |
| Cycle amount rule | Short line above **Due amount** and **Paid** rupees on `CardsCycleCard` (account cycle list). Keep. |

---

## Never do (locked)

These look like “cleanup” and are **wrong**.

1. **Do not merge** `formatPeriodRangeLabel` (`ui/cards/cardsCopy.ts`) with `formatIsoRangeForDisplay` (`domain/dates`). Search/ledger **collapses a same-day range** to one date. Cards cycle titles must always print **both** ends (`14-Jul-2026 to 13-Aug-2026`). Documented in `docs/NEAR-DUPLICATE-LOGIC-AUDIT.md` M5.
2. **Do not retoken** the Cards blue/red/green rgba washes (`cardsStatusChrome`, cycle title chips, `DaysPill`) unless the owner asks for a visual pass. That is a restyle.
3. **Do not invent** a second paint-cache system for bill trackers. Ledger hub already has `read/writeCardsHubPaintCache`. Trackers stay a live query on focus.
4. **Do not merge** the tracker cycle log into the ledger statement screen. Ledger statement is FIFO charges + payments. Tracker log is typed amounts + a Fully paid tick.
5. **Do not** replace the tracker-as-`CreditCardStatusResult` adapter unless you are already doing **T2**. Sort/filter reuse `cardsHubPaymentBucket` on `hub.last`. Rewriting that type is risk without a user-visible win.

---

## Tickets (future)

Do **one** ticket per session. Gold siblings are named so the next agent does not invent a parallel widget.

### T1 — Thin the Cards tab route (no look change)

**Problem:** `app/(tabs)/cards.tsx` owns picker, source cycle, payment chips, mixed list, archive, and two data hooks. The gold tab (`app/(tabs)/analysis.tsx`) is thin: route loads data → renders `ui/analysis/*`.

**Do:** Move hub composition into `ui/cards/CardsHubScreen.tsx` (or `features/billTracker` only for the tracker mixing, if that keeps discard clean). Tab route stays: `Screen` + `AppHeader` + the hub body.

**Gold:** `app/(tabs)/analysis.tsx` + `ui/analysis/AnalysisOverview.tsx`.

**Do not:** restyle spacing, rename user-visible copy, or change sort/filter behaviour.

**Verify:** existing hub tests still pass (`cardsHubFilter`, `cardsHubSelect`, `hubPaint`, `hostHooks`). Typecheck. Cards tab still shows All/Accounts/Trackers, picker, chips, mixed list, archive.

---

### T2 — One paint object for tracker hub tiles (no look change)

**Problem:** `CardsHubCard` takes many tracker-only knobs (`hideOutstanding`, `cornerRibbon`, money overrides, `hideLastMoney`, `lastPaidViaLabel`). The next tracker-only mark will add another prop.

**Do:** Pass one paint object from `billTrackerHubCardPaint` (already almost this: `BillTrackerHubCardPaint`). Ledger cards omit it. Keep `status` as the shared snapshot.

**Gold:** `billTrackerHubCardPaint` return type. Do not create a second card component.

**Hazard:** Tracker `status.hub.accountId` is the **tracker id**, not a ledger account. Navigation must stay kind-discriminated (`account:` vs `tracker:` keys). Do not `router.push(/cards/${hub.accountId})` for a tracker tile.

**Verify:** hub paint tests; Select card Bill chip + purple row; BILL ribbon; hide money row when statement blank; Paid **—** when no payment rows.

---

### T3 — Cycle-card amount hairline — **done (keep)**

Owner 2026-08-26: keep the short rule above **Due amount** and **Paid** rupees on the account cycle list (`/cards/[accountId]`, `CardsCycleCard`). Same card is used for tracker detail. Not a trial. Token `colors.fieldBorder`, 1px, amount-only (not full-width).

**Do not:** add a full-width rule between every money row, or a second divider library.

---

### T4 — Tests that lock hub chrome decisions

**Problem:** Wrap, BILL ribbon, and hide-money-row have no render tests. Logic tests would not have caught `14-Jul-2026 to 13-Aug-2026` wrapping beside **Payment pending**.

**Do:** cheap tests at the paint/copy seams that already exist, plus a few `CardsHubCard` / `CardsCycleCard` renders if the repo’s React Native test setup allows it.

Must lock:

- Unpaid cycle title chip is `CYCLE_PAYMENT_PENDING_LABEL` (`Pymt pending`); period `numberOfLines={1}`.
- Tracker paint: `hideLastMoney` when statement amount is blank; `showHubDueSoonWarning` false in that case.
- `cardsHubPaintGate`: cached cards + trackers loading → no full-page spinner; tracker error + cards exist → inline Try again.

**Do not:** screenshot snapshot the whole hub.

---

### T5 — Empty copy mentions bill trackers (needs owner copy)

**Problem:** A phone with **no** credit-card accounts and **no** bill trackers still says “No credit cards” / “Add a credit-card account in Settings.” Trackers-only empty (source = Trackers, count 0) already points at Settings → Accounts.

**Do:** only if the owner wants both doors named. Suggested body: add a credit-card account **or** a bill tracker from Settings → Accounts.

**Do not:** add an Add button on empty Cards (owner lock: empty Cards has **no Add**).

---

### T6 — Title-line All count vs filter All count (needs owner look)

**Problem:** Title-line **All / Accounts / Trackers** counts **active + archived + trackers**. Paid/Due soon/Overdue **All** does **not** include archived cards. The two “All” numbers can disagree.

**Gold comment:** `sourceCyclePaint.ts` already says title counts are hub totals including archived, not the Paid slice.

**Do:** either document in UI copy, or change one count so they match — **ask the owner** which All they mean.

---

## Suggested order when you come back

1. **T1** the next time you add anything to the Cards tab.  
2. **T2** the next time a tracker-only mark is added to the hub tile.  
3. **T4** whenever a chrome bug ships again (wrap, ribbon, hidden row).  
4. **T5 / T6** only if you notice the empty sentence or the two All counts.

---

## Out of scope unless the owner reopens

- Merge tracker notes with account notes.  
- Rewrite old tracker cycle dates when billing day / grace change.  
- Search or Add on the Cards hub.  
- iOS reminder tray.  
- Credit limit / outstanding on bill trackers.
