/**
 * SMS Autofill product knobs — change these here only (no other file).
 *
 * ┌─ How to tune ──────────────────────────────────────────────────────────┐
 * │  Confidence %     → SMS_AUTOFILL_MIN_AGREEMENT (0.90 = 90%, 0.95 = 95%)│
 * │  Strong samples   → SMS_AUTOFILL_MIN_SAMPLES_STRONG (UPI / paid-to)    │
 * │  Weak samples     → SMS_AUTOFILL_MIN_SAMPLES_WEAK (only if weak on)   │
 * │  Allow weak token → SMS_AUTOFILL_ALLOW_WEAK_TOKEN (default false)     │
 * │  Window per key   → SMS_AUTOFILL_MAX_OBSERVATIONS_PER_SIGNAL          │
 * └────────────────────────────────────────────────────────────────────────┘
 */

/**
 * Min fraction of past labels that must agree before we prefill.
 *
 *   0.90 → 90% (current)
 *   0.95 → 95%  (stricter)
 *   1.0  → 100% (only when every sample agrees)
 */
export const SMS_AUTOFILL_MIN_AGREEMENT = 0.90;

/**
 * Min past samples for **strong** signals (UPI handle, “paid to …”, etc.).
 * Lower = fills sooner for clear merchants; higher = more cautious.
 */
export const SMS_AUTOFILL_MIN_SAMPLES_STRONG = 2;

/**
 * Min past samples for **weak** residual-token signals.
 * Only used when `SMS_AUTOFILL_ALLOW_WEAK_TOKEN` is true.
 */
export const SMS_AUTOFILL_MIN_SAMPLES_WEAK = 3;

/**
 * Residual-token path (no UPI / no “paid to” phrase).
 * Default **false** — Indian bank SMS leftover tokens are often noisy (POS, ATM, …).
 * Set true only if you accept lower precision for more fills.
 */
export const SMS_AUTOFILL_ALLOW_WEAK_TOKEN = false;

/**
 * Keep only the latest N observations per signal key (sliding window).
 * Caps growth and prefers recent habits over ancient ones.
 */
export const SMS_AUTOFILL_MAX_OBSERVATIONS_PER_SIGNAL = 20;

/** Percent label for UI copy, e.g. 95 from 0.95. */
export const SMS_AUTOFILL_MIN_AGREEMENT_PERCENT = Math.round(
  SMS_AUTOFILL_MIN_AGREEMENT * 100,
);
