# SMS Helper fixes — design spec

**Labels:** `ready-for-agent`  
**Date:** 2026-08-05  
**Tickets:** `.scratch/sms-helper-fixes/issues/`  
**Source:** Clarified SMS inbox / Helper issues (conversation freeze)

---

## Problem Statement

SMS Helper and the SMS inbox behave inconsistently for everyday bank capture:

1. **Possible duplicate** is uneven and too loose: two open SMS with the same date, amount, and account may show the badge on only one card; date must match exactly (no ±1 day); amount ignores money direction; unknown-account SMS can still be flagged on date+amount alone.
2. There is **no master on/off** for SMS parsing and live notifications in SMS Helper; users cannot disable capture without removing OS permissions.
3. Bank SMS that put a **comma or semicolon** between date and time (e.g. Axis `02-08-26, 22:44:58`) parse the date but leave **time blank**, even though the clock is in the message.
4. After editing **Skip / Exclude / other keywords**, the inbox does not update unless the user remembers to Soft refresh — skip chips feel broken.

Fingerprint-table age cleanup was investigated and is **not** a defect.

## Solution

Keep existing SMS inbox UI chrome. Change identification and control behaviour:

1. Rewrite **Possible duplicate**: date (±1 day), amount (same money direction + size), account required; never flag when account unknown; multi-account = any match; both matching open SMS flagged; saved transfers = abs amount; warning only.
2. SMS Helper header control (left of permissions) with **SMS parsing** and **Live notifications**; live depends on parsing; defaults Off; grey icon when parsing Off; inbox empty text when Off; turning parsing On runs Soft refresh (90×100).
3. Accept `,` / `;` (optional spaces) between date and time; date without time stays blank; never rewrite saved transactions; Soft/Hard re-parse open candidates.
4. On any SMS Helper keyword add/remove, silent Soft refresh; exact word/phrase matching unchanged.

## User Stories

1. As a user, I want both matching open SMS to show “Possible duplicate”, so the warning is not one-sided.
2. As a user, I want ±1 day date matching, so near-day bank SMS still warn.
3. As a user, I want outflow to match outflow and inflow to match inflow (including negative expense ↔ income-style), so refunds warn correctly.
4. As a user, when account is unknown, I want no possible-duplicate badge.
5. As a user, against a saved transfer, I want absolute amount match only.
6. As a user, I want SMS parsing and live notifications toggles in SMS Helper, defaults Off.
7. As a user, I want live notifications to require parsing On.
8. As a user with parsing Off, I want an empty inbox with text pointing to SMS Helper.
9. As a user turning parsing On, I want Soft refresh (90 days ∩ 100 SMS).
10. As a user, I want `02-08-26, 22:44:58` style times parsed on Soft/Hard refresh.
11. As a user, when SMS has date but no time, I want time left blank (not from received).
12. As a user editing any keyword chip, I want silent Soft refresh so skip/exclude apply immediately.

## Implementation Decisions

- Domain SMS duplicate check is the single place for possible-duplicate rules; mutual open-SMS flagging on list recompute.
- Date window: inclusive ±1 calendar day (date-fns).
- Non-transfer amount: same abs size + same money direction; SMS never typed as transfer for this check.
- Saved transfer: abs amount + date window + account.
- No account match → never flag.
- Date/time: allow `,` / `;` with optional spaces before trailing time; keep 12h/24h → `HH:mm`.
- Persist `parsingEnabled` and `liveNotificationsEnabled` on helper settings (defaults false).
- Soft refresh = 90×100 rebuild; Hard clears cancelled then same rebuild.
- Keyword add/remove → silent Soft refresh.
- Follow clean-maintainable-code (KISS/YAGNI, UI vs domain, prefer libraries).

## Testing Decisions

- Test at domain seams: duplicate true/false; extractDate for comma/semicolon; settings gates for parsing off.
- Prior art: parseSms / extractDate / duplicate / smsHelper tests.

## Out of Scope

- Badge UI redesign; Add blocking; backfill saved txns; fingerprint age purge; iOS SMS; new separators beyond `,` / `;`.

## Further Notes

- Soft refresh = 90-day ∩ 100-SMS rebuild; Linked = fingerprint added; Cancelled until Hard refresh.
- Tickets must instruct agents to follow clean-maintainable-code.
