# Audit remaining-opens — agent tickets

> **CLOSED 2026-08-28.** Tickets 01–12 landed. Tracker has **zero Open** IDs. Do not start ticket 01.

**Canonical plan:** `docs/superpowers/plans/2026-08-28-audit-fix-programme.md`  
**Tracker:** `AUDIT_PROGRESS.md` (Fix status is source of truth for Open vs Fixed)  
**Report:** `docs/COMPREHENSIVE-AUDIT-REPORT.md`  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` + `AI_LEDGER.md`

This backlog closed the **Open** audit findings. It does **not** claim the audit closed all bugs. Skip every ID whose tracker row says **Fixed**.

---

## Implement order

| # | Title | Blocked by | Delivers |
|---|--------|------------|----------|
| **01** | Docs that already match the phone | None | Schema 29 in README/sync-audit; helpers listed; stale IMPLEMENTATION; Transfers stay off gallery |
| **02** | Notes Delete leaves the stack | None | Delete notes lands on account/tracker, not a blank editor |
| **03** | Last-paint primitive + first consumers | None | Shared gate; Transactions / All attachments / Excel / Create backup keep last paint |
| **04** | Last-paint Analysis / Budget / Cards | **03** | Those hubs keep last paint + inline error |
| **05** | Last-paint Recurring / SMS / Settings | **03** | Same gate on remaining screens; PIN not fake-Off |
| **06** | Reminder FormFooter + inbox Add lock | None | One Save lock; one New from inbox Add |
| **07** | Disk, wipe, write-queue hygiene | None | No orphan photos; paints clear on scope switch; SMS writes through queue |
| **08** | SMS one-save + Dismiss restore | None | Expense and “used” cannot split; failed Dismiss comes back |
| **09** | Analysis archived control + honesty | None | Hide-archived covers whole tab; Budget unchanged |
| **10** | Overlay footers + Settings hops + sheet pads | None | Popup CTAs in footer; Categories chip does not blank the page |
| **11** | Derive everyday blue + named spring | None | One hex change flows; switch still bounces; calendar waits to unmount |
| **12** | Leftover P3 honesty | **05** only if catch-up badge was deferred | Year-month labels, day Net, Excel MIME, restore fail-closed, … |

```
01 (docs)
02 (parallel with 01)
03 → 04
03 → 05
06, 07, 08, 09, 10, 11 (parallel with 01–02; 04/05 wait on 03)
12 after 05 if badge deferred, else parallel
```

**Frontier:** **none** — programme closed. Do not default a new chat to ticket 01.

---

## Agent checklist (every ticket)

### BEFORE

1. Read `AUDIT_PROGRESS.md` Open findings table. Skip Fixed IDs.
2. Read `AI_LEDGER.md`, `AGENTS.md`, **this README**, **this ticket**, and the plan section the ticket names.
3. Find the **gold-standard sibling** the ticket names. Open it. Copy behaviour **and** chrome.
4. Inspect only files this ticket names. Do not scan the whole app.

### DURING

1. This ticket’s finding IDs only. No drive-by restyle. No new hex. No new npm package.
2. No second paint cache, second Save mutex, second FY-quarter helper, second overlay shell.
3. FormFooter / MasterEditorModal / WarningDialog already use `createExclusiveActionLock`. Do not add another Save lock.
4. Inbox Add is a **navigate** lock, not a second FormFooter.
5. Domain stays pure. Storage does not import `ui/`.
6. Expo SDK 57 only.

### AFTER

1. Targeted tests this ticket owns, then `npm run typecheck`. Prefer `npm test` before claiming done.
2. User-visible → `docs/IMPLEMENTATION.md` in the **same** change set.
3. Architecture / shared hook / schema rule → `AI_LEDGER.md` in the **same** change set. Do **not** dump report §7. Do **not** write behaviour that has not shipped yet.
4. Mark this ticket’s IDs **Fixed** in `AUDIT_PROGRESS.md`. Leave other IDs Open.
5. Complete **Validation audit — Logic** and **Validation audit — UI** on the ticket file.
6. **Stop.** Do not start the next ticket unless the owner asked.

### Out of scope (whole backlog)

Re-fix M3-01 / M4-04 / M6-01 / M7-01 / M7-02 / M8-01 / M8-02 · whole-app restyle · M0 clutter · Transfers gallery tile (Q6 A) · Budget archived toggle (Q2d A) · second paint cache · dump §7 into the ledger · git commit unless the owner asks.

---

## Owner decisions (do not re-ask)

| Q | Decision |
|---|---|
| Q2 | Analysis **Hide archived** control (not always-on / always-off) |
| Q2b A | Default **include** (Hide archived off) |
| Q2c A | Whole Analysis tab |
| Q2d A | Budget always includes archived; no Budget control |
| Q4 A | Keep role names; derive glows / Home tab / Settings Data from `primary` |
| Q5 A | Keep switch spring; export from `ui/motion` |
| Q6 A | Transfers stay off the Analysis gallery; keep the route |
