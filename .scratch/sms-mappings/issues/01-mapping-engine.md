# 01 — Mapping engine

**What to build:** Given match text, live mappings, and SMS-status transaction rows, the app can parse `(swiggy+upi), (zomato)`, decide overlap, split Analyse into already-mapped vs new suggestions, and pick which mapping fills an incoming body. No Settings screen yet — behaviour is proven with dummy data.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**Parent spec:** `.scratch/sms-mappings/spec.md`

**Seam:** One pure engine (parse, overlap, analyse, apply). Settings and SMS Add will call this later. Do not re-implement match rules in UI.

Overlap and match (from the prototype — keep this behaviour):

```
parse: (word) or (word+word); groups comma-separated
AND = every term in a group is a whole-token match in the body
OR  = any group matching is enough
overlap: one group's term set is equal to, or a subset of, the other
  (swiggy) overlaps (swiggy+upi)
  (swiggy+upi) does not overlap (swiggy+neft)
winning rule: among live mappings that match, the matching group with the most terms wins
```

- [ ] Valid match text parses; invalid text (missing brackets, empty group, leftover junk) fails with the short format error from the spec
- [ ] `(swiggy+upi)` matches only when both tokens appear as whole words; `(swiggy+upi), (zomato)` matches if either group hits
- [ ] Capitals do not matter; `SWIGGY BANGALORE` matches `swiggy`
- [ ] `(swiggy)` overlaps `(swiggy+upi)` both ways; two identical `(swiggy)` groups overlap; `(swiggy+upi)` and `(swiggy+neft)` do not
- [ ] Analyse skips bodies with no merchant-like signal; strips the stored `[SMS Rcvd: …]` footer before extract
- [ ] A word is already mapped when any live mapping overlaps `{word}`; remaining words with count ≥ min are new suggestions, A–Z
- [ ] “Always” is 100% the same non-blank value; blank breaks always; category / subcategory / payee judged independently; subcategory is only always when category is also always
- [ ] Words below min count are not new suggestions
- [ ] Apply fills only fields set on the winning mapping; transfers stay unfilled; no match → empty fill
- [ ] Dummy-data tests cover the cases above; no React, no SQLite in this ticket
