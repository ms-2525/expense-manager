# 11 — Online auth + §7.2.1 sync + full-mirror cache + one device

**PRD:** A10 · §§7.2, 7.2.1, 6.2.2, 27 (full incl. account_types), 27.17, device_session §27.3  
**Blocked by:** 01 — App shell; 02 — Database; 05 — Transactions (enough Offline product to sync)  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.13**

## Problem Statement

Online users need a cloud account, safe multi-session policy (one active device), and a phone cache for view-only when offline. Sync timing must be explicit so data never “looks saved” when it is not.

## Solution

Email/password auth (Supabase). **§7.2.1 locked sync:** every successful change pushes cloud-first then updates SQLite cache; full pull on launch/foreground/back-online/login; full mirror (no size/age trim); no timer sync; no offline-edit queue. Offline Online-mode: view-only + banner; read-only export allowed. One active device with UI when replaced. Offline mode users unchanged (no Supabase day-to-day).

## User Stories

1. As an Online user, I want to sign up and log in with email/password, so that my ledger lives in the cloud.
2. As an Online user, I want forgot password, so that I can recover access.
3. As an Online user, I want logout that does not show another person’s cache, so that privacy holds.
4. As an Online user with internet, I want every save to reach the cloud before success, so that I trust the books.
5. As an Online user, I want the phone cache updated after each successful save, so that offline view stays current.
6. As an Online user opening the app online, I want a full pull, so that the phone matches the server.
7. As an Online user coming back online, I want a full pull, so that I am not editing on a stale snapshot when practical.
8. As an Online user without internet, I want to view my last cache only, so that I can still read history.
9. As an Online user offline, I must not be able to add/edit/import mutating data, so that I never invent a second ledger.
10. As an Online user offline, I want read-only export of cache, so that I can still back up.
11. As a user on a second phone, I want only one active device, so that Phase A avoids merge conflicts.
12. As a user whose session was replaced, I want a clear message, so that I understand why writes stop.
13. As an Offline-mode user, I want no forced cloud, so that phone-only use stays simple.

## Implementation Decisions

- **Library-first (§5.8 / §19.1):** **Supabase** JS client + **TanStack Query** for server state (stack §6.2). Do not invent a custom sync engine, CRDT, or hand-rolled auth client.

### Auth

- Supabase email/password; logout; forgot password.
- RLS: every user table `user_id = auth.uid()` (§27.0).
- Postgres schema mirrors **full §27** column names: **13 tables** including **`account_types`**, and all **`sort_order`** columns on pick lists.

### Sync (§7.2.1 — canonical)

| Event | Behavior |
|-------|----------|
| Create/edit/delete (online) | **1)** Supabase write **2)** if OK, update SQLite **3)** then success UI. On fail: visible error; stay on form; do not leave cache ahead of cloud |
| Excel import (online) | All-or-nothing to cloud then refresh cache |
| App launch / foreground with network | Full pull → SQLite full mirror |
| Network returns while app open | Full pull |
| Login / session switch | Pull replace cache; never reuse another user’s cache |
| Logout | Clear or isolate cache |
| Idle | No timer background sync |
| Online mode, no network | No push; view-only; no offline-edit queue |

### Cache

- Full mirror of user ledger after last successful sync; **no** 10 MB / age drop.
- View-only banner when Online without network; mutating ops blocked; read-only export allowed.

### Devices

- `device_session`: one `is_active` per user; UI explains replacement.

### Architecture

- `storage/cloud`, `storage/mode` adapter; TanStack Query for server state.
- Offline mode path: SQLite only; success after SQLite OK.

## Testing Decisions

- Mode adapter selects local vs cloud; Online offline blocks writes; push order cloud-then-cache; pull replaces mirror.
- Integration tests where practical; mock Supabase if needed.

## What to build (demoable)

Online mode end-to-end: auth, §7.2.1 sync, view-only offline cache, one device.

## Acceptance criteria

- [ ] Supabase auth: sign up, login, logout, forgot password
- [ ] Postgres mirror of **full §27** (incl. `account_types` + `sort_order` columns) with RLS by user
- [ ] **§7.2.1 push:** each successful change is cloud then SQLite cache; success UI only after cloud OK
- [ ] On cloud failure: visible error; form retained; cache not ahead of cloud
- [ ] **§7.2.1 pull:** full mirror on launch, foreground, back-online, login
- [ ] Pull fail: keep last good cache; clear “couldn’t refresh” messaging
- [ ] Full-mirror cache; no size/age trim of old txs
- [ ] No periodic timer sync; no offline-edit outbox
- [ ] Online without network: view-only + banner; no mutating add/edit/import; read-only export allowed
- [ ] One active device policy + UI message when session replaced
- [ ] Logout clears/isolates cache
- [ ] Offline mode path unchanged (no forced cloud day-to-day)

## Out of Scope

Offline editing in Online mode; multi-writer merge; CRDT; Offline→Online migration wizard; social logins (Apple/Google).

## Further Notes

Implements PRD acceptance items for Online edit-with-network, sync, save honesty, full mirror, one device.
