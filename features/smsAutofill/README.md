# SMS Autofill (learn category / subcategory / payee)

**Discardable feature.** Almost all code lives under `features/smsAutofill/`.

## What it does

- Learns how you label SMS-linked transactions (category, subcategory, payee).
- On the next similar SMS, pre-fills those fields only when confidence is high (agreement threshold + enough samples).
- Uses **body signals only** (not bank originating address). Generic bank SMS with no merchant-like signal stay blank.

**All product knobs** live in one file: `features/smsAutofill/config.ts`

| Constant | Meaning | Default |
|----------|---------|---------|
| `SMS_AUTOFILL_MIN_AGREEMENT` | Agreement fraction (`0.90` = 90%, `0.95` = 95%) | `0.90` |
| `SMS_AUTOFILL_MIN_SAMPLES_STRONG` | Min samples for UPI / “paid to” style signals | `2` |
| `SMS_AUTOFILL_MIN_SAMPLES_WEAK` | Min samples for residual-token (only if weak on) | `3` |
| `SMS_AUTOFILL_ALLOW_WEAK_TOKEN` | Learn from residual tokens (noisy; default off) | `false` |
| `SMS_AUTOFILL_MAX_OBSERVATIONS_PER_SIGNAL` | Sliding window per merchant key | `20` |

### Review follow-ups already applied
- UPI keys normalized to local-part (`swiggy@ybl` ≡ `swiggy@okicici`)
- Weak residual path **off** by default
- Per-key observation cap (sliding window)
- `transaction_id` on observations + upsert on SMS save/edit (corrections)
- Footer strip at extract entry (live + relearn share path)
- Extra bank patterns: `UPI/P2M/…`, `VPA …`

### Intentionally deferred
- Autofill **not** in full backup (relearn after restore)
- No sparkle / “auto-filled” UI hint yet (product: silent learning)
- Large bank SMS fixture corpus

Signal ideas adapted from open-source `transaction-sms-parser` (UPI handles, “vpa”, “paid to” / “spent at” style phrases) — **no npm dependency**.

## Settings

Settings → Intelligence → SMS Helper → header **sparkles** icon → **SMS Autofill**

- Toggle **Category & subcategory autofill**
- Toggle **Payee autofill**
- **Relearn from SMS transactions** (rebuild memory from existing `status = 'sms'` rows)
- **Clear learnings** (wipe memory; next saves train from scratch)

Learning still records when toggles are off; toggles only control pre-fill.

## Integration points (remove these to discard)

1. `storage/local/schema.ts` — `SCHEMA_VERSION`, `PHASE_A_TABLES` entries, import of `getSmsAutofillCreateStatements`
2. `storage/local/db.ts` — `version < 23` / `v24` migration + import of create statements
3. `storage/local/wipeLocalData.ts` — two table names in wipe order
4. `app/settings/sms-helper.tsx` — header sparkles → `SMS_AUTOFILL_SETTINGS_PATH`
5. `app/settings/sms-autofill.tsx` + `app/settings/_layout.tsx` route
6. `app/transactions/new.tsx` — seed hooks + `tryRecordSmsAutofillFromSave` on save
7. `app/transactions/[id]/edit.tsx` — `tryRecordSmsAutofillFromSave` on SMS edit

## Tables

- `sms_autofill_settings` — per-user toggles (default Off)
- `sms_autofill_observations` — one row per labeled SMS save / relearn sample
