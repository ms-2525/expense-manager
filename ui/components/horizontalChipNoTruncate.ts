/**
 * Sideways-scroll chip rows (Search applied filters + FilterChipStrip).
 * One line, full label, no width cap — the row scrolls. Do not restore
 * maxWidth or flexShrink on the label (that paints "…" while the strip
 * still has room to scroll).
 *
 * Wrapping chip wells (filter sheet, SMS keywords) are a different layout.
 */
export const horizontalChipNoTruncate = {
  chip: {
    flexShrink: 0,
  },
  label: {
    flexShrink: 0,
  },
} as const;
