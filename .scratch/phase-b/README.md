# Phase B — SMS Transaction Helper (implementation tickets)

**Status:** Tickets aligned with **`PRD/PRD-sms.md` v1.0** and master **`PRD/PRD.md` v4.17**.  
**Canonical product rules:** PRD wins over these tickets if anything drifts.

## Tracker policy

| Rule | Choice |
|------|--------|
| Ticket location | Markdown files here (not GitHub Issues) |
| Platform | **Android only** — hide all SMS UI on iOS |
| Parent spec | `PRD/PRD-sms.md` |
| As-built | Update `docs/IMPLEMENTATION.md` when ticket **07** ships (and any user-visible slice as you go) |
| Phase A overlap | Core ledger + search + master scope **shipped** (through **08a**). SMS does **not** require **09–13**, freemium, or online sync |
| Coding guardrails | **`/clean-maintainable-code`** + master **§5.8 / §19.1 / §28.0** (library-first) — every ticket has **Implementation Decisions** |

## Ticket order (blocking graph)

```
01 SMS domain engine + schema seam
 └─ 02 Android SMS capture adapter
      └─ 03 Settings SMS Helper + Rescan
           └─ 04 Candidate lists (Home + account)
                └─ 05 Add from SMS → transaction form
                     ├─ 06 Live notification → Add form
                     └─ 07 Platform guard + freemium hook + as-built
```

**Frontier:** ticket **01** — partial schema seam already in app (v12); finish domain + SMS settings storage.

## Codebase readiness (checked 2026-08-01)

| Area | Status | SMS impact |
|------|--------|------------|
| Transactions CRUD + `TransactionForm` | **Shipped** | SMS Save extends existing path (ticket **05**) |
| `status = sms` + `sms_body` on `transactions` | **Partial** (schema v12) | Ticket **01** — still need `sms_fingerprint`, `sms_received_at`, settings tables |
| `domain/sms` parser | **Not built** | Ticket **01** |
| Android SMS read adapter | **Not built** | Ticket **02** — needs dev client / native module (not Expo Go alone) |
| `expo-notifications` | **Not installed** | Ticket **06** |
| Home / ledger headers (`+`, search) | **Shipped** | Ticket **04** adds **💬** beside existing actions |
| Transactions tab | **Shipped** | No SMS icon per PRD (Home + account ledger only) |
| Master scope (account-wise masters) | **Shipped** | Account keyword UI lists all accounts; form scope unchanged |
| Transaction search (`/transactions/search`) | **Shipped** | Unrelated to SMS capture |
| Freemium (**12**) | **Not built** | Soft — stub limit hook in ticket **07** |
| Online sync (**11**) | **Not built** | Not required for v1 SMS (device-local) |
| Refund / reconcile (**07**) | Check as-built | SMS rows use same form; no hard blocker |

**Can implement now?** Yes — start **01** immediately. No need to wait for Excel, recurring, freemium, or online.

## Architecture seams (do not blur)

| Layer | Owns | Must NOT own |
|-------|------|----------------|
| `domain/sms` | Keyword gate, parse orchestration, account match, fingerprint, duplicate flag | React, SQLite, Android APIs, notifications |
| Capture adapter | Read inbox, listen for new SMS, permission status | Keyword rules, amount math, UI |
| `storage/local` | Persist settings, candidates cache, cancelled fingerprints, transaction `sms_*` columns | Parse heuristics |
| `app/**` screens | Compose hooks + components; navigation | Inline regex or duplicate rescan logic |
| `ui/components` | Reusable SMS chip editor, candidate card, SMS attachment bubble | Business rules |

**Money math** stays in `domain/money`. **Dates** stay in `domain/dates` (date-fns only). **Transaction Save** reuses the existing create path — extend it; do not fork a second ledger writer.

## Coding principles (all Phase B tickets)

Apply **`/clean-maintainable-code`** pragmatically:

1. **Libraries first** — Do not hand-roll SMS amount/date parsing, notification plumbing, or permission flows when a maintained Expo/Android-friendly package fits. Compare candidates; wrap behind a narrow seam. Product-owned **keyword gate** stays in `domain/sms` regardless of parser library.
2. **KISS & YAGNI** — Ship the PRD v1 path only. No generic “message ingestion framework”, no iOS stubs that tease features, no Online sync for SMS settings until **11** exists.
3. **Separation of concerns** — Screens stay thin. One **rescan orchestrator** (adapter → domain → storage) shared by Settings, pull-to-refresh, and refresh icon — not three copies.
4. **DRY** — One `SmsCandidateCard`, one chip-editor primitive, one deep-link route into `TransactionForm`. Duplicate once if unsure; extract on the third use.
5. **Fail fast** — Validate persisted SMS settings at the storage boundary (**Zod**). Permission denied and parse failures surface clear user copy; no silent `catch` or dangling `console.log`.
6. **Do not break Phase A** — Manual and recurring transactions unchanged. Extend schema via migration; extend create/update types; do not rewrite transaction form from scratch.

## Soft dependencies (not blockers)

| Phase A ticket | Relationship |
|----------------|--------------|
| **12** Freemium | Ticket **07** stubs create-limit check until **12** ships; SMS Save must call the same hook when **12** exists |
| **11** Online sync | SMS settings sync when Online ships — not required for Phase B SMS v1 |

## Out of scope (all Phase B SMS tickets)

iOS SMS, email parsing, auto-post without form, auto category/payee/notes, open banking, notification-listener-only path, overwriting account opening balance from SMS balance text, fragile custom regex engines when a standard parser library fits.
