# PRD — SMS Transaction Helper (Android)

**Product:** Personal Expense / Finance Manager (working title)  
**Feature:** SMS-based transaction capture (Expanager-style)  
**Document version:** 1.5  
**Status:** **Product locked** (grill freeze v1.5 for implementation). Schema prep (`status=sms` + `sms_body`) is already in the codebase. Full helper UI/parser ships via ticket **14**.  
**Prototype:** `prototype/sms-helper/` (throwaway; screen **8** = Android system-tray notification shape)  
**Platform:** **Android only**  
**Canonical parent:** `PRD/PRD.md` (master PRD)  
**Reference UX (inspiration, not production code):**  
- `Sms helper_expanager screenshot.jpg` — global keyword chip settings  
- `SMS screen to add transaction from sms.jpg` — candidate list (Add / Cancel)  
- `Reference Expanager screen for just sms added to transaction.jpg` — SMS body on edit form  

**Conflicts:** This document owns **SMS behaviour**. Master PRD owns money rules, freemium row limits, transaction form fields, and schema inventory. Master §27 already allows `status=sms` and nullable `sms_body` on transactions. Fingerprint / sync watermark live in a **separate SMS store**, not on the transaction row.

---

## 0. Document policy

| Rule | Decision |
|------|----------|
| Coding | **Do not implement** the helper UI/parser until owner explicitly approves this feature slice |
| Schema prep | `transactions.status` includes `sms`; `sms_body` nullable — already in code |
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

**Everyday capture:** live path handles **one** new SMS at a time (optional notification). When the app was dead and the user opens it again, an **incremental catch-up** reads only SMS since the last sync watermark (plus a small overlap). **Cancel** stays cancelled on catch-up/live; **Full Rescan** can bring cancelled back (last **90 days**, max **100 SMS**). **Saved/attached** SMS never re-suggest while still linked. Boot auto-start after reboot is **not** required.

**Not** a second ledger system. **Not** auto-post without a form. **Not** email parsing (out of scope here).

---

## 2. Goals and non-goals

### 2.1 Goals

| Goal | Detail |
|------|--------|
| Fast capture after pay | Live notification → Add form; backlog via Home / account SMS lists |
| User control of filters | Keyword chips in **Settings → Intelligence → SMS Helper** only |
| Account-aware lists | Global list on Home; filtered list inside each account |
| Honest books | Same validation as manual; freemium counts every saved row |
| Recoverable mistakes | Cancel hides on catch-up / live; **Full Rescan** restores cancelled within the scan window; detach → manual + may re-suggest; saved/attached never double-add |
| Survive app kill | Opening the app again catch-up-syncs from last sync → now so missed bank SMS appear |

### 2.2 Non-goals (this PRD)

| Out of scope | Notes |
|--------------|--------|
| iOS SMS inbox / live SMS | Apple restriction; hide feature on iOS |
| Email / Gmail / Outlook parsing | Separate future PRD if needed |
| Auto-save without form | Always open form; user Saves |
| Auto-fill notes / merchant / payee from SMS | User fills manually |
| Open banking / Account Aggregator | Not this feature |
| Notification-listener-only (no SMS read) as v1 path | v1 uses SMS read; may revisit for Play policy |
| Boot / OEM auto-start after reboot | **Not required** — catch-up runs when the user opens the app again |
| Live path full inbox re-query | Live handles **one** SMS only; no sync-from-watermark on each notification (battery) |

---

## 3. Glossary

| Term | Meaning |
|------|---------|
| **SMS candidate** | A phone SMS that passed global filters and is waiting for Add or Cancel (not yet a ledger row) |
| **SMS inbox** | **One shared screen** for candidates. Opened from Home (all candidates) or from an account (that account’s pool). Same chrome, cards, actions — only the **scope** / subtitle changes |
| **SMS Helper (Settings)** | **Only** place to configure all parsing keywords (global + per-account) and Full Rescan |
| **Global keywords** | Expense / income / skip / currency (and related) chips that apply to all SMS |
| **Account keywords** | Per-account “must contain” chips; match if SMS body contains **any** chip text |
| **SMS attachment** | Full raw SMS body stored on a transaction while source is SMS (`sms_body`) |
| **Source / status** | `manual` \| `sms` \| `recurring` (and later `ai` if ever). Shows how the row was created / whether SMS is attached |
| **Fingerprint** | Stable id for one phone SMS (device SMS id and/or hash of body + receivedAt). Stored in the **SMS store**, not on the transaction row |
| **Fingerprint state** | Per user + fingerprint only (global): **cancelled** or **added** (still linked to a txn). Drives hide/show everywhere |
| **Last SMS sync** (`last_sms_sync_at`) | Watermark of the last successful inbox catch-up (or advanced by live after handling one SMS) |
| **Catch-up sync** | On **every app foreground**: read SMS with received time after last sync minus **15 minutes** overlap; honor cancelled/added; then advance watermark |
| **Full Rescan** | Settings / list refresh: read SMS from the last **90 days**, capped at **100** messages (newest first); rebuild candidates; **clear cancelled** (may reappear); **keep** added hidden while still linked |
| **Live path** | System delivers one new SMS → parse that message only → if amount known, post **system notification** (title/body §8) → advance watermark for that message |
| **Pending badge** | Numeric count of current pending candidates for that doorway (Home = all; account = filtered) |

---

## 4. Platform and permissions

| Rule | Decision |
|------|----------|
| OS | **Android only** |
| iOS | **Hide** SMS Helper tile, Home SMS icon, account SMS icon — no tease |
| SMS access | Read inbox / receive as needed for catch-up, Full Rescan, and live path |
| When to ask | First time user opens **SMS inbox** or **SMS Helper** |
| Ask flow | **1)** In-app popup: SMS permission is required → **Yes** / **No**. **2)** Yes → Android **system** permission dialog. **3)** No or system Deny → inbox empty state (permission not present) + Open settings |
| SMS Helper status | Always show whether SMS permission is **granted** or **not** |
| Foreground without permission | Soft **banner/toast** that permission is needed (in addition to empty states) |
| Offline | Fully local; works Offline mode (device SMS + SQLite) |
| Online mode | Same on device; normal Online save honesty when user Saves a transaction |

**Play Store note (implementer):** `READ_SMS` is restricted. Product accepts Android SMS-read path; store declaration / policy review is a release checklist item, not a product redesign of this PRD.

---

## 5. Information architecture

### 5.1 Settings (setup only)

Settings root places SMS under the **Intelligence** group (purple accent), same pattern as `prototype/sms-helper/` and master PRD §12.10. **Recurring** (Phase A) is the other tile in that group.

```
Settings
  └── Intelligence                    ← purple section (with Recurring)
        └── SMS Helper                ← single tile for ALL parsing setup
              ├── Global keyword chips (expense, income, skip, currency, …)
              ├── Account keywords (list of accounts → chips each)
              └── Full Rescan (last 90 days ∩ max 100 SMS; clears cancelled; keeps added)
```

| Rule | Decision |
|------|----------|
| Keyword setup location | **Only** Settings → **Intelligence → SMS Helper** |
| Settings group | **Intelligence** (shared with Recurring templates) |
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
| **Home header SMS icon** | **SMS inbox** — scope = **all** candidates; badge = pending count (all) |
| **Account transactions screen SMS icon** | **Same SMS inbox screen** — scope = **that account** (filter §6.6); badge = pending count for that filter |

**One screen, two doorways** — do not build a second inbox UI.

| Shared on both entries | Scope-only differences |
|------------------------|-------------------------|
| Title **SMS inbox**; sync strip; Full Rescan ↻; settings ⚙; tip bars; card layout (amount, date tags, account pill, full SMS, badges, Cancel / Add) | Subtitle: **All candidates** vs **account name** |
| | List filter: §6.6 |
| | Add pre-fill: §6.5 global rules vs **always** that account |
| | Cancel / Added fingerprints: **always global** (hide everywhere) |

No other setup UI on those screens — only list, refresh, Add, Cancel.

---

## 6. Parsing pipeline

```
Phone SMS (catch-up window / last 90 days ∩ max 100 on Full Rescan / one SMS on live)
        │
        ▼
Skip if fingerprint is cancelled (catch-up / live only) or added (still linked — all paths)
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

### 6.6 Account-scoped inbox filter (replaces “empty = show all”)

Candidates must already pass skip / expense-or-income (§6 pipeline). Then:

| Account keyword setup | Show in that account’s inbox |
|-----------------------|------------------------------|
| Account **has** one or more keyword chips | SMS that match **this account’s** chips (expense/income already required) |
| Account has **zero** keyword chips | SMS that match **no account’s** chips (**No match found** / unmapped only) |

Home inbox shows **all** candidates (Unique / Multiple / No match) that passed the global pipeline, are not **added** (still linked), and are not **cancelled** (until Full Rescan clears cancelled).

### 6.7 Duplicates (flag only)

| Rule | Decision |
|------|----------|
| Condition | Candidate’s resolved **calendar date** (§6.3) + **absolute primary amount** + **matched account** all match **either** (a) an existing ledger transaction for this user, **or** (b) another open SMS candidate |
| Account for compare | Use the account that would be used on Add: unique chip match, or the account list’s account when opened from that account. If Home shows **Multiple matches** / **No match found** (no single account), duplicate flag uses **amount + date only** (cannot require account) |
| Amount compare | Same minor units after parse (abs). Sign/type need not match for the flag |
| UI | Purple badge **“Possible duplicate”** on the candidate card (not a hard block) |
| Action | User may still **Add** or **Cancel** |
| No auto-merge / auto-hide | Fingerprint Cancel/Add is separate — this badge is only a warning |

---

## 7. Sync, candidates, and list actions

### 7.0 Sync model (everyday vs Full Rescan)

Three paths — do **not** conflate them:

| Path | When | What is read | Watermark | Cancelled / added |
|------|------|--------------|-----------|-------------------|
| **Live** | New SMS while listener alive | **That one** SMS only | Advance to at least that SMS’s **receivedAt** (`max(current, receivedAt)`) after handle | Honor cancelled/added; do **not** re-query full inbox |
| **Catch-up** | **Every app foreground** | SMS with `receivedAt` ≥ last sync − **15 minutes** | Scan gap **first**, then set last sync to “caught up” | **Keep** cancelled hidden; **keep** added hidden while still linked |
| **Full Rescan** | Settings → Rescan; list pull-to-refresh; list refresh icon | SMS with `receivedAt` within the last **90 days**, newest first, **max 100** messages | May refresh watermark after successful full pass | **Clear cancelled** (those SMS may reappear if still in window + match filters); **keep** added hidden while still linked |

**Rules:**

1. **Never** set `last_sms_sync_at` to now **before** reading the gap (would skip missed SMS).  
2. First install / null watermark → one-time window equivalent to Full Rescan (last **90 days**, max **100** SMS), then set watermark.  
3. Boot auto-start after reboot is **not** required. Catch-up runs on **every foreground**.  
4. Catch-up overlap = **15 minutes** before last sync (dedupe via fingerprints).  
5. Live must **not** run catch-up-from-watermark on every notification (battery / overkill).  
6. Candidates are **ephemeral** (recomputed); no `sms_candidates` table in v1.  
7. Full Rescan bounds: **both** last **90 days** and **max 100 SMS** (take the newest messages that satisfy the date window, stop at 100). Either bound alone is not enough.  
8. Full Rescan **is** the “bring cancelled back” path — no separate Clear cancelled control in v1.

### 7.1 Candidate card content

| Element | Rule |
|---------|------|
| Amount | Parsed value, or amount-not-detected state (expense/income colour language as rest of app) |
| Date | Per §6.3 |
| Bank label | **Home global only** — §6.5 |
| SMS preview | **2 lines** of body |
| Expand | **Tap card** → full SMS; **tap again** → collapse to 2 lines |
| Badges | Possible duplicate; amount not detected |
| Actions | **Cancel** \| **Add** (tap); **long-press Add** → transfer mode on form |

### 7.2 Refresh / Full Rescan triggers

| Trigger | Behaviour |
|---------|-----------|
| Settings → SMS Helper → **Rescan** | Full Rescan (§7.0) |
| SMS list **pull-to-refresh** | Full Rescan |
| SMS list **refresh icon (top-right)** | Full Rescan |
| Opening the list alone | **Does not** Full Rescan; may show candidates already known |
| App open / foreground after dead | **Catch-up** (§7.0), not Full Rescan |

Scan scope for Full Rescan: device SMS with `receivedAt` in the last **90 days**, ordered newest first, **stop at 100 messages**. From those, keep transaction-like candidates that are not **added** (still linked). **Cancelled** fingerprints are cleared as part of Full Rescan so matching SMS in that scanned set can return to the list.

### 7.3 Cancel

| Action | Effect |
|--------|--------|
| Cancel on candidate | Remove from **all** lists; store fingerprint **cancelled** (**global** — one row per user+fingerprint) |
| Catch-up / live | Do **not** clear cancelled → stay hidden |
| Full Rescan | **Clear cancelled** fingerprints (for SMS in the scanned set) → may reappear if still matching |
| Does **not** create a transaction | — |

### 7.4 Add / Save from a candidate

| Step | Effect |
|------|--------|
| Add | Opens normal transaction form; SMS attached; pre-fill §9.1 |
| Save success | Row with `status = sms`, `sms_body` = full text; freemium counts |
| Fingerprint | Mark **added** (**global**) + `transaction_id` so candidate cannot reappear **anywhere** while still attached |
| Lists | Candidate leaves all lists |
| Badge | Pending counts drop for Home and any account doorway |

### 7.5 Detach SMS (remove from transaction)

| Step | Effect |
|------|--------|
| User removes SMS bubble on edit | `sms_body` → null; `status` → `manual`; other fields unchanged |
| Fingerprint | Clear **added** mark for that SMS |
| Re-suggest | May appear again on next live / catch-up / Full Rescan if still matches filters |

### 7.6 Permission empty state

No SMS permission → empty list + copy + **Open system settings** (both Home and account SMS screens).

---

## 8. Live notification (real-time)

| Rule | Decision |
|------|----------|
| When | New SMS arrives that becomes a valid candidate **with parsed amount** |
| Work done | Parse **only that SMS**; post local notification; update watermark for that message |
| Not done | No inbox query from last sync → now on each notification |
| Chrome | **Android system notification tray** only (e.g. `expo-notifications`). Collapsed + expandable **BigText** body. **Not** a custom in-app card, Manrope theme, or RemoteViews layout that mimics the app UI |
| Title | **Amount** · **account name** when exactly one account matched · **date** (parsed date, else received date). If account unknown / multiple: omit account name or use short match label (“No match” / “Multiple”) — keep title one line |
| Body | Full **SMS text** (system truncates when collapsed; expand shows remaining text via BigText) |
| Action | Optional system action **Add** (same as tap) → open Add form |
| Tap notification | Open **Add form** for that SMS (not only the inbox list) |
| No amount | No live notification (§6.2); may still appear in candidate list |
| At freemium limit | Notification may still open form; **block on Save** (§11) |
| iOS | No live SMS notification (feature hidden) |

**Example (implementable payload):**

- Title: `− ₹1,299 · HDFC Savings · 31 Jul`  
- Body: `INR 1,299.00 debited from A/c **4821 on 31-Jul-26. Info: UPI/AMAZON PAY INDIA. …`  
- Tap / Add → New transaction form with amount, date, account, SMS attached  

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
| Storage | `sms_body` on transaction (see §12.1) |
| UI | Bubble/block like reference Expanager edit screen |
| Collapse | Show **first 2 lines**; **tap** expands full SMS; **tap** collapses |
| Not remarks | Separate from user remarks/notes |
| Remove SMS | Detach per §7.5 |
| Fingerprint | Lives in SMS store (§12.2), **not** as a column on the transaction |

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

## 12. Data model (SMS)

Same SQLite file as the app (`expense_manager.db`). Ledger columns on `transactions` (§12.1) plus **new SMS helper tables** (§12.2). No second database file.

### 12.1 `transactions` (locked — already in code)

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `status` | TEXT | Yes | `manual` \| `recurring` \| `sms` (\| later `ai`) |
| `sms_body` | TEXT | No | Full raw SMS when attached; **null** if none / detached |

**Not on the transaction row (locked skip):**

| Column | Decision |
|--------|----------|
| `sms_received_at` | **Do not add** |
| `sms_fingerprint` | **Do not add** — fingerprint lives in `sms_fingerprint_state` |

**Not** stored as generic file attachments — only this SMS text field (attachments PRD remains separate).

### 12.2 SMS helper tables (required — not in code yet)

Implement as CREATE TABLE in schema (dev wipe / recreate OK). Names below are canonical.

#### 12.2.1 `sms_sync_state` — catch-up watermark (one row per user)

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `user_id` | TEXT | Yes | PK; REFERENCES `user_profile(id)` |
| `last_sms_sync_at` | TEXT | No | ISO timestamptz (or device epoch ms as TEXT); null = never synced → first Full Rescan window |
| `updated_at` | TEXT | Yes | When watermark last changed |

```
PRIMARY KEY (user_id)
```

#### 12.2.2 `sms_helper_settings` — global keyword chip groups (one row per user)

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `user_id` | TEXT | Yes | PK; REFERENCES `user_profile(id)` |
| `expense_keywords_json` | TEXT | Yes | JSON string array; default seed at first open |
| `income_keywords_json` | TEXT | Yes | JSON string array |
| `skip_keywords_json` | TEXT | Yes | JSON string array |
| `currency_keywords_json` | TEXT | Yes | JSON string array |
| `merchant_keywords_json` | TEXT | Yes | JSON string array (optional group; does not auto-fill payee) |
| `balance_keywords_json` | TEXT | Yes | JSON string array (parse helper only) |
| `exclude_account_numbers_json` | TEXT | Yes | JSON string array |
| `updated_at` | TEXT | Yes | |

```
PRIMARY KEY (user_id)
```

Empty JSON arrays allowed. Seed Indian defaults on first create (exact seed list at implement time).

#### 12.2.3 `sms_account_keywords` — per-account “must contain” chips

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | TEXT | Yes | PK |
| `user_id` | TEXT | Yes | REFERENCES `user_profile(id)` |
| `account_id` | TEXT | Yes | REFERENCES `accounts(id)` ON DELETE CASCADE |
| `keyword` | TEXT | Yes | Chip text; match if SMS body contains any chip for that account |
| `created_at` | TEXT | Yes | |

```
PRIMARY KEY (id)
UNIQUE (user_id, account_id, lower(keyword))
INDEX (user_id, account_id)
```

Zero rows for an account ⇒ that account’s inbox shows **unmapped only** (§6.6) — not the full global pool.

#### 12.2.4 `sms_fingerprint_state` — Cancel / Add memory (**global**)

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `id` | TEXT | Yes | PK |
| `user_id` | TEXT | Yes | REFERENCES `user_profile(id)` |
| `fingerprint` | TEXT | Yes | Stable SMS id (device SMS id and/or hash of body+receivedAt) |
| `state` | TEXT | Yes | CHECK IN (`cancelled`, `added`) |
| `transaction_id` | TEXT | No | Set when `state = added`; REFERENCES `transactions(id)` ON DELETE SET NULL (or clear row on detach) |
| `updated_at` | TEXT | Yes | |

```
PRIMARY KEY (id)
UNIQUE (user_id, fingerprint)
INDEX (user_id, state)
INDEX (transaction_id)
```

**State rules (product):**

| Event | Row effect |
|-------|------------|
| **Cancel** | Upsert `cancelled` for that fingerprint (global — hides everywhere until Full Rescan clears it) |
| **Save from SMS** | Upsert `added` + `transaction_id` (global — no double-add) |
| **Detach SMS** | Clear `added` for that fingerprint / `transaction_id` |
| **Catch-up / live** | Do **not** delete `cancelled` or live `added` |
| **Full Rescan** | **Clear `cancelled`** (so those SMS may reappear if in the scanned 90-day / max-100 set); do **not** clear live `added` |
| **Txn hard-delete** while still `added` | Clear `added` so fingerprint is free again |

No `account_id` on fingerprint rows (grill lock). An `added` fingerprint that is still linked must not reappear as a candidate **anywhere**.

### 12.3 Candidates (ephemeral — v1)

Do **not** create `sms_candidates`. Recompute from device SMS + keywords + fingerprint state when needed (inbox open, after catch-up / Full Rescan / live).

Product requires:

- Cancelled stay hidden on catch-up / live until **Full Rescan** clears cancelled  
- No duplicate ledger rows from the same fingerprint while still **added**

### 12.4 Schema inventory note

When implementing, add the four tables (§12.2.1–12.2.4) to `PHASE_A_TABLES` / master §27 (or keep this satellite as source of truth until merge). Bump `SCHEMA_VERSION` in code; in current **dev** workflow wipe/recreate DB rather than ALTER if that remains team practice.

---

## 13. Module seams (clean architecture)

| Module | Responsibility |
|--------|----------------|
| Capture adapter (Android) | Thin: read SMS since timestamp / last N; listen for **one** new SMS; permissions. No business rules |
| `domain/sms` (primary test seam) | Pure: keyword gate, type guess, amount/date extract, account match, fingerprint id, duplicate flag, sync-window include/exclude given watermark + states |
| `storage/local` | Helper settings, fingerprint state, `last_sms_sync_at`, transaction `status` / `sms_body` |
| UI | Settings SMS Helper; Home/account lists; form SMS bubble; notification entry |

Money math stays in existing `domain/money`. Transaction create reuses existing create path + freemium check.

**Library note:** Prefer a maintained SMS text helper (e.g. `transaction-sms-parser`) **behind** domain API if it fits; keyword gate remains product-owned. Do not couple UI to a library.

---

## 14. Workflows (acceptance-oriented)

### 14.1 First-time setup

1. User opens **Settings → Intelligence → SMS Helper**  
2. Reviews/edits global chips (defaults present)  
3. Opens account list inside helper; adds chips per bank (e.g. `HDFC`, last-4)  
4. Grants SMS permission when prompted  
5. Taps **Full Rescan** (last **90 days** ∩ max **100** SMS; clears cancelled; sets watermark)

### 14.2 Add from account

1. Home → account → SMS icon  
2. **Same SMS inbox screen** as Home, scoped to that account  
3. Optional: expand SMS, Cancel junk  
4. Add → form pre-filled amount/date/**that account** → user fills category etc. → Save  
5. Row appears in ledger; `status = sms`; SMS bubble on edit; fingerprint **added**

### 14.3 Add from Home

1. Home header SMS icon → **same SMS inbox** (all candidates)  
2. Bank / account pill shows match state  
3. Add → account pre-filled only if exactly one match  

### 14.4 Live pay

1. User pays; bank SMS arrives while listener alive  
2. App parses **that one** SMS; advances watermark  
3. If amount known → system notification: **title** = amount · account (if unique) · date; **body** = SMS text  
4. Tap / Add → Add form (pre-fill + SMS attached) → Save  
5. If amount unknown → **no** notification; SMS may still appear in inbox on next open / catch-up  

### 14.5 App was dead (e.g. killed); user opens later

1. App foreground → **catch-up** from last sync → now (+ overlap)  
2. Missed bank SMS become candidates  
3. Cancelled stay hidden; attached/added stay hidden  
4. Watermark updated **after** the gap is read  

### 14.6 Full Rescan restores cancelled

1. User cancelled junk earlier (hidden on catch-up)  
2. Taps Full Rescan (Settings / ↻ / pull)  
3. App reads SMS from last **90 days**, max **100**; **clears cancelled**  
4. Matching cancelled SMS in that window return as candidates; **added**/attached stay hidden  

### 14.7 Detach SMS

1. Edit transaction → remove SMS  
2. `sms_body` null; `status = manual`; clear **added** fingerprint  
3. Same SMS may reappear on later live / catch-up / Full Rescan  

---

## 15. Acceptance checklist

- [ ] SMS UI hidden on iOS  
- [ ] Settings → Intelligence → SMS Helper is only keyword setup surface  
- [ ] Home + account SMS icons open the **same SMS inbox screen** (scope differs only)  
- [ ] Home scope = all candidates; account scope per §6.6 (chips vs unmapped-only)  
- [ ] Badge = pending count for that doorway  
- [ ] Live = one SMS only; notification when amount parsed; watermark advanced for that SMS  
- [ ] Live does **not** full-inbox sync on each notification  
- [ ] Live notification = **system tray**: title amount · account (when unique) · date; body = SMS text (expandable); tap/Add → Add form — **not** custom app-styled notification UI  
- [ ] Catch-up on **every app foreground**: last sync − 15 min overlap; watermark after scan  
- [ ] Full Rescan = last **90 days** ∩ max **100** SMS; refresh icon + pull-to-refresh; **clears cancelled**; keeps **added** while linked  
- [ ] Opening list alone does not Full Rescan  
- [ ] Cancel hides **everywhere** (global fingerprint); catch-up / live do **not** restore cancelled; Full Rescan **does**  
- [ ] Save marks **added** globally; no double-add while attached  
- [ ] Detach → manual + clear body + clear added; may re-suggest later  
- [ ] No `sms_received_at` / `sms_fingerprint` on transactions  
- [ ] Fingerprint table global only (no account_id); last sync in `sms_sync_state`  
- [ ] Candidates ephemeral (no sms_candidates table)  
- [ ] Permission: in-app Yes/No → Android system dialog; Helper shows granted/not; foreground banner if missing; inbox empty + Open settings  
- [ ] Duplicate flag: same date + abs(amount) + account when known  
- [ ] No amount: list + badge; no live notify  
- [ ] Date: text then received  
- [ ] No auto notes/payee/merchant  
- [ ] Form type switch expense/income/transfer retains shared fields  
- [ ] Long-press Add → transfer pre-fill rules  
- [ ] Notification → Add form  
- [ ] Save attaches full SMS; 2-line expand UI; status `sms`  
- [ ] Freemium: every row counts; block on Save at limit  
- [ ] No boot auto-start required  
- [ ] IMPLEMENTATION.md updated when shipped  

---

## 16. Out of scope (explicit)

Email parsing, iOS SMS, auto-post, auto category/payee/notes, open banking, using SMS available-balance to overwrite account opening balance, multi-device SMS sync, boot/OEM auto-start after reboot, live-path full inbox re-query on every notification, separate “Clear cancelled” control (Full Rescan covers that), **custom RemoteViews / in-app-styled notification cards** (system tray title+body only).

---

## 17. Decision log (grill freeze)

| # | Lock |
|---|------|
| Inspiration | Expanager (Android) |
| Shape | **One SMS inbox screen**; Home = all; account = §6.6 filter |
| Setup location | **Settings → Intelligence → SMS Helper only** |
| Capture entry | Home SMS icon + account SMS icon (same screen) |
| Account inbox filter | Has chips → expense/income + that account; no chips → expense/income + unmapped only |
| Home inbox | All candidates (Unique / Multiple / No match) |
| Badge | Pending count for that doorway |
| Global chips | Full Expanager-style set; defaults + editable |
| Account chips | Multiple; match **any**; configured inside SMS Helper |
| Unmatched SMS | Home shows them; chip-less account inboxes show them; chipped account inboxes do not |
| Dual keywords | Expense wins |
| Duplicates | Flag only; date + abs(amount) + account when known |
| Full Rescan | Last **90 days** ∩ max **100** SMS (newest first); **clears cancelled**; keeps **added** while linked |
| Catch-up | **Every foreground**; last sync − **15 min** overlap; scan then stamp |
| Live | One SMS; notify if amount; advance watermark; **no** inbox re-sync |
| Live notify UI | **System tray** only: title = amount · account (unique) · date; body = SMS text (BigText); tap/Add → form. No custom app chrome |
| Boot auto-start | **Not required** |
| Cancel | **Global** cancelled fingerprint; hidden on catch-up / live; **revived by Full Rescan** |
| Add / Save | `status=sms` + `sms_body`; fingerprint **added** global |
| Detach | `status=manual`; clear body; clear **added** → may re-suggest |
| Candidates | **Ephemeral** (no cache table v1) |
| Fingerprint store | Global only (no account_id on fingerprint rows) |
| Permission | In-app Yes/No → Android system dialog; Helper shows status; foreground banner if missing |
| Txn columns | `status` + `sms_body` only |
| Primary seam | `domain/sms` (pure); thin Android capture; storage for watermark + fingerprints + keywords |

---

## 18. Document history

| Version | Notes |
|---------|--------|
| **1.0** | Initial lock from owner grill; Expanager-aligned SMS helper; referenced from master PRD v4.16 |
| **1.1** | Sync model + shared inbox + §12.2 schemas + duplicate date/amount/account |
| **1.2** | Grill freeze: Cancel/Added **global**; catch-up every foreground + **15 min** overlap; account inbox §6.6 chips vs unmapped; Home = all; ephemeral candidates; fingerprint table no account_id; badge pending count; permission in-app Yes/No → Android dialog + Helper status + foreground banner |
| **1.3** | Full Rescan = last **90 days** (bounded window); **clears cancelled** so junk can return; **added** still excluded while linked; catch-up/live still honor cancelled |
| **1.4** | Full Rescan bounds are **both**: last **90 days** and max **100** SMS (newest first within the date window) |
| **1.5** | Live notification content locked: system-tray title (amount · account · date) + body (SMS text / BigText); no custom notification UI; prototype screen 8 matches |

---

## 19. Related documents

| Doc | Role |
|-----|------|
| `PRD/PRD.md` | Master product PRD; status enum; freemium; §27 `sms` / `sms_body` |
| `PRD/design-app.md` | Visual mood (dark finance) |
| `docs/IMPLEMENTATION.md` | As-built when SMS ships |
| Reference JPGs in repo root | Expanager UX inspiration only |
