/**
 * Tag labels: storage is bare name; UI always shows a leading `#`.
 */

export const TAG_NAME_SEPARATOR_ERROR =
  'Tag name cannot contain a comma or semicolon.';

/** Tags are exported/imported comma-separated; keep the delimiter out of names. */
export function tagNameHasSeparator(name: string): boolean {
  return /[;,]/.test(name);
}

/** Strip leading `#` chars and trim — what we persist. */
export function tagNameForStorage(raw: string): string {
  return raw.trim().replace(/^#+/u, '').trim();
}

/** Display label: `#Name` (never double-hash). Empty storage → `#`. */
export function formatTagLabel(name: string): string {
  const core = tagNameForStorage(name);
  return core.length > 0 ? `#${core}` : '#';
}
