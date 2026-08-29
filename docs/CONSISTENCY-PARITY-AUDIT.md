# WM$G — What still feels inconsistent

> **Do not use this file as live truth.** It is a dated audit snapshot.
>
> Live map: [`AI_LEDGER.md`](../AI_LEDGER.md) + [`AGENTS.md`](../AGENTS.md) + [`docs/IMPLEMENTATION.md`](IMPLEMENTATION.md).
> Remaining-opens tracker: [`AUDIT_PROGRESS.md`](../AUDIT_PROGRESS.md).
> Findings: [`docs/COMPREHENSIVE-AUDIT-REPORT.md`](COMPREHENSIVE-AUDIT-REPORT.md).
>
> Unused leftover helpers in near-duplicate §4.3 were deleted 2026-08-28.

| | |
|---|---|
| **App** | Where'd my money go (WM$G) |
| **Updated** | 2026-08-18 |
| **Who this is for** | You. No coding needed to decide. |
| **Your priority** | Fix everyday screens first. **Analysis leftover chrome is un-parked** (official blue, **to** date glue, official icon sizes). Remaining Analysis items (A1–A11 except shipped glue/Transfers ISO) still need a tag. |
| **Shipped this pass** | **36** items — see **Already fixed** below. Numbers stay the same so you can still say `#3`. |

This is a review of places where **two screens do the same job differently**, so the app can feel like two products. It is not a crash list. Most items are “this looks wrong / this is harder than the sister screen.”

---

## How to read each item

| Word | Meaning |
|------|---------|
| **Where** | The screen you would tap. |
| **What you see** | What happens today, in plain language. |
| **Why it feels off** | The nearby screen that already does it the other (usually better) way. |
| **If we fix it** | What you would notice after. |
| **P2** | You will notice this in normal use. Worth deciding soon. |
| **P3** | Small polish. The app still works. |
| **Easy / Medium / Hard** | How big the change is, not how important it is. |

When you decide, reply with the **number**:

- **`[Fix] #3`** — go ahead and fix that one
- **`[Deliberate - Ignore] #3`** — leave it; you like it this way

Analysis leftover blue / leftover sizes / en-dash ranges shipped 2026-08-18. Do not start the remaining Analysis items (Settings date-format on titles, PDF, chip-system merge, …) unless tagged.

---

# Already fixed

These shipped. You do not need to tag them again.

| # | What was wrong | What you see now |
| ---: | :--- | :--- |
| — | Analysis transaction lists **quietly stopped at 40** — looked complete, was not | **Showing 40 of 73** + **Load next 40** |
| — | Trends “Period totals” showed Transfer as **₹11k** next to exact **₹10,500.00** | Transfer is exact too. Bars can still say ₹11k |
| — | Settings → Accounts failed to load and looked like **“No accounts yet”** | **Could not load + Try again** |
| — | Excel export failed to load and looked like **“No transactions yet”** | **Could not load + Try again** |
| — | Account notes failed to load and showed a **blank pad** with Edit still there | **Could not load + Try again**. Edit hidden until it loads |
| — | Ledger header said **+₹12,345.00**; Home / month list / Settings said **₹12,345.00** | **+ / −** on all of those stock balances |
| **1** | Linking a spend showed **+₹500** while the ledger showed **−₹500** | Link chip / picker / detail use the same minus as the ledger card |
| **6** | Recurring list was a flat scroll — no way to hide paused rules | **All / Active / Paused** chips with counts (name search still optional) |
| **8** | “Linked to T-12” on All attachments did nothing | Tap the blue **T-12** / **Account notes · …** opens that transaction or note. Filename still opens the photo. (No filename search yet.) |
| **11** | SMS and catch-up both said **Cancel**, but SMS could come back | SMS is **Dismiss**. Hard refresh says dismissed SMS will be shown again |
| **13** | Picking an attachments zip started writing immediately | Confirm first: **N file(s) will rematch…** then Restore |
| **15** | Create backup failed and left a **spinner forever** | **Could not load + Try again** |
| **16** | New account hid a failed type load as an empty list | Spinner, then **Could not load + Try again** |
| **17** | New/edit txn, edit account, new recurring, pick-account used a grey/red line | **Could not load + Try again**, or **Not found + Back** |
| **19** | SMS permission + Excel “created by” said **Expense Manager** | Both say **WM$G**. In-app title and phone icon are unchanged. |
| **20** | Chips, card badges, calculator, ledger “today”, notes pad, Excel drop used a **lighter** blue than the buttons | Same official blue as the buttons — including Analysis All-accounts / All-type chips. |
| **21** | Gold dates, Material-yellow SMS caution, pastel keyword chips, extra-red restore banner | Warning amber / money green-red / Delete red — same hues as Cancel, income/expense, and Delete |
| **22** | SMS Helper Relearn / Clear / Grant were small custom tiles | Those are the tall Save-style buttons. Soft / Hard refresh stay a bit shorter so the long labels still wrap |
| **23** | Rename-a-payee box was shorter / smaller type than Add transaction | Manage name box matches the form field (same size and border). Emoji can still sit in the box |
| **24** | Search / ledger Recent used an en-dash between dates; Home / Cards said **to** | Everyday ranges and Analysis period ranges say **to**. Compact Analysis week labels may still be `1 Aug–3 Aug`. |
| **25** | Card billing helper said **15 Mar 2026** even if Settings was **MM-DD-YYYY** | Example uses your format (`03-15-2026` / `15-03-2026` / …) |
| **26** | Purple hint said **3 days ago** but **in 3 Days** | Both lowercase: **3 days ago** / **in 3 days** |
| **30** | Empty SMS inbox had no button; denied was only a small strip | Empty → **Scan inbox**. Denied → same empty card + **Open settings**. Search / Excel / All attachments stay button-less |
| **14** | Form **Cancel** left at once; **Back** asked first | **Cancel** and **Back** both ask **Discard changes?** Keep editing is blue; Discard is red |
| **32** | First-load spinner was large on tabs, small on txn / recurring / SMS Helper | One large brand-blue spinner. Buttons and “load more” stay small. No skeletons |
| **34** | “Nothing to catch up”, “name required”, “backup ready” used the **red** danger card | Those are the **amber** warning card. Red stays for real save / load failures |
| **7** | Settings payees / categories / accounts had no type-to-find | Search icon on every Settings master list. Same **Search…** as Add transaction pickers |
| **37** | Settings manage **+** was a solid plus; Home / Transactions / ledger / Recurring used an outline plus | One outline plus on every header ring |
| **38** | Form footer, Excel boxes, and SMS + / reset were a bit less round than cards | Same official corners as cards (18) / compact wells (12) / circles |
| **39** | Excel used 9px labels and a 40px drop icon; Add transaction amount was 25 / calculator 40 | Same type scale as the rest of the app. Amount is the big title size; calculator matches Settings format preview |
| **36** | Plus / chevron / close / empty / Excel icons were 14, 16, 18, 20, 22, 26, 28 | Official sizes: header 22, chevron 18, empty 28, close 18. Analysis period / calendar / hub carets use those keys. Calendar month-arrow wells stay 36×36. |
| **27** | A recurring rule had no tags; catch-up posts were untagged | Same **Tags** chips as Add transaction. Every future Accept / Edit→Save copies those tags. Already-posted rows stay as they were. Link / files / SMS / reconciled stay off the rule. |
| **18** | Empty payee / tag / mode lists were a quiet sentence, no button | Same empty card as Home + **Add payee** (etc.). Search still says **No matches**. Categories and types already have seeds, so you rarely see those empty. |
| **41** | Cards statements list had no notes | Same sticky-note icon as the ledger / Settings → Accounts. Opens that card’s notes. No Open ledger, and no second notes icon on each bill. |
| **42** | SMS inbox looked like a ledger with no find | Same search icon + **Search…** box as Settings masters. Type to find in the message, account name, type, or date. No date filter or load more. |
| **40** | Design notes had the old off-switch grey | Notes now use the live light knob (`#dce3ed`). Last-synced date is 17 August 2026. |

---

# Still open — not the Analysis tab

Home, Transactions, Cards, Settings, SMS, notes, forms, files, backup, recurring. **Only unfixed items are listed.**

---

## P2 — you will notice these

*(none left on everyday screens)*

---

## P3 — polish (the app still works)

### 31. Coming back to SMS or Settings flashes a blank spinner · Medium

**Where:** SMS inbox, catch-up, Settings lists. (Not Home / ledger / Cards statement.)

**What you see:** Leave and come back → list disappears into a spinner, then redraws.

**Why it feels off:** Home and the ledger keep the last numbers on screen while they refresh.

**If we fix it:** SMS and Settings keep the last list while they refresh. (Analysis spinner stays parked.)

---

### 35. Turning PIN off is easier than wiping the phone · Easy

**Where:** Settings → App PIN → Turn off, vs the lock screen “wipe this device.”

**What you see:** Wipe asks twice. Turn off is: enter PIN, done.

**Why it feels off:** Related security actions, different caution.

**If we fix it:** Optional “Turn off PIN?” after you enter the PIN. The PIN itself is already a gate — this may be fine to ignore.

---

## Suggested order (if you say “just start”)

1. **#31** — keep last SMS / Settings list while refresh (optional)  

---

# Parked — Analysis tab only

Leave these until you say “do Analysis.”

### A1. Analysis amounts have no plus · Medium

**Where:** Analysis lists, matrix, calendar chips. Compare with Home.

**What you see:** Home income is **+₹5,000.00 (2)**. Analysis “Salary” is **₹5,000.00**. Calendar Net chip is **₹250.00**; the ledger day header is **Net +₹250.00 (1)**.

**Why it feels off:** Same money in / out. Analysis can look like a size, not a direction.

**If we fix it:** Analysis period / net / category amounts get the same + / − as Home.

---

### A2. Calendar cell and calendar chip do not match · Medium

**Where:** Analysis cash-flow calendar. Portrait phone vs the chips under the month.

**What you see:** Cell: `+1000` or `-112802.58` (no ₹, no commas, drops `.00`). Chip: `₹1,000.00` (your Settings format, no plus). Turn the phone sideways and cells use Settings commas.

**Why it feels off:** Same day’s net looks like two different numbers.

**If we fix it:** Same sign and grouping on cell and chip, **or** a label that dense cells skip ₹ and `.00` on purpose.

---

### A3. Compare “up / down” uses a different minus · Easy

**Where:** Analysis Compare, and “vs prior” on the hub category list.

**What you see:** Change is `+₹100.00` or a fancy minus `−₹100.00`. The columns next to it are `₹100.00` / `-₹100.00`. Home uses a normal hyphen minus.

**Why it feels off:** Two minus marks in one table.

**If we fix it:** Same minus as the rest of the app.

---

### A4. Analysis dates ignore your Settings format · Medium

**Where:** Analysis titles, matrix columns, trend axis, Compare chips, Transfers report.

**What you see:** Most Analysis dates are English **1 Aug to 31 Aug 2026**. Transfers uses that same human window. Home / ledger / Cards follow your Settings (DD-MM, MM-DD, …).

**Why it feels off:** You picked MM-DD-YYYY and Analysis still looks day-first.

**If we fix it:** Analysis ranges use your Settings format. Transfers already uses the human window (not raw `2026-08-01`).

---

### A5. Some Analysis bars do nothing when tapped · Medium

**Where:** Analysis → Payees / Modes / Tags (ranked lists), Trends, Compare, Accounts report.

**What you see:** Hub categories, calendar days, Top, Cashback, Transfers **open a transaction list**. Ranked bars do not. Trends / Compare are totals only. Accounts report opens another chart, not transactions.

**Why it feels off:** Same gallery. Some bars are dead.

**If we fix it:** Tap a ranked row (or a Trends / Compare bar) → the same transaction sheet as the rest of Analysis.

---

### A6. Analysis filter chips do not look like Home / Cards chips · Medium

**Where:** Analysis Account / Category / type chips vs Home type chips vs search chips vs calendar Type / Cash-flow toggle.

**What you see:** Home / Cards: filled when on, larger type, count badge. Analysis: outline only, smaller, emoji, no count. Calendar: tiny rectangles. Search chips: always filled pills.

**Why it feels off:** Filters do not share a look.

**If we fix it:** Search chips and the calendar toggle can stay special (different jobs). Analysis scope chips move toward the Home / Cards look.

---

### A7. Analysis date ranges use an arrow · Easy — shipped 2026-08-18

**Where:** Analysis period label vs Home vs Search.

**What you see now:** Window navigator and period `range` lines say **to**. Compact week labels may stay `1 Aug–3 Aug`. Settings date-format on titles is still A4.

---

### A8. “Zero” is written three ways · Easy

**Where:** Analysis Trends subtitle vs the totals under the chart.

**What you see:** Copy says **₹0**. Totals say **₹0.00**. Charts may say **₹0**.

**Why it feels off:** Three zeros.

**If we fix it:** Copy uses the same **₹0.00** as the totals.

---

### A9. You cannot export an Analysis view · Hard

**Where:** Any Analysis report.

**What you see:** No “export this report.” Excel is still Settings → everything.

**Why it feels off:** Analysis looks like a report.

**If we fix it:** Optional later. One global Excel may be enough (see deliberate list).

---

### A10. Coming back to Analysis flashes a spinner · Medium

**Where:** Analysis tab.

**What you see:** Leave and return → blank spinner. Home keeps last month’s numbers.

**Why it feels off:** Same “I’m back on this tab” job.

**If we fix it:** Keep last Analysis numbers on screen while it refreshes (after SMS / Settings get the same treatment).

---

### A11. Calendar corners and tiny icons · Easy

**Where:** Calendar cells; Analysis matrix icons.

**What you see:** Slightly different roundness and icon size than the rest of the app.

**Why it feels off:** Cosmetic.

**If we fix it:** Fold into the same corner / icon sizes when Analysis chrome is touched.

---

# Left different on purpose

These are not bugs. Do not “fix” them unless you change your mind.

| What looks different | Why it is on purpose |
| :--- | :--- |
| Amount on Add / Edit has **no** + / − (colour shows in/out). Ledger cards **do** have + / − | Form is “the number you typed.” Ledger is “what it did to the pot.” |
| On the **all-accounts** list, a transfer is plain (not + or −). On **one account**, a transfer is signed | A transfer is + for one pot and − for the other. The global list cannot pick a side. |
| Running balance on a row is in parentheses: `(₹1,234.00)` | Caption, not the main amount. |
| Calendar cells (upright phone) skip commas; sideways uses your Settings | Tight cells stay readable. Documented. |
| Charts may say ₹11k / ₹1.5L | **Charts only.** The totals under Trends are exact now. |
| Month titles stay English **August 2026** | A month name, not a Settings date. |
| Cards hub is a picture of bills — no + | Not a ledger. Add money from Home or the account. |
| A recurring **rule** has no link / files / SMS / reconciled | Those belong on a posted transaction, not on the rule. |
| SMS **Dismiss** can come back on Hard refresh; catch-up **Skip** cannot | Different danger. Words now differ on purpose. |
| SMS sync error is a banner, not the big Try-again card | Live pipeline, not “this page failed to open.” |
| No Android system popups; no toast bubbles | This app only uses its own dialogs. |
| Excel **Download template** is a labelled chip, not a round header icon | Documented exception. |
| Notes icon is a sticky-note (different icon set) | The usual icon set has no pair. |
| Ledgers stay in date order | Running balance is meaningless if you sort by amount. |
| Export is Settings Excel, all rows | Shipped product. |
| **#2** Home search opens with **no dates** (not the month on Home) | **Your choice.** Home search is “find anything.” An account’s August ledger search stays locked to August. |
| **#3** Transactions tab has no SMS icon | **Your choice.** That tab is the all-accounts recent list. Capture a bank SMS from Home or an account ledger. |
| **#4** Transactions tab has no month / type / date filters | **Not an issue.** That tab is the recent-all list. Filters live on Search. |
| **#5** Card / statement pages do not need their own search | **Your choice.** Cards is a picture of the bill, not a place to hunt transactions. Do not add bill-only search. |
| **#9** Empty Cards has no **Add account** button | **Your choice.** Cards is a picture of bills. Add a card from Home or Settings → Accounts. |
| **#10** Posted transaction: view-only detail first; **Delete** only after **Edit** | **Your choice.** Look first, then Edit, then Delete. No Delete on the view-only page, no swipe-to-delete. |
| **#28** No “export just this list” on Search / Home / a ledger | **Not required.** One Settings Excel of every transaction is enough. |
| **#29** Cannot sort transactions by amount | **Not required.** Money lists stay newest-first. Ledgers stay in date order (running balance). |
| **#33** Save / delete leaves silently; catch-up **Accept all** shows **Created N…** | **Not an issue.** Save just goes back. Catch-up may say how many it created. No toast system. |
| **#12** Fullscreen photo trash has no extra “are you sure?” | **Not an issue** for a file already on a saved transaction or note. Trash only hides it on the form. **Save** is what really removes it. **Cancel / Discard** keeps the file. A photo you just added in this session (never saved) is thrown away now — that is different on purpose. Do not add a confirm. |

---

# Counts

| | Open | Meaning |
|---|---:|---|
| **Already fixed** | **36** | Table at the top (#1 #6–#8 #11 #13–#27 #30 #32 #34 #36–#42 + earlier load/sign items) |
| **Everyday still open** | **2** | P3: #31, #35 |
| **Analysis (parked)** | **11** | A1–A11 |

---

# What I need from you

Reply with numbers, for example:

- `[Fix] #14`
- `[Fix] all P2` (still-open P2 only)
- `[Deliberate - Ignore] #35`

I will only change what you tag. Analysis leftover chrome shipped; remaining Analysis items still need a tag.
