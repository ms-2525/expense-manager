/**
 * SMS mappings product knobs — change these here only (no other file).
 *
 * ┌─ How to tune ──────────────────────────────────────────────────────────┐
 * │  Ship / hide       → SMS_MAPPINGS_ENABLED (owner must ask to turn on)  │
 * │  Analyse counts    → SMS_MAPPINGS_MIN_COUNT_OPTIONS (2–6 SMS)          │
 * │  Default count     → SMS_MAPPINGS_DEFAULT_MIN_COUNT                     │
 * │  Weak SMS tokens   → SMS_MAPPINGS_ALLOW_WEAK_TOKEN (default false)     │
 * └────────────────────────────────────────────────────────────────────────┘
 */

/**
 * Master switch. **false** = code stays, product is off (no Intelligence
 * tile, SMS Add does not fill from mappings). Do **not** flip this on
 * unless the owner explicitly asks.
 */
export const SMS_MAPPINGS_ENABLED = false;

/** Counts offered by the Suggestions screen “At least N SMS” dropdown. */
export const SMS_MAPPINGS_MIN_COUNT_OPTIONS = [2, 3, 4, 5, 6] as const;

/** Count the Suggestions screen starts on before Analyse. */
export const SMS_MAPPINGS_DEFAULT_MIN_COUNT = 2;

/**
 * Residual-token path in the shared body-signal extract (no UPI / no
 * “paid to” phrase). Default **false** — Indian bank SMS leftover tokens
 * are often noisy (POS, ATM, …). Keep off for mappings.
 */
export const SMS_MAPPINGS_ALLOW_WEAK_TOKEN = false;
