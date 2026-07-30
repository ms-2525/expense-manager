# PRD — SMS Transaction Helper (Android)

**Product:** Personal Expense / Finance Manager (working title)  
**Feature:** SMS-based transaction capture (Expanager-style)  
**Document version:** 1.0  
**Status:** **Product locked** (grilled with owner). **Not Phase A** — implement in **Phase B (Intelligence)** after core ledger is solid.  
**Platform:** **Android only**  
**Canonical parent:** `PRD/PRD.md` (master PRD)  
**Reference UX (inspiration, not production code):**  
- `Sms helper_expanager screenshot.jpg` — global keyword chip settings  
- `SMS screen to add transaction from sms.jpg` — candidate list (Add / Cancel)  
- `Reference Expanager screen for just sms added to transaction.jpg` — SMS body on edit form  

**Conflicts:** This document owns **SMS behaviour**. Master PRD owns money rules, freemium row limits, transaction form fields, and Phase A schema. Where SMS needs new columns or status values, this PRD specifies them; implementers amend master §27 when the SMS slice ships.

---

## 0. Document policy

| Rule | Decision |
|------|----------|
| Coding | **Do not implement** until owner explicitly approves this feature slice |
| Phase | **Phase B** — not Phase A |
| Parent PRD | Master `PRD/PRD.md` remains product source for non-SMS rules |
| As-built | When shipped, update `docs/IMPLEMENTATION.md` in the same change |
| Vague later changes | Re-clarify against **this** file + master PRD before coding |

---

## 1. Executive summary

After a bank/UPI/card SMS arrives on an Android phone, the user can turn it into a **normal ledger transaction** with:

- **Amount** and **date** pre-filled from the SMS (when parseable)
- **Account** pre-filled when the app can match the SMS to one account
- **Full SMS text attached** to the transaction (expandable on the form)
- User completes **all other fields** the same way as a manual entry (category, payee, payment mode, tags, remarks, etc.)
- **Save** creates one normal transaction row (`status = sms` while SMS remains attached)

**Not** a second ledger system. **Not** auto-post without a form. **Not** email parsing (out of scope here).

---

## 2. Goals and non-goals

### 2.1 Goals

| Goal | Detail |
|------|--------|
| Fast capture after pay | Live notification → Add form; backlog via Home / account SMS lists |
| User control of filters | Keyword chips in **Settings → SMS Helper** only |
| Account-aware lists | Global list on Home; filtered list inside each account |
| Honest books | Same validation as manual; freemium counts every saved row |
| Recoverable mistakes | Cancel hides candidates; rescan can restore; detach SMS → manual |

### 2.2 Non-goals (this PRD)

| Out of scope | Notes |
|--------------|--------|
| iOS SMS inbox / live SMS | Apple restriction; hide feature on iOS |
| Email / Gmail / Outlook parsing | Separate future PRD if needed |
| Auto-save without form | Always open form; user Saves |
| Auto-fill notes / merchant / payee from SMS | User fills manually |
| Open banking / Account Aggregator | Not this feature |
| Notification-listener-only (no SMS read) as v1 path | v1 uses SMS read; may revisit for Play policy |
| Phase A implementation | Core ledger first |

---

## 3. Glossary

| Term | Meaning |
|------|---------|
| **SMS candidate** | A phone SMS that passed global filters and is waiting for Add or Cancel (not yet a ledger row) |
| **Global SMS list** | All current candidates (Home header SMS icon) |
| **Account SMS list** | Candidates for one account (account screen SMS icon), using that account’s keyword chips |
| **SMS Helper (Settings)** | **Only** place to configure all parsing keywords (global + per-account) and Rescan |
| **Global keywords** | Expense / income / skip / currency (and related) chips that apply to all SMS |
| **Account keywords** | Per-account “must contain” chips; match if SMS body contains **any** chip text |
| **SMS attachment** | Full raw SMS body stored on a transaction while source is SMS |
| **Source / status** | `manual` \| `sms` \| `recurring` (and later `ai` if ever). Shows how the row was created / whether SMS is attached |
| **Rescan** | Read last **100 SMS** on device; rebuild candidates that match rules |

---

## 4. Platform and permissions

| Rule | Decision |
|------|----------|
| OS | **Android only** |
| iOS | **Hide** SMS Helper tile, Home SMS icon, account SMS icon — no tease |
| SMS access | Read inbox / receive as needed for scan + live path (implementation detail) |
| Permission denied | SMS list screens: **empty state** + short explanation + **Open system settings** button |
| Offline | Fully local; works Offline mode (device SMS + SQLite) |
| Online mode | Same on device; normal Online save honesty when user Saves a transaction |

**Play Store note (implementer):** `READ_SMS` is restricted. Product accepts Android SMS-read path; store declaration / policy review is a release checklist item, not a product redesign of this PRD.

---

## 5. Information architecture

### 5.1 Settings (setup only)

```
Settings
  └── SMS Helper          ← single tile for ALL parsing setup
        ├── Global keyword chips (expense, income, skip, currency, …)
        ├── Account keywords (list of accounts → chips each)
        └── Rescan (last 100 SMS)
```

| Rule | Decision |
|------|----------|
| Keyword setup location | **Only** Settings → **SMS Helper** |
| Not on Home / account screens | No filter editors there |
| Chip UX | Add/remove chips (Expanager-style), same spirit as reference screenshot |
| Defaults | Ship sensible Indian defaults for expense / income / skip / currency; user can edit |

**Global chip groups (v1 target, aligned to Expanager Helper Settings):**

1. Keywords for **expense** messages  
2. Keywords for **income** messages  
3. Text before/after **currency** value (e.g. `INR`, `₹`, `Rs`)  
4. Text preceding **merchant** (optional group; does **not** auto-fill payee/remarks — may help future parse quality only)  
5. **Skip / ignore** keywords (defaults e.g. otp, due, minimum due, ignore if — exact seed list at implement time)  
6. Text before **account balance** (optional parse helper; does not rewrite opening balance)  
7. **Exclude** SMS with these account numbers (optional)  

**Account keywords (inside same SMS Helper):**

- List all user accounts  
- Each account: multiple chips — SMS matches account if body contains **any** chip (case-insensitive recommended)  
- Examples: `HDFC`, `XX1234`, bank short codes  

### 5.2 Day-to-day capture (no setup)

| Entry | Opens |
|-------|--------|
| **Home header SMS icon** | Global candidate list |
| **Account transactions screen SMS icon** | That account’s candidate list |

No other setup UI on those screens — only list, refresh, Add, Cancel.

---

## 6. Parsing pipeline

```
Phone SMS (last 100 on rescan, or new SMS on live)
        │
        ▼
Skip if any SKIP keyword matches
        │
        ▼
If any EXPENSE keyword → type guess = expense
Else if any INCOME keyword → type guess = income
Else → not a candidate
        │
        ▼
Extract amount (using currency chips) and date
        │
        ▼
Match accounts via account keyword chips (any)
        │
        ▼
Candidate list(s) / live notification rules
```

### 6.1 Expense vs income conflict

If **both** expense and income keywords match → **expense wins** (type guess = expense).  
User can switch type on the form before Save.

### 6.2 Amount

| Outcome | Behaviour |
|---------|-----------|
| Amount parsed | Show on card; pre-fill form; live notify allowed (if other rules pass) |
| Amount **not** parsed | Still a candidate; badge **“Amount not detected”**; form amount blank; **no live notification** |

### 6.3 Date

| Priority | Rule |
|----------|------|
| 1 | Date found **in SMS text** |
| 2 | Else **SMS received** date/time on the device |
| 3 | Never leave date blank for a normal candidate when received time exists |

### 6.4 What is never auto-filled from SMS

- Category, subcategory  
- Payee, payment mode, tags  
- Remarks / notes  
- Merchant extraction into any field  

User fills these like a manual transaction.

### 6.5 Account match (for labels and pre-fill)

| Match result | Home “Bank” label | Add form account |
|--------------|-------------------|------------------|
| Exactly **one** account’s chips match | That **account name** | Pre-selected |
| **Two or more** match | **“Multiple matches”** | Blank — user selects |
| **None** match | **“No match found”** | Blank — user selects |

**Inside an account’s SMS list:** Add always pre-selects **that** account (user opened from that account), regardless of global multi/none label.

### 6.6 Empty account chips

If an account has **zero** account-keyword chips → that account’s SMS list shows the **same pool as global** candidates (all transaction-like SMS). Convenient; user should add chips to filter.

### 6.7 Duplicates (flag only)

| Rule | Decision |
|------|----------|
| Condition | Same **calendar date** + same **amount** |
| UI | Badge e.g. **“Possible duplicate”** |
| Action | User may still **Add** or **Cancel** either candidate |
| No auto-merge / auto-hide | — |

---

## 7. Candidate list UI

### 7.1 Card content

| Element | Rule |
|---------|------|
| Amount | Parsed value, or amount-not-detected state (expense/income colour language as rest of app) |
| Date | Per §6.3 |
| Bank label | **Home global only** — §6.5 |
| SMS preview | **2 lines** of body |
| Expand | **Tap card** → full SMS; **tap again** → collapse to 2 lines |
| Badges | Possible duplicate; amount not detected |
| Actions | **Cancel** \| **Add** (tap); **long-press Add** → transfer mode on form |

### 7.2 Refresh / rescan

| Trigger | Behaviour |
|---------|-----------|
| Settings → SMS Helper → **Rescan** | Scan last **100 SMS** total; keep those that pass filters |
| SMS list **pull-to-refresh** | Same scan |
| SMS list **refresh icon (top-right)** | Same scan |
| Opening the list alone | **Does not** auto-scan |

Scan scope: **last 100 SMS messages** on the device (not “100 days”). From those, keep only transaction-like candidates.

### 7.3 Cancel

| Action | Effect |
|--------|--------|
| Cancel on candidate | Remove from global and account lists |
| Rescan | May bring cancelled SMS back if still in last 100 and still matches rules |

### 7.4 After successful Save from a candidate

- Candidate leaves lists (not easy double-add)  
- Transaction stored with `status = sms` and full SMS body attached  
- Counts as freemium row  

### 7.5 Permission empty state

No SMS permission → empty list + copy + **Open system settings** (both Home and account SMS screens).

---

## 8. Live notification (real-time)

| Rule | Decision |
|------|----------|
| When | New SMS arrives that becomes a valid candidate **with parsed amount** |
| Tap notification | Open **Add form** for that SMS (not only the list) |
| No amount | No live notification (§6.2) |
| At freemium limit | Notification may still open form; **block on Save** (§11) |

---

## 9. Add / Edit form (SMS path)

SMS path uses the **same** transaction form as manual entry.

### 9.1 Pre-fill

| Field | Pre-fill |
|-------|----------|
| Type | Expense or income guess (§6.1); transfer via long-press or type switch |
| Amount | If parsed |
| Date (and time if available) | §6.3 |
| Account(s) | §6.5 / §9.3 |
| SMS body | Attached; UI §9.4 |
| Everything else | Empty — user fills |

### 9.2 Type switching

User may switch **Expense ↔ Income ↔ Transfer** freely before Save.  
**Shared field values retain** (amount, date, remarks, payee, tags, payment mode, and account fields that still apply).  
Type-specific validation follows master PRD (category required for income/expense; both accounts for transfer; etc.).

### 9.3 Long-press Add → transfer

| Context | Transfer pre-fill |
|---------|-------------------|
| Type guess **expense** + account known | **Outflow** = that account; inflow blank |
| Type guess **income** + account known | **Inflow** = that account; outflow blank |
| Home global, account not identified | **Both accounts blank**; amount + date filled |
| Hint | Small tip on list (e.g. long-press Add for transfer), Expanager-style |

### 9.4 SMS attachment on the transaction

| Rule | Decision |
|------|----------|
| Storage | Extra field on transaction: full SMS text (see §12) |
| UI | Bubble/block like reference Expanager edit screen |
| Collapse | Show **first 2 lines**; **tap** expands full SMS; **tap** collapses |
| Not remarks | Separate from user remarks/notes |
| Remove SMS | User can detach; then `status` → **`manual`**; body cleared; other fields unchanged |
| Re-offer after detach | **Not** automatic; cancelled/consumed handling stays simple (rescan does not specially revive “used” SMS unless still unmatched in last 100 — implementer: fingerprint so **saved** SMS do not reappear; **detached** may reappear on rescan if fingerprint no longer linked) |

**Fingerprint (implementer):** Stable id from device SMS id and/or hash of body+receivedAt so Save removes from candidates and rescan does not recreate an already-linked row.

### 9.5 Same validation as manual

Category required for income/expense; accounts required per type; freemium on Save; running balance rules unchanged.  
**SMS does not invent category** — user picks a real category (Food, Office, …). Source label **SMS** is **status**, not the category master name.

---

## 10. Source / status

| Status | When |
|--------|------|
| `manual` | Typed/imported; or SMS **detached** after save |
| `sms` | Saved from SMS helper **with** SMS still attached |
| `recurring` | From recurring template (master PRD) |
| `ai` | Reserved later; not this PRD |

Import remains `manual` (master PRD).

---

## 11. Freemium

Aligns with master freemium direction; SMS-specific:

| Rule | Decision |
|------|----------|
| What counts | **Every transaction row** in the database (manual, SMS, import, recurring, …) |
| Free max | Config e.g. **100** rows (`lifetime_creates_limit` / row-count policy per master PRD) |
| Delete | Hard-delete row → slot free |
| At limit | Form may open from SMS; **block on Save** with same message as manual add |

---

## 12. Data model (SMS additions)

Amend master §27 when implementing. Conceptual:

### 12.1 `transactions` (additions / clarifications)

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `status` | TEXT | Yes | Include **`sms`**: `manual` \| `recurring` \| `sms` (\| later `ai`) |
| `sms_body` | TEXT | No | Full raw SMS when attached; **null** if none / detached |
| `sms_received_at` | TEXT/timestamptz | No | Optional: device received time for audit |
| `sms_fingerprint` | TEXT | No | Dedupe / candidate link; unique per user when set |

**Not stored as generic attachments** in Phase B SMS — only this SMS text field (attachments PRD remains separate).

### 12.2 SMS helper settings (local; profile or dedicated tables)

Store globally:

- Expense / income / skip / currency / optional helper chip lists (JSON or child table)  
- Per-account keyword lists (account_id → list of strings)  
- Cancelled fingerprints (optional) for Cancel-until-rescan behaviour  

Exact table split is implementer choice; must survive Offline and Online sync when Online mode exists (same user settings story as other profile prefs).

### 12.3 Candidates

Candidates may be **ephemeral** (recomputed on rescan) or cached in SQLite. Product requires:

- List consistency after Cancel / Save / Rescan  
- No duplicate ledger rows from the same fingerprint  

---

## 13. Module seams (clean architecture)

| Module | Responsibility |
|--------|----------------|
| Capture adapter (Android native) | Read last N SMS; listen for new SMS; permissions |
| `domain/sms` (or similar) | Pure: filter keywords, type guess, amount/date extract, account match, fingerprint, duplicate flag |
| `storage/local` | Settings chips, candidates cache if any, transaction `sms_*` fields |
| UI | Settings SMS Helper; Home/account lists; form SMS bubble; notification entry |

Money math stays in existing `domain/money`. Transaction create reuses existing create path + freemium check.

**Library note:** Prefer a maintained SMS text helper (e.g. `transaction-sms-parser`) **behind** domain API if it fits; keyword gate remains product-owned. Do not couple UI to a library.

---

## 14. Workflows (acceptance-oriented)

### 14.1 First-time setup

1. User opens **Settings → SMS Helper**  
2. Reviews/edits global chips (defaults present)  
3. Opens account list inside helper; adds chips per bank (e.g. `HDFC`, last-4)  
4. Grants SMS permission when prompted  
5. Taps **Rescan**  

### 14.2 Add from account

1. Home → account → SMS icon  
2. Sees filtered candidates (or all if no chips)  
3. Optional: expand SMS, Cancel junk  
4. Add → form pre-filled amount/date/account → user fills category etc. → Save  
5. Row appears in ledger; `status = sms`; SMS bubble on edit  

### 14.3 Add from Home global

1. Home header SMS icon  
2. Bank label shows match state  
3. Add → account pre-filled only if exactly one match  

### 14.4 Live pay

1. User pays; bank SMS arrives  
2. Notification (amount known)  
3. Tap → Add form → Save  

### 14.5 Detach SMS

1. Edit transaction → remove SMS  
2. `sms_body` null; `status = manual`  

---

## 15. Acceptance checklist

- [ ] SMS UI hidden on iOS  
- [ ] Settings → SMS Helper is only keyword setup surface  
- [ ] Home + account SMS icons only open candidate lists (+ refresh)  
- [ ] Global filters: expense / income / skip; expense wins on dual match  
- [ ] Account chips: match any; empty chips = show all global candidates on that account list  
- [ ] Rescan = last 100 SMS; refresh icon + pull-to-refresh; no scan on mere open  
- [ ] Cancel hides; rescan can restore unmatched cancelled  
- [ ] Duplicate flag: same date + amount only  
- [ ] No amount: list + badge; no live notify  
- [ ] Date: text then received  
- [ ] No auto notes/payee/merchant  
- [ ] Form type switch expense/income/transfer retains shared fields  
- [ ] Long-press Add → transfer pre-fill rules  
- [ ] Notification → Add form  
- [ ] Save attaches full SMS; 2-line expand UI; status `sms`  
- [ ] Detach → manual + clear body  
- [ ] Freemium: every row counts; block on Save at limit  
- [ ] Permission denied: empty + open settings  
- [ ] Home bank label: account name / Multiple matches / No match found  
- [ ] IMPLEMENTATION.md updated when shipped  

---

## 16. Out of scope (explicit)

Email parsing, iOS SMS, auto-post, auto category/payee/notes, open banking, using SMS available-balance to overwrite account opening balance, multi-device SMS sync, Phase A delivery.

---

## 17. Decision log (grill freeze)

| # | Lock |
|---|------|
| Inspiration | Expanager (Android) |
| Shape | Global list on Home + per-account list |
| Setup location | **Settings → SMS Helper only** |
| Capture entry | Home SMS icon + account SMS icon only |
| Global chips | Full Expanager-style set; defaults + editable |
| Account chips | Multiple; match **any**; configured inside SMS Helper |
| Empty account chips | Show all global candidates |
| Unmatched SMS | Home global only (label No match found) |
| Dual keywords | Expense wins |
| Duplicates | Flag only; same date + amount |
| Rescan | Last **100 SMS**; Settings Rescan + list refresh icon + pull-to-refresh |
| Live notify | Yes; open Add form; amount required |
| Form | Normal txn; pre-fill amount/date/account; user fills rest |
| Type switch | Expense / income / transfer; retain fields |
| Long-press Add | Transfer; outflow if expense-like, inflow if income-like |
| Notes from SMS | **No** auto-extract |
| SMS on transaction | Store full body; 2-line expand; removable → status manual |
| Category master | User picks real category; status/source = SMS when attached |
| Amount fail | List + badge; no notify |
| Date | Text then received |
| Bank on Home | Matched account name; Multiple matches; No match found; user picks account on Add if not unique |
| Permission | Empty + open settings |
| Platform | Android only |
| Freemium | All DB txn rows; e.g. 100 free; delete frees; block on Save |
| Phase | B (Intelligence), not A |

---

## 18. Document history

| Version | Notes |
|---------|--------|
| **1.0** | Initial lock from owner grill; Expanager-aligned SMS helper; referenced from master PRD v4.16 |

---

## 19. Related documents

| Doc | Role |
|-----|------|
| `PRD/PRD.md` | Master product PRD; Phase B pointer; status enum; freemium |
| `PRD/design-app.md` | Visual mood (dark finance) |
| `docs/IMPLEMENTATION.md` | As-built when SMS ships |
| Reference JPGs in repo root | Expanager UX inspiration only |
