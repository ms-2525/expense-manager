/**
 * Tag labels: storage is bare name; UI always shows a leading `#`.
 */

/** Strip leading `#` chars and trim — what we persist. */
export function tagNameForStorage(raw: string): string {
  return raw.trim().replace(/^#+/u, '').trim();
}

/** Display label: `#Name` (never double-hash). Empty storage → `#`. */
export function formatTagLabel(name: string): string {
  const core = tagNameForStorage(name);
  return core.length > 0 ? `#${core}` : '#';
}
