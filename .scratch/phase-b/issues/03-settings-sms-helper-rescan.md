# 03 — Settings SMS Helper + Rescan

**What to build:** Android users configure all SMS parsing keywords in one place — Settings → SMS Helper — and run Rescan to populate candidates from the last 100 device SMS.

**Blocked by:** 01 — SMS domain engine + schema seam · 02 — Android SMS capture adapter

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` §§5.1, 7.2, 14.1  
**Clean-code:** `/clean-maintainable-code` · reuse Settings IA patterns from Phase A

## Implementation Decisions

- **One rescan orchestrator:** Single function/hook used by Settings **Rescan** and (in **04**) list refresh — flow: adapter read → `domain/sms` map each message → merge with cancelled fingerprints + saved transaction fingerprints → persist candidate set. **Do not** copy-paste rescan logic into screens.
- **Thin screen:** `app/settings/sms-helper` (or equivalent) composes existing **Screen**, section chrome, and save/load patterns from other Settings tiles. No parse logic in the screen file.
- **Chip editor:** Extract a reusable **chip add/remove** component if not already shared with masters; match Expanager-style UX without forking a second chip system. Prefer extending an existing pill/chip primitive from `ui/components` if one fits.
- **Account list:** Reuse account list loading from existing storage — do not duplicate account CRUD.
- **Save honesty:** Keyword edits persist only after confirmed SQLite write; show load/save errors like **04d** patterns (retry on load failure).
- **Zod:** Validate settings shape on load before rendering editors.
- **Platform:** Hide entire tile + route on iOS via one guard (shared helper from **07** can start here as `isSmsFeatureAvailable()`).
- **KISS:** No candidate list UI in this ticket — only setup + rescan side effect stored for **04**.

## Testing Decisions

- Pure test: rescan orchestrator with mocked adapter messages + domain output → correct candidate persistence and exclusion of saved fingerprints.
- Manual: edit chips, rescan on device, verify candidates update in storage.

## Acceptance criteria

- [ ] **Settings → SMS Helper** is the **only** surface for keyword setup (no filter editors on Home or account screens)
- [ ] SMS Helper tile and screen hidden on iOS
- [ ] Global keyword chip groups editable: expense, income, skip, currency, and optional helper groups per PRD §5.1 (merchant prefix, balance prefix, exclude account numbers)
- [ ] Sensible Indian defaults present on first open; user can add/remove chips (Expanager-style chip UX)
- [ ] Account keyword section lists all user accounts; each account supports multiple “must contain” chips; persisted per account
- [ ] **Rescan** button reads last 100 SMS via adapter, runs domain pipeline through shared orchestrator, stores current candidate set; excludes SMS whose fingerprints are already linked to saved transactions
- [ ] Rescan respects cancelled fingerprints from storage until a later rescan restores unmatched cancelled items (ticket **04** lists)
- [ ] Permission prompt flows when needed; clear message if permission missing
- [ ] Settings IA matches existing app patterns (tile on Settings root or appropriate group)
- [ ] Rescan logic is not duplicated in screen components
