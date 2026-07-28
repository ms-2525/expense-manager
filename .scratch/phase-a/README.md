# Phase A — implementation plan (local tickets)

**Status:** Tickets drafted; coding starts only after owner says so (e.g. “PRD approved, start coding” / “start ticket 01”).

## Locked decisions

| Decision | Choice |
|----------|--------|
| Ticket size | **A** — 13 tickets (PRD A0–A12 style) |
| Android testing | **A** — real phone + **Expo Go**, same Wi‑Fi as laptop |
| Git | **Simple `main` only** |
| GitHub | Remote backup + history when you **push** happy versions |
| Tickets on GitHub Issues? | **No** — Markdown files here only; they sync when you push the repo |
| PRD | `PRD/PRD.md` (**v4.4** — includes §28 UI design) |
| UI prototype | `prototype/ui-screens/` (throwaway HTML; decisions locked in PRD §28) |
| Font | **Manrope** |

## How Git works for you (short)

1. Work on your **laptop** (local folder).  
2. **Commit** = save a snapshot + short “why” message.  
3. **Push** = upload to GitHub when you’re happy after phone testing.  
4. If something breaks → restore last good commit / last GitHub version.

You can use **GitHub Desktop** (buttons) and/or **terminal**; both talk to the same Git history.

## Ticket order

```
01 Shell
 └─ 02 DB + money
      └─ 03 Accounts
           └─ 04 Masters (Global)
                └─ 05 Transactions + balances + transfers
                     ├─ 06 Scope Individual
                     ├─ 07 Refund + reconcile
                     ├─ 08 Home stats
                     ├─ 09 Excel
                     └─ 10 Recurring
                          └─ 11 Online auth/cache
                               └─ 12 Freemium
                                    └─ 13 Deletes + PIN
```

Work the **frontier**: next ticket whose blockers are all done. Start with **01**.

## Files

| File | Ticket |
|------|--------|
| [issues/01-app-shell-mode-theme.md](issues/01-app-shell-mode-theme.md) | App shell + mode + theme |
| [issues/02-database-money-helpers.md](issues/02-database-money-helpers.md) | Schema + money helpers |
| [issues/03-accounts-end-to-end.md](issues/03-accounts-end-to-end.md) | Accounts |
| [issues/04-masters-global-others.md](issues/04-masters-global-others.md) | Masters Global + Others |
| [issues/05-transactions-balances-transfers.md](issues/05-transactions-balances-transfers.md) | Txns + balances + transfers |
| [issues/06-master-scope-individual.md](issues/06-master-scope-individual.md) | Scope switches |
| [issues/07-refund-link-reconcile.md](issues/07-refund-link-reconcile.md) | Refund link + reconcile |
| [issues/08-home-period-stats.md](issues/08-home-period-stats.md) | Home period + stats |
| [issues/09-excel-import-export.md](issues/09-excel-import-export.md) | Excel |
| [issues/10-recurring-catch-up.md](issues/10-recurring-catch-up.md) | Recurring |
| [issues/11-online-auth-cache-one-device.md](issues/11-online-auth-cache-one-device.md) | Online mode |
| [issues/12-freemium-create-limits.md](issues/12-freemium-create-limits.md) | Freemium |
| [issues/13-deletes-pin-polish.md](issues/13-deletes-pin-polish.md) | Deletes + PIN |

## After each ticket

1. Automated tests (I run / you re-run on laptop).  
2. Your **phone + Expo Go** smoke checklist on the ticket.  
3. **Commit** with a clear message.  
4. When you’re happy → **push** to GitHub.
