/**
 * Reward point conversion — product knobs. Change these here only.
 *
 * ┌─ How to tune ──────────────────────────────────────────────────────────┐
 * │  Ship / hide  → REWARD_CONVERSION_ENABLED                              │
 * └────────────────────────────────────────────────────────────────────────┘
 */

/**
 * Master switch. **false** = the Cashback rates header ring is omitted and
 * `/settings/reward-conversion` redirects to Cashback rates. Math, pills,
 * forms, and reports fall back to the neutral ₹1.00; stored paise and the
 * additive columns stay untouched.
 */
export const REWARD_CONVERSION_ENABLED = true;
