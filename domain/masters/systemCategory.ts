/**
 * System "Others" category identity — leaf constants (no domain imports).
 * Safe for letterIcon / normalize paths without circular index imports.
 */

export const SYSTEM_CATEGORY_NAME = 'Others' as const;

/**
 * Fixed glyph for system Others (expense + income).
 * NEGATIVE CIRCLED LATIN CAPITAL LETTER S (U+1F162).
 * UI still applies muted grey when the platform tints the glyph.
 */
export const SYSTEM_OTHERS_ICON = '\u{1F162}' as const;
