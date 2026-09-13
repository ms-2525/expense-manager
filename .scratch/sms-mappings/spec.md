# SMS mappings — locked spec

**Date:** 2026-09-13  
**Status:** ready-for-agent  
**Labels:** `enhancement`, `ready-for-agent`  
**Tracker:** local markdown (this folder)  
**Tickets:** `.scratch/sms-mappings/issues/` (`01`–`05`, `ready-for-agent`)  
**Prototype (chrome lock — do not copy HTML):** `prototype/sms-mappings/`  
**Source:** Owner brainstorm + prototype freeze (live list, on-demand Analyse, overlap, already-mapped dotted box)

---

## Problem Statement

SMS Add already fills amount, date, and account from the message. Category, subcategory, and payee do not. The current SMS Autofill tries to guess those fields in the background: it needs the Autofill toggles On, a clear merchant in the SMS, and at least two agreeing Saves. The owner never sees a list of rules, cannot type a match, and cannot fix a wrong guess. Generic bank SMS never learn. Recurring already works the way they think: define a template once, the app follows it.

They need the same idea for SMS text: a visible mapping they own. If the SMS contains this text, use this category / subcategory / payee. They want to add and edit mappings themselves, and they want Settings to **suggest** mappings from SMS they already saved as transactions — only after they pick a count and tap Analyse. A lone word must not sit next to a tighter group of the same word. Unique groups like Swiggy+UPI and Swiggy+NEFT can both exist.

---

## Solution

Replace silent SMS Autofill with **SMS mappings** under Settings → Intelligence (Android, same group as Recurring and SMS Helper).

**Live list** is the only list that fills the next SMS Add. Each mapping has match text plus optional category, subcategory, and payee on **separate lines**. Sparkle opens **SMS suggestions**. Plus adds a mapping by hand. There is no “Remember this?” on Save.

**Suggestions** stay empty until the owner picks **at least N SMS** and taps **Analyse**. Already-mapped keywords sit in a **dotted box** (collapsed by default, count of rules on the header; cards open **inside** that box). New suggestions are **A–Z** under a centered **Suggestions** title with a line on each side. Category / subcategory / payee each sit in their own well. Mixed values are one per line; more than three uses **Show more** in a popup. **N SMS** opens those saved SMS transactions.

Match language from the prototype: `(swiggy+upi), (swiggy+neft), (zomato)` — plus = AND inside a group, comma = OR across groups. Capitals do not matter. Words match as whole tokens anywhere in the SMS body.

Overlap (not saved, stay on the form): one group is the same as, or fully inside, another. `(swiggy)` conflicts with `(swiggy+upi)`. `(swiggy+upi)` and `(swiggy+neft)` are unique and allowed.

When several live mappings match an incoming SMS, the **stricter** group wins (more required words).

The old observation / 90% / two-sample learner and the SMS Helper sparkles Autofill screen go away. Prefill on SMS New uses live mappings only.

---

## User Stories

### Door and chrome

1. As an owner, I want **SMS mappings** as its own Intelligence tile (Android), so I do not hunt under SMS Helper sparkles.
2. As an owner, I want the tile hidden on iOS, so it matches SMS Helper.
3. As an owner, I want the live list titled **SMS mappings**, so I know this is what the app will use.
4. As an owner, I want a header sparkle on the live list, so I can open SMS suggestions.
5. As an owner, I want a header **+** on the live list, so I can add a mapping by hand without analysing.
6. As an owner, I want Back from suggestions to return to the live list, so I do not lose my mappings.
7. As an owner, I want Back from the live list to return to Settings, so Intelligence stays the home for this.
8. As an owner, I do not want a “Remember this?” popup when I Save an SMS transaction, so adding a txn stays as it is today.
9. As an owner, I want the tile name easy to rename later, so “SMS mappings” can change without a redesign.

### Live list

10. As an owner, I want to see only mappings I have added, so I know what will fill the next SMS.
11. As an owner, I want each row to show the match text, then **Category:**, **Subcategory:**, and **Payee:** on separate lines, so I can scan fields.
12. As an owner, I want a blank field shown as —, so I can see what I left unset.
13. As an owner, I do not want a Live pill, so the list is not noisy (everything here is live).
14. As an owner, I want tapping a row to edit that mapping, so I can fix match text or fields.
15. As an owner, I want an empty live list to tell me to tap + or the sparkle, so I know how to start.
16. As an owner, I want a failed first load to show Try again, so I am not stuck on a spinner.
17. As an owner, I want a later refresh fail to keep the last list plus an inline error, so my mappings do not vanish.

### Add / edit mapping

18. As an owner, I want to type match text in the required format, so I can write `(swiggy+upi), (zomato)`.
19. As an owner, I want a short format error and to stay on the form if the match is invalid, so I can fix it (example: `swiggy+upi` without brackets).
20. As an owner, I want plus inside a group to mean every word must appear, so `(swiggy+upi)` only matches when both are in the SMS.
21. As an owner, I want a comma between groups to mean any group is enough, so one mapping can cover several shapes.
22. As an owner, I want match to ignore capitals, so `SWIGGY` and `swiggy` are the same.
23. As an owner, I want words to match as whole tokens anywhere in the body, so `SWIGGY BANGALORE` matches `swiggy`.
24. As an owner, I want category, subcategory, and payee each optional, so I can map payee only.
25. As an owner, I want subcategory to need a category, so the form cannot save a dangling sub.
26. As an owner, I want picks to use the same category / subcategory / payee masters as the transaction form, so I do not get a second list.
27. As an owner, I want Save of an overlapping match to fail with a short error and stay on the form, so I do not create a conflict.
28. As an owner, I want `(swiggy+upi)` and `(swiggy+neft)` both to save, so UPI and NEFT can have different labels.
29. As an owner, I want `(swiggy)` blocked if `(swiggy+upi)` already exists (and the reverse), so a broad rule cannot sit on a tight one.
30. As an owner, I want two copies of the same group blocked, so I cannot duplicate `(swiggy)`.
31. As an owner, I want editing a mapping not to conflict with itself, so I can save unchanged match text.
32. As an owner, I want Delete on edit, so I can remove a wrong mapping.
33. As an owner, I want Cancel to close without saving, so I can back out.
34. As an owner, I want Save to put the mapping on the live list immediately, so the next SMS can use it.

### Overlap and apply

35. As an owner, I want an incoming SMS to fill only fields set on the winning live mapping, so blank mapping fields stay for me to pick.
36. As an owner, I want the stricter matching group to win when two live mappings both match, so `(swiggy+upi)` beats `(swiggy)` if both somehow existed — they must not both exist, but extra terms still win among unique groups.
37. As an owner, I want transfers from SMS to stay without mapping fill, so I still pick both accounts myself.
38. As an owner, I want amount, date, and account to stay on SMS Helper parse, so mappings never overwrite those.
39. As an owner, I want inbox Add and notification Add to use the same live mappings, so tray and inbox agree.

### Suggestions — Analyse

40. As an owner, I want suggestions to stay empty until I tap Analyse, so opening the screen is cheap.
41. As an owner, I want a dropdown **At least 2 / 3 / 4 / 5 / 6 SMS**, so I choose how strict “always” is.
42. As an owner, I want changing the dropdown to clear results until I Analyse again, so I never look at a stale list.
43. As an owner, I want Analyse to scan SMS I already saved as transactions (`status` SMS with a body), so suggestions come from my books.
44. As an owner, I want a summary after Analyse (how many SMS, the count I used, how many new vs already mapped), so I know what the number did.
45. As an owner, I want words below my count listed as hidden in that summary, so I know why IRCTC with one SMS is missing.
46. As an owner, I want SMS with no merchant-like word skipped, so `INR 500 debited…` does not become a junk mapping.

### Already mapped (suggestions)

47. As an owner, I want keywords that already have a live mapping in a **dotted-border** section, so they are not mixed into new suggestions.
48. As an owner, I want that section collapsed by default with **Already mapped** and the **rule count**, so the page stays short.
49. As an owner, I want expanding it to show the mapped cards **inside** the same dotted box, so they are not loose cards underneath.
50. As an owner, I want a tick when the SMS analysis still matches the live field, so I know the rule is still true.
51. As an owner, I want no extra “Live (netflix)” line when it matches — only the value and a tick — so matched rows stay quiet.
52. As an owner, I want a cross plus the live value when it does not match, so I can see drift (mixed subcategory vs a saved Delivery).
53. As an owner, I want Match, Category, Subcategory, and Payee compared independently, so a tick on payee can sit next to a cross on subcategory.

### New suggestions

54. As an owner, I want new suggestions sorted A–Z by the SMS word, so I can find AMAZON without scrolling past SWIGGY by count.
55. As an owner, I want Category, Subcategory, and Payee each in their own bordered well on the card, so mixed vs always is easy to see.
56. As an owner, I want mixed values on separate lines with counts, so I see Delivery 2 and Groceries 2, not a dotted sentence.
57. As an owner, I want more than three mixed values to show three plus **Show more**, so the card stays short.
58. As an owner, I want Show more to open a popup of the full list, so the card does not grow.
59. As an owner, I want **N SMS** on a card to be tappable, so I can see the saved SMS that produced the word.
60. As an owner, I want that list to show body plus category / subcategory / payee for each txn, so I can judge the mix.
61. As an owner, I want Add mapping on a suggestion even when a field is mixed, so I can still save a rule after picking.
62. As an owner, I want the add form to label mixed fields and list those SMS options (with counts) in the dropdown, so I pick from what I actually used.
63. As an owner, I want always-agreeing fields pre-filled on Add, so Food and Swiggy are already set when only subcategory is mixed.
64. As an owner, I want adding a suggestion to save it to the live list, so it is in force.
65. As an owner, I want that word to leave new suggestions and appear under Already mapped on the next Analyse (or immediately if results are still on screen), so I do not add it twice.

### Prefill behaviour

66. As an owner, I want the next SMS Add that matches a live mapping to open with those fields filled, so I only confirm and Save.
67. As an owner, I want to change a filled field before Save, so a mapping is a start, not a lock.
68. As an owner, I do not want silent learning from that Save to create a second hidden rule, so one list stays the source of truth.

### Replace Autofill

69. As an owner, I do not want the old SMS Autofill toggles, Relearn, or Clear learnings, so I am not running two systems.
70. As an owner, I do not want the SMS Helper header sparkles to open Autofill, so sparkle on mappings is the only suggestions door.
71. As an owner, I want existing Autofill observations discarded or ignored, so old silent memory cannot fight a mapping.
72. As an owner, I want full backup / restore to carry live mappings, so a phone migrate keeps my rules.
73. As an owner, I want wipe local data to clear mappings, so discard/reset is complete.

### Discard and docs

74. As an owner, I want this to stay a discardable Intelligence feature like today’s Autofill folder, so it can be removed without rewriting the ledger.
75. As an owner, I want IMPLEMENTATION and the agent ledger to describe mappings (not silent Autofill) after ship, so the next session does not rebuild the guesser.

---

## Implementation Decisions

- **Replace, do not dual-run.** Live mappings replace `predictSmsAutofill` / observations. SMS New seed uses the mapping apply function only. Do not keep a 90% learner beside this.
- **Feature home.** Stay under the existing discardable SMS Autofill feature folder (rename in product copy to SMS mappings) **or** an equivalent discardable feature folder with the same host-hook README pattern. Do not invent a second architecture. Domain stays pure (no SQLite, no React).
- **Primary test seam (one engine).** Parse match text, overlap, analyse SMS-status rows, and pick the winning mapping for a body are **one pure engine**. Settings screens and SMS New both call it. Dummy-data tests hit that engine; UI tests do not re-implement match rules.
- **Reuse merchant extract.** Analyse groups SMS bodies with the existing body-signal extract (UPI local-part, paid-to / spent-at phrases). Weak residual tokens stay off. Generic debit with no merchant word is not a suggestion.
- **Match expression** (from the prototype; keep this behaviour):

```
parse: (word) or (word+word); groups comma-separated
AND = every term in a group is a whole-token match in the body
OR  = any group matching is enough
overlap: one group's term set is equal to, or a subset of, the other
  (swiggy) overlaps (swiggy+upi)
  (swiggy+upi) does not overlap (swiggy+neft)
winning rule: among live mappings that match, the matching group with the most terms wins
```

- **Analyse input.** Rows with SMS status, a body, and at least category or payee set. Footer line `[SMS Rcvd: …]` stripped before extract (same as today’s extract).
- **Min count.** Dropdown 2–6. Field is “always” only when every SMS for that word has the same non-blank value (blank breaks always). Independent per category / subcategory / payee. Subcategory is only “always” when category is also always.
- **Already mapped vs new.** A suggestion word is already mapped if any live mapping’s groups overlap `{word}`. Those go in the dotted box. Remaining words with count ≥ min are new suggestions, A–Z.
- **Already mapped chrome.** One dashed/dotted section. Header always visible with rule count; collapsed by default. Expanded cards render **inside** the section, not as siblings below. Tick-only when SMS analysis equals the live field; on mismatch show live value + cross. Mixed extras use the same line list + Show more popup as suggestions.
- **Schema.** New live-mappings table (id, user, match text, category / subcategory / payee ids, timestamps). Observation table and Autofill setting toggles are retired (drop or stop reading; wipe and backup lists updated). Additive create + schema version bump per existing feature-table pattern.
- **Write.** Zod (or existing validators) at the mapping write. Overlap checked against other mappings for that user; reject with a short form error. Exclusive Save lock on the editor footer (same FormFooter pattern). Nested `runDbWrite` must not deadlock.
- **Apply on SMS New.** Same host hook that today seeds Autofill (`useSmsAutofillSeed` / apply-to-seed). Transfers skip mapping fill. Only fill fields present on the winning mapping.
- **Routes.** Live list + suggestions (+ editor overlay, not a second form system). Intelligence hub gains an Android tile. Remove or redirect `/settings/sms-autofill` and the Helper sparkles doorway.
- **UI primitives.** Recurring-like list, `HeaderIconButton` rings, `CenteredOverlay` + `selectSheetStyles` + `FormFooter` `safeArea={false}` for add/edit, `WarningDialog` not `Alert`, tokens only, `listRefreshPaint` / `useSoftRefreshLoading`. Prototype HTML is chrome lock only — do not paste it into Expo.
- **Backup.** Full backup includes mapping rows; Autofill observation keys leave the file once retired. Restore must not leave orphan category/sub/payee ids (same integrity style as other masters).
- **iOS.** Tile and routes hidden; no SMS mappings prefill.

---

## Testing Decisions

Good tests assert **external behaviour** of the engine and of the write/apply API: given bodies + saved mappings + min count, what is shown, what is rejected, what is filled. They do not assert React state, stylesheet names, or SQL column order.

**Engine (required, dummy data):**

- Parse valid / invalid match text (format error copy).
- AND / OR matching on realistic Indian SMS bodies.
- Overlap matrix: subset, unique groups, identical groups, self-edit.
- Analyse partition: already mapped vs new vs below count vs no merchant word.
- Independent always vs mixed (blank breaks always; subcategory needs category).
- Winning rule: more terms beats fewer; no match → empty fill.
- Transfers not filled (apply options).

**Storage / write:**

- Save unique groups; reject overlap; wipe; backup round-trip of mappings (follow existing Autofill backup tests).

**Seed:**

- SMS New seed receives mapping fill; transfer seed does not; missing mapping leaves fields blank.

**Prior art:** `features/smsAutofill` extract / confidence tests; Recurring list refresh paint; full backup Autofill table-column tests (replace with mappings).

---

## Out of Scope

- Changing SMS amount / date / account parse or keywords.
- AI / LLM labelling (`features/smsAutofill` as a guesser is retired, not replaced with a model).
- Asking “Remember this?” after Save.
- iOS SMS capture.
- Excel import/export of mappings in this version (full backup only).
- Auto-creating payees or categories from SMS text.
- Manual match without brackets (invalid → error).
- Min count of 1 (dropdown starts at 2).
- Copying prototype HTML into the app.

---

## Further Notes

Visual source of truth for chrome is the owner-accepted prototype `prototype/sms-mappings/index.html` (dotted already-mapped shell, boxed fields, mix popup, centered Suggestions title). Rewrite with shipped primitives.

Product copy default: **SMS mappings**. Owner said the title is easy to rename.

Do not restore the old Autofill settings copy (90%, Relearn, Clear learnings) after this ships.
