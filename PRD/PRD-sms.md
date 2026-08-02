# PRD — SMS Transaction Helper (Android)

**Product:** Personal Expense / Finance Manager (working title)  
**Feature:** SMS-based transaction capture (reference-style)  
**Document version:** 1.8  
**Status:** **Shipped** (Android). Canonical product + as-built reference for SMS inbox, sync, and live notifications. v1.7 simplified foreground sync; v1.8 documents sync vs live vs notifications comprehensively.  
**Prototype:** `prototype/sms-helper/` (throwaway; screen **8** = Android system-tray notification shape)  
**Platform:** **Android only**  
**Canonical parent:** `PRD/PRD.md` (master PRD)  
**Reference UX (inspiration, not production code):**  
- `Sms helper_expanager screenshot.jpg` — global keyword chip settings (filename on disk; historical screenshot asset — product name is Expense Manager)  
- `SMS screen to add transaction from sms.jpg` — candidate list (Add / Cancel)  
- `Reference Expanager screen for just sms added to transaction.jpg` — SMS body on edit form (filename on disk; historical screenshot asset)  

**Conflicts:** This document owns **SMS behaviour**. Master PRD owns money rules, freemium row limits, transaction form fields, and schema inventory. Master §27 already allows `status=sms` and nullable `sms_body` on transactions. Fingerprint / sync watermark live in a **separate SMS store**, not on the transaction row.

---

## 0. Document policy

| Rule | Decision |
|------|----------|
| Status | **Shipped** on Android (ticket **14**); iOS hidden |
| Schema | `transactions.status` includes `sms`; `sms_body` nullable; four SMS helper tables (§12.2) in SQLite schema v14+ |
| Parent PRD | Master `PRD/PRD.md` remains product source for non-SMS rules |
| As-built | `docs/IMPLEMENTATION.md` §5.20 — must stay aligned with this file |
| Vague later changes | Re-clarify against **this** file + master PRD before coding |

---

## 1. Executive summary

After a bank/UPI/card SMS arrives on an Android phone, the user can turn it into a **normal ledger transaction** with:

- **Amount** and **date** pre-filled from the SMS (when parseable)
- **Account** pre-filled when the app can match the SMS to one account
- **Full SMS text attached** to the transaction (expandable on the form)
- User completes **all other fields** the same way as a manual entry (category, payee, payment mode, tags, remarks, etc.)
- **Save** creates one normal transaction row (`status = sms` while SMS remains attached)

**Everyday capture:** live path handles **one** new SMS at a time (optional notification). When the app opens or returns to foreground, a **full inbox rebuild** reads the last **90 days** ∩ **100** SMS and refreshes the pending list. **Cancel** stays cancelled on foreground/live; **Full Rescan** **will** bring cancelled back. **Added** transactions will not show while still linked. `last_sms_sync_at` records the newest handled/received time (live or scan) for the **Last sync** row — it does **not** drive which messages appear in the list. Boot auto-start after reboot is **not** required.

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
| Recoverable mistakes | Cancel hides on catch-up / live; **Full Rescan** restores **cancelled** within the scan window; detach → manual + may re-suggest; **added** will not show while still linked |
| Survive app kill | Opening the app again runs **foreground catch-up** (full 90×100 rebuild) so missed bank SMS appear in the inbox |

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
| **Fingerprint** | Stable id for one phone SMS: `dev:{android_sms_id}` when inbox read provides `_id`, else `hash:{djb2(address|body)}`. Stored in the **SMS store**, not on the transaction row |
| **Fingerprint state** | Per user + fingerprint only (global): **cancelled** or **added** (still linked to a txn). Drives hide/show everywhere |
| **Last SMS sync** (`last_sms_sync_at`) | Newest SMS time the app has processed — advanced by **live** (per message) or by **foreground / Full Rescan** scan (newest in the 90-day ∩ 100-SMS window). Shown as **Last sync** in the refresh dialog; **does not** filter the inbox list |
| **Catch-up sync** | On **every app foreground** (and when SMS permission is first granted): **one** device read → rebuild inbox from last **90 days** ∩ **100** SMS honouring cancelled/added; advance `last_sms_sync_at` to the newest `receivedAt` in that scanned set (if any) |
| **Full Rescan** | Settings or inbox **↻** (after §7.2.1 confirm on inbox): read SMS from the last **90 days**, capped at **100** messages (newest first); rebuild candidates; **clear cancelled** (**will** reappear); **keep** added hidden while still linked |
| **Live path** | System delivers one new SMS → parse that message only → if amount known, post **system notification** (title/body §8) → advance watermark for that message |
| **Live notification** | Android system-tray alert for **one** new bank SMS with parsed amount while the app process is alive — independent of inbox rebuild |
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
| Foreground without permission | Soft **banner** (`SmsSyncErrorBanner` / permission callouts) that permission is needed (in addition to empty states) |
| Notification permission | Separate from SMS read — requested when posting first live notification (`expo-notifications`); denial blocks alerts only, not inbox |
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
| Chip UX | Add/remove chips (reference-style), same spirit as reference screenshot |
| Defaults | Ship sensible Indian defaults for expense / income / skip / currency; user can edit |

**Global chip groups (v1 target, aligned to expense-manager Helper Settings):**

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
| Title **SMS inbox**; header **Cancel all** / **Settings** / **Refresh ↻**; card layout (amount, date tags, account pill, SMS preview, badges, Cancel / Add) | Subtitle: **All candidates** vs **account name** |
| | List filter: §6.6 |
| | Add pre-fill: §6.5 global rules vs **always** that account |
| | Cancel / Added fingerprints: **always global** (hide everywhere) |

No other setup UI on those screens — only list, **manual refresh (↻)**, Add, Cancel.

**Inbox header actions (as-built):**

| Control | Behaviour |
|---------|-----------|
| **Cancel all** (warning icon) | Batch-cancel all pending in current scope; confirm dialog; footnote mentions refresh restores **cancelled** |
| **Settings** | Opens **Settings → Intelligence → SMS Helper** (stack fade) |
| **Refresh ↻** | Opens **Refresh SMS inbox?** confirmation (§7.2.1) → Full Rescan on confirm |

**No pull-to-refresh** on the inbox list — manual Full Rescan is header ↻ only (inbox) or Settings → Full Rescan.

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
| **Catch-up** | **Every app foreground** | Last **90 days** ∩ **100** SMS (newest first), honouring cancelled/added | Set last sync to newest `receivedAt` in scanned set (via `advanceSyncWatermark`) | **Keep** cancelled hidden; **keep** added hidden while still linked |
| **Full Rescan** | Settings → Rescan; inbox **Refresh ↻** (after §7.2.1 confirm) | Same read as catch-up | Same watermark rule as catch-up | **Clear cancelled** (those SMS **will** reappear if still in window + match filters); **keep** added hidden while still linked |

**Rules:**

1. **Never** set `last_sms_sync_at` to “now” without a message `receivedAt` to justify it — use `advanceSyncWatermark` (max of current and handled/scanned latest).  
2. First install / null watermark → foreground catch-up uses the same full 90-day ∩ 100-SMS read; watermark set from scan result.  
3. Boot auto-start after reboot is **not** required. Catch-up runs on **every foreground**.  
4. Live must **not** run a full inbox scan on every notification (battery). Live advances watermark per handled SMS only.  
5. Candidates are **ephemeral** (recomputed); no `sms_candidates` table in v1. **Catch-up** and **Full Rescan** share `rebuildPendingInbox` (one 90∩100 read); Full Rescan additionally **clears cancelled** fingerprints first.  
6. Full Rescan bounds: **both** last **90 days** and **max 100 SMS** (newest first within the date window, stop at 100).  
7. Full Rescan **is** the “bring cancelled back” path — no separate Clear cancelled control in v1.

### 7.1 Candidate card content

| Element | Rule |
|---------|------|
| Amount | Parsed value, or amount-not-detected state (expense/income colour language as rest of app) |
| Date | Per §6.3 |
| Bank label | **Home global only** — §6.5 |
| SMS preview | **2–3 lines** of body (collapsed) |
| Expand | **Tap card** → full SMS + **`[SMS Rcvd: …]`** line (received date/time per user **Display** prefs, including weekday); **tap again** → collapse |
| Badges | Possible duplicate; amount not detected |
| Actions | **Cancel** \| **Add** (tap); **long-press Add** → transfer mode on form |

### 7.2 Refresh / Full Rescan triggers

| Trigger | Behaviour |
|---------|-----------|
| Settings → SMS Helper → **Full Rescan** | Full Rescan (§7.0) — one tap (no extra confirm in v1) |
| SMS inbox header **Refresh ↻** | Opens **Refresh SMS inbox?** dialog (§7.2.1); **Refresh** runs Full Rescan |
| SMS list **pull-to-refresh** | **Not shipped** — removed; use header ↻ |
| Opening the list alone | **Does not** Full Rescan; may show candidates already known |
| App open / foreground after dead | **Catch-up** (§7.0), not Full Rescan |

Scan scope for Full Rescan: device SMS with `receivedAt` in the last **90 days**, ordered newest first, **stop at 100 messages**. From those, keep transaction-like candidates that are not **added** (still linked). **Cancelled** fingerprints are cleared as part of Full Rescan so matching SMS in that scanned set **will** return to the list.

### 7.2.1 Inbox refresh UX (confirmation dialog)

**Refresh ↻ confirmation** — `WarningDialog` (warning tone) before Full Rescan:

| Element | Copy / rule |
|---------|-------------|
| Title | **Refresh SMS inbox?** |
| Bullet 1 — **Now showing** | Bank SMS from the **last 90 days · up to 100 bank SMS**, except messages you already **added** or **cancelled** |
| Bullet 2 — **After refresh** | Same window. **Added** transactions will not show; **cancelled** messages will appear again |
| Orange callout (below bullets) | Title: **Rebuild your SMS inbox list** · line 2: **Cancelled** items will appear again |
| Detail row | **Last processed** — newest bank SMS time the app handled (live or scan); “Never” when null; does not filter the list |
| Footnote | Opening the app rebuilds the same list automatically, without restoring **cancelled** items |
| Actions | **Not now** (dismiss) · **Refresh** (runs Full Rescan; loading state while syncing) |

**Inline emphasis (bullets + callout):** colour by **visibility in the list**, not by action name:

| Colour | Meaning | Example words |
|--------|---------|----------------|
| **Green** (`btnSuccessLabel`) | Shown now or **will** appear after refresh | **cancelled** in “will appear again” |
| **Red** (`btnDangerLabel`) | Hidden now or **will not** show after refresh | **added** / **cancelled** in “except … added or cancelled”; **Added** in “will not show” |

Use semibold for emphasised words. Orange callout box uses warning surface tokens (`btnWarningBg` / `btnWarningBorder` / `btnWarningLabel`).

**Cancel all** dialog footnote: scan window + **Cancelled** will appear again on ↻ Refresh; **Added** transactions will not show (visibility colours). Message: stay hidden until ↻ Refresh (not “Full Rescan” only in Settings).

### 7.3 Cancel

| Action | Effect |
|--------|--------|
| Cancel on candidate | Remove from **all** lists; store fingerprint **cancelled** (**global** — one row per user+fingerprint) |
| Catch-up / live | Do **not** clear cancelled → stay hidden |
| Full Rescan | **Clear cancelled** fingerprints (for SMS in the scanned set) → **will** reappear if still matching |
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

Live notifications are **one of three independent paths** (§7.0). They alert the user immediately after a bank SMS while the app process is alive. They do **not** rebuild the inbox and do **not** depend on `last_sms_sync_at` for filtering.

### 8.0 Prerequisites

| Requirement | If missing |
|-------------|--------------|
| Android device | Feature hidden (iOS) |
| `READ_SMS` granted | No listener; no live notify; inbox uses foreground catch-up only |
| App process alive (foreground or background) | Listener not registered when killed — missed SMS appear on next foreground catch-up |
| SMS passes parse pipeline (§6) | Silent — no notification, no inbox prepend |
| Parsed **amount** | No notification (§6.2); may still appear in inbox on catch-up / live prepend when other rules pass |
| Notification permission (Android 13+) | `ensureSmsNotificationSetup` requests on first post; denial = no tray alert (inbox still works) |

### 8.1 Live path flow (as-built)

```
Incoming SMS (Android broadcast)
        │
        ▼
react-native-android-sms-listener  →  body + sender  (no row id)
        │
        ▼
enrichLiveSmsFromInbox             →  small inbox read (last 5 min, max 30 rows)
        │                            match body + sender → dev:{_id} + real receivedAt
        ▼
parseSmsMessage (one message)      →  skip keywords / cancelled / added / no type
        │
        ├── skip ──► advance last_sms_sync_at only (silent)
        │
        └── candidate
                │
                ├── prepend to in-memory inbox list (SmsProvider)
                ├── advance last_sms_sync_at
                └── if amountMinor != null → expo-notifications post (§8.2)
```

**Not done on live path:** full 90×100 inbox scan; clearing or restoring cancelled fingerprints; re-showing prior notifications.

### 8.2 Notification content

| Field | Rule |
|-------|------|
| Channel | `sms-candidates` — **Bank SMS**, HIGH importance |
| Title | `{signed amount} · {account label} · {d MMM}` — account from unique chip match; **Multiple** / **No account match** when not unique |
| Body | Full SMS text (`candidate.body`); Android collapses; BigText when expanded |
| Payload | `data.smsFingerprint` — used when user taps notification |
| Chrome | **System tray only** (`expo-notifications`). No custom RemoteViews / in-app styled notification card |

**Example:**

- Title: `− ₹1,299 · HDFC Savings · 31 Jul`  
- Body: `INR 1,299.00 debited from A/c **4821 on 31-Jul-26. …`  

### 8.3 User actions on notifications

| User action | Notification tray | Pending candidate | Ledger |
|-------------|-------------------|-------------------|--------|
| **Tap notification** | Dismissed by system | Still pending until Save or **Cancel** in app | None until Save |
| **Android Clear all / swipe away** | Removed from shade | **Unchanged** — still pending in app | None |
| **Cancel** in SMS inbox | Unchanged | Removed globally (`cancelled` fingerprint) | None |
| **Add → Save** | Unchanged | Removed (`added` fingerprint) | Row `status=sms` |

**Important:** Dismissing a notification does **not** cancel the candidate and does **not** re-post that notification when a **later** SMS arrives. Each live SMS posts **at most one new** notification at handle time.

**Example (two SMS two minutes apart):**

1. SMS A → notification A + candidate A in memory  
2. User clears all notifications → A gone from shade; candidate A still pending  
3. SMS B → **notification B only** (A does not return) + candidate B prepended  

### 8.4 When live does not run

| Situation | What happens |
|-----------|--------------|
| App killed / force-stopped | No listener until next open; **foreground catch-up** rebuilds inbox from 90×100 |
| OTP / skip keyword / no expense-income match | Silent; watermark may still advance if message was parsed far enough to fingerprint |
| Already **cancelled** or **added** | Silent skip |
| Amount not detected | No notification; candidate may still prepend if parse succeeded otherwise |
| Freemium at limit | Notification may still fire; **block on Save** (§11) |

### 8.5 Tap → Add form

`addSmsNotificationResponseListener` reads `smsFingerprint` from notification payload → navigates to `/transactions/new?smsFingerprint=…` with SMS pre-fill (§9.1). Does **not** open SMS inbox list.

### 8.6 Product rules (summary table)

| Rule | Decision |
|------|----------|
| When | New SMS → valid candidate **with parsed amount** |
| Work done | Parse **one** SMS; optional tray post; bump `last_sms_sync_at`; prepend to provider state |
| Not done | Full inbox scan on each SMS |
| iOS | No live SMS notification (feature hidden) |
| At freemium limit | Form may open; block on Save |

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
| Hint | Small tip on list (e.g. long-press Add for transfer), reference-style |

### 9.4 SMS attachment on the transaction

| Rule | Decision |
|------|----------|
| Storage | `sms_body` on transaction (see §12.1) |
| UI | Bubble/block like reference expense-manager edit screen; field sits **below Remarks** on the transaction form |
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

### 12.2 SMS helper tables (shipped — schema v14+)

Implemented in `storage/local/schema.ts` (`SCHEMA_VERSION` ≥ 14). Names below are canonical.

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
| `fingerprint` | TEXT | Yes | Stable SMS id (`dev:…` or `hash:…` per §3) |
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
| **Full Rescan** | **Clear `cancelled`** (so those SMS **will** reappear if in the scanned 90-day / max-100 set); do **not** clear live `added` |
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
| `capture/android/*` | Thin Android: `readDeviceSmsInbox`, `subscribeToIncomingSms` (one SMS), `enrichLiveSmsFromInbox`, SMS permissions |
| `domain/sms` | Pure: keyword gate, parse, fingerprint, duplicate flag, `selectFullRescanMessages`, `advanceSyncWatermark` |
| `application/sms` | Orchestration: `rebuildPendingInbox`, `runCatchUpSync`, `runFullRescan`, `processLiveSms`, `loadSmsParseContext` |
| `storage/local/smsHelper.ts` | Helper settings, fingerprint state, `last_sms_sync_at`, watermark updates |
| `ui/sms/SmsProvider.tsx` | React context: candidates, foreground catch-up, live listener, permission ask, navigation to Add |
| `ui/sms/notifications.ts` | `expo-notifications` channel, title/body build, tap listener |
| `ui/sms/*` | Inbox screen chrome, dialogs, callout copy, candidate cards |
| `app/sms-inbox.tsx` | Inbox route (Home + account scope via `?accountId=`) |

Money math stays in `domain/money`. Transaction create reuses existing create path + freemium check.

**Key files (implementer map):**

| Concern | Path |
|---------|------|
| Sync orchestration | `application/sms/sync.ts` |
| Parse pipeline | `application/sms/candidatePipeline.ts`, `domain/sms/parseSms.ts` |
| Live listener | `capture/android/smsListener.ts` |
| Fingerprint enrich | `capture/android/enrichLiveSms.ts` |
| Provider / listener wiring | `ui/sms/SmsProvider.tsx` |
| Notifications | `ui/sms/notifications.ts` |
| Refresh copy + dialog | `ui/sms/smsRescanCopy.ts`, `SmsFullRescanDialog.tsx` |
| Settings keywords | `app/settings/sms-helper.tsx` |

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

1. App foreground → **catch-up** = single **90-day ∩ 100-SMS** rebuild (`runCatchUpSync`)  
2. Missed bank SMS become candidates in the inbox list  
3. **Cancelled** stay hidden; **added** stay hidden  
4. `last_sms_sync_at` advanced to newest `receivedAt` in the scanned set (if any)  
5. **No** live notifications for SMS that arrived while the app was dead  

### 14.8 Live notification — two SMS, clear all

1. SMS A arrives (app alive) → notification A; candidate A in provider state  
2. User **Clear all** in Android shade → notification A gone; candidate A **still pending**  
3. SMS B arrives → **notification B only**; candidates B + A in memory  
4. User opens inbox → sees both unless cancelled or added  

### 14.9 Notification tap

1. User taps live notification for fingerprint F  
2. App opens **New transaction** with SMS pre-fill for F  
3. User Save → `status=sms`, fingerprint **added**; or Cancel on form → candidate may remain in inbox  

### 14.6 Full Rescan restores cancelled

1. User cancelled junk earlier (hidden on catch-up)  
2. Taps **Refresh ↻** on inbox (or **Full Rescan** in Settings)  
3. Inbox path: reads **Refresh SMS inbox?** dialog (§7.2.1) — bullets explain **now** vs **after refresh**; orange callout warns **cancelled** items will appear again  
4. On **Refresh**, app reads SMS from last **90 days**, max **100**; **clears cancelled**  
5. Matching cancelled SMS in that window return as candidates; **added**/attached stay hidden (**Added** transactions will not show)  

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
- [ ] Catch-up on **every app foreground**: single 90-day ∩ 100-SMS rebuild; last sync = newest in scanned set (or live per-SMS)  
- [ ] Full Rescan = last **90 days** ∩ max **100** SMS; inbox **↻** (with §7.2.1 confirm) + Settings button; **clears cancelled**; keeps **added** while linked; **no pull-to-refresh**  
- [ ] Inbox **Refresh SMS inbox?** dialog per §7.2.1 (bullets, orange callout, last sync, visibility colours)  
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
- [ ] Live: dismiss notification ≠ Cancel candidate (§8.3)  
- [ ] Second live SMS posts **new** notification only; does not restore cleared prior alerts  
- [ ] Notification tap → Add form via `smsFingerprint` param  
- [ ] `last_sms_sync_at` does **not** filter inbox list  
- [ ] Catch-up and Full Rescan share one `rebuildPendingInbox` read  
- [ ] Expanded candidate card shows **`[SMS Rcvd: …]`** (display prefs)  
- [ ] SMS attachment on form **below Remarks**  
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
| Inspiration | expense-manager (Android) |
| Shape | **One SMS inbox screen**; Home = all; account = §6.6 filter |
| Setup location | **Settings → Intelligence → SMS Helper only** |
| Capture entry | Home SMS icon + account SMS icon (same screen) |
| Account inbox filter | Has chips → expense/income + that account; no chips → expense/income + unmapped only |
| Home inbox | All candidates (Unique / Multiple / No match) |
| Badge | Pending count for that doorway |
| Global chips | Full reference-style set; defaults + editable |
| Account chips | Multiple; match **any**; configured inside SMS Helper |
| Unmatched SMS | Home shows them; chip-less account inboxes show them; chipped account inboxes do not |
| Dual keywords | Expense wins |
| Duplicates | Flag only; date + abs(amount) + account when known |
| Full Rescan | Last **90 days** ∩ max **100** SMS (newest first); **clears cancelled**; keeps **added** while linked; inbox ↻ requires §7.2.1 confirm |
| Inbox refresh UX | **Refresh SMS inbox?** dialog (now / after bullets, orange warning, last sync); visibility colours green = shown, red = hidden; **no pull-to-refresh**; **no** list-header hint strip |
| Catch-up inbox | Foreground = one full 90-day ∩ 100-SMS rebuild; last sync for UI + live bookkeeping only |
| Live notify | One SMS; notify if amount; advance last sync; **no** full inbox scan; dismiss ≠ cancel (§8.3) |
| Notification permission | Separate from SMS read; channel `sms-candidates` |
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
| **1.0** | Initial lock from owner grill; reference-aligned SMS helper; referenced from master PRD v4.16 |
| **1.1** | Sync model + shared inbox + §12.2 schemas + duplicate date/amount/account |
| **1.2** | Grill freeze: Cancel/Added **global**; catch-up every foreground + **15 min** overlap; account inbox §6.6 chips vs unmapped; Home = all; ephemeral candidates; fingerprint table no account_id; badge pending count; permission in-app Yes/No → Android dialog + Helper status + foreground banner |
| **1.3** | Full Rescan = last **90 days** (bounded window); **clears cancelled** so junk can return; **added** still excluded while linked; catch-up/live still honor cancelled |
| **1.4** | Full Rescan bounds are **both**: last **90 days** and max **100** SMS (newest first within the date window) |
| **1.5** | Live notification content locked: system-tray title (amount · account · date) + body (SMS text / BigText); no custom notification UI; prototype screen 8 matches |
| **1.6** | **Shipped inbox refresh UX:** no pull-to-refresh; ↻ opens **Refresh SMS inbox?** dialog (§7.2.1) with now/after bullets, orange **Rebuild your SMS inbox list** callout, last sync row; rescan callout strip; visibility copy colours (green = shown, red = hidden); catch-up rebuilds full 90-day ∩ 100-SMS inbox while watermark stays incremental; expanded card **SMS Rcvd** line; SMS field below Remarks on form; **will** (not “may”) for cancelled restore on Full Rescan |
| **1.7** | **Simplified sync:** removed incremental catch-up read; foreground catch-up and Full Rescan share `rebuildPendingInbox` (one 90∩100 read); `last_sms_sync_at` = Last sync UI + live per-SMS advance only |
| **1.8** | **Comprehensive SMS + notification docs:** §8 expanded (live flow, clear-all behaviour, permissions); §13 file map; §12.2 marked shipped; workflows §14.8–14.9; fingerprint hash rule corrected |

---

## 19. Related documents

| Doc | Role |
|-----|------|
| `PRD/PRD.md` | Master product PRD; status enum; freemium; §27 `sms` / `sms_body` |
| `PRD/design-app.md` | Visual mood (dark finance) |
| `docs/IMPLEMENTATION.md` | As-built when SMS ships |
| Reference JPGs in repo root | expense-manager UX inspiration only |
