/**
 * Trim optional free-text columns (icon keys, etc.) to null when empty.
 */

export function normalizeOptionalText(
  value: string | null | undefined,
): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}
