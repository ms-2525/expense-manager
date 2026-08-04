# 04 — Candidate lists (Home + account)

**What to build:** Users browse SMS candidates from Home (global) and from an account’s ledger (filtered), refresh the scan, cancel junk, and see honest empty/permission states — without adding to the ledger yet.

**Blocked by:** 01 — SMS domain engine + schema seam · 02 — Android SMS capture adapter · 03 — Settings SMS Helper + Rescan

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` §§5.2, 6.5–6.7, 7.1–7.5  
**Clean-code:** `/clean-maintainable-code` · DRY list UI · reuse EmptyState / Screen

## Implementation Decisions

- **Shared list UI:** One **`SmsCandidateCard`** (or equivalent) used by Home global list and account filtered list — only the data source / bank-label rule differs. One list screen component with `mode: 'global' | 'account'` if that stays simpler than two files.
- **Rescan:** Pull-to-refresh and header refresh icon call the **same orchestrator** from ticket **03** — never a second implementation.
- **Filtering:** Account-list filter (chips vs show-all-global) is a **pure filter** over stored candidates in `domain/sms` or a tiny helper — not a second parse pass.
- **Cancel:** Persist cancelled fingerprint via storage API from **01**; update list from storage — no in-memory-only cancel that rescan ignores.
- **Empty states:** Reuse **`EmptyState`** + existing button chrome. **Open system settings** via `Linking.openSettings()` (or platform helper) — do not hand-roll settings deep links per screen.
- **Icons:** **Ionicons** only (already in app) for SMS header icons — no embedded SVGs.
- **Ledger header:** Add SMS icon to account ledger via `useLayoutEffect` / stack options pattern already used on that screen — keep ledger file from becoming a god file; extract SMS list route to its own screen.
- **Navigation:** Dedicated routes for global vs account candidate lists (query param or dynamic segment) so **06** can deep-link to Add later.
- **KISS:** Add / long-press Add may navigate to a placeholder or no-op until **05** — do not build a second form stub.

## Testing Decisions

- Pure tests for account-list filter rules (zero chips → global pool; chips → any-match).
- Manual smoke: permission denied empty state, refresh, cancel, expand/collapse card.

## Acceptance criteria

- [ ] **Home header SMS icon** (Android only) opens global candidate list
- [ ] **Account ledger SMS icon** (Android only) opens that account’s candidate list
- [ ] Opening a list alone does **not** auto-scan; user refreshes explicitly
- [ ] Pull-to-refresh and top-right refresh icon both trigger the same rescan orchestrator as Settings → Rescan (last 100 SMS)
- [ ] Card shows parsed amount (or amount-not-detected state), date, 2-line SMS preview; tap card expands full body; tap again collapses
- [ ] Badges: “Amount not detected” when applicable; “Possible duplicate” when same calendar date + same amount as an existing transaction
- [ ] **Home global list only:** bank label shows matched account name, “Multiple matches”, or “No match found” per PRD §6.5
- [ ] **Account list:** if account has zero keyword chips, show same pool as global candidates; if chips exist, filter to SMS matching any of that account’s chips
- [ ] **Cancel** removes candidate from both global and account views until rescan may restore it
- [ ] **Add** and **long-press Add** visible; wire fully in ticket **05**
- [ ] No SMS permission: empty state + short explanation + **Open system settings** button
- [ ] iOS: no SMS icons anywhere
- [ ] Global and account lists share one card component — no duplicated card markup
