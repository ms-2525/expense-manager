/**
 * SMS payee aliases — product knobs. Change these here only.
 *
 * ┌─ How to tune ──────────────────────────────────────────────────────────┐
 * │  Ship / hide  → SMS_PAYEE_ALIASES_ENABLED                              │
 * │  Min length   → SMS_PAYEE_ALIAS_MIN_LENGTH (after trim ends)           │
 * │  Max length   → SMS_PAYEE_ALIAS_MAX_LENGTH (same cap as payee name)    │
 * └────────────────────────────────────────────────────────────────────────┘
 */

/**
 * Master switch. **false** = code stays; no alias editor / list pills /
 * SMS Add fill / picker search-by-alias. Table, backup, and uniqueness
 * on write stay so leftover rows cannot collide.
 */
export const SMS_PAYEE_ALIASES_ENABLED = true;

/** After trim of start/end; inner spaces count. */
export const SMS_PAYEE_ALIAS_MIN_LENGTH = 3;

/** Same cap as payee names (`nameInputSchema(80)`). */
export const SMS_PAYEE_ALIAS_MAX_LENGTH = 80;
