# PROTOTYPE — SMS Helper UI

Aligned to **`PRD/PRD-sms.md` v1.5** (grill freeze). Throwaway HTML. Settings **Intelligence** group includes **Recurring** (Phase A) + **SMS Helper** (this feature).

## Run

```text
prototype/sms-helper/index.html
```

| Query | Demo |
|-------|------|
| `?screen=4` | Inbox · all (Home) |
| `?screen=4&scope=hdfc` | Inbox · HDFC (has chips) |
| `?screen=4&scope=cash` | Inbox · Cash (unmapped only) |
| `?screen=4&scope=denied&perm=denied` | Permission empty + Open settings |
| `?screen=4&scope=ask&perm=ask` | In-app Yes/No → Android toast |
| `?screen=3` | SMS Helper (permission status + keywords) |
| `?screen=8` | Live notification (heads-up + shade) |

## One SMS inbox screen

Home 💬 and account 💬 open the **same** screen. Only **scope** changes:

| Entry | Subtitle | List |
|-------|----------|------|
| Home | All candidates | Every candidate |
| Account **with** keyword chips | Account name | That account’s pool only |
| Account **with zero** chips | Account name | **Unmapped only** (expense/income match, no account chips hit) — not “show all” |

Cancel / Added fingerprints are **global** (hide everywhere). Candidates are **ephemeral**.

## Sync (v1.4)

| Path | Cue |
|------|-----|
| Catch-up | Every **foreground** · last sync − **15 min** · then watermark |
| Live | One SMS only · **screen 8** = Android system tray mock (title + BigText SMS) · tap → Add form |
| Full Rescan | ↻ · last **90 days** ∩ max **100** SMS · **restores Cancelled** · keeps Added while linked |

## Permission

1. First inbox/Helper: in-app **Yes / No**
2. Yes → Android system dialog
3. No / Deny → empty state + **Open system settings**
4. SMS Helper always shows granted / not
5. Home soft **banner** when permission missing

## Possible duplicate

**date + abs(amount) + account** (when known). Flag only.

## Schema note

Txn: `status=sms` + `sms_body` in app. Helper tables: PRD §12.2 (`sms_fingerprint_state` = global `UNIQUE(user_id, fingerprint)`).
