# Expense Manager

Personal finance app (Phase A). Product rules live in `PRD/PRD.md` (**v4.13**). Design: `PRD/design-app.md` (Phase A overrides at bottom) + §28. Implementation tickets: `.scratch/phase-a/` (aligned to v4.13; **library-first**).

## Stack

Expo (React Native) · TypeScript · Expo Router · NativeWind · expo-sqlite (ticket 02+) · Supabase (ticket 11+)

## Run on Android (Expo Go)

1. Same Wi‑Fi as your laptop.
2. From this folder:

```bash
npm start
```

3. Scan the QR code with Expo Go.

If PowerShell blocks `npm` scripts, use `npm.cmd start` or enable scripts for your user.

## Scripts

| Command | Purpose |
|---------|---------|
| `npm start` | Expo dev server |
| `npm test` | Unit tests |
| `npm run typecheck` | TypeScript check |

## Ticket order

**Done in code:** 01 (shell + mode + theme), 02 (SQLite schema + money helpers), 03 (accounts CRUD).  
**Next:** 04 masters (Global) + Others. **Supabase is not required until ticket 11.**
