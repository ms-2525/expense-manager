/**
 * Last suffix after the final `.`, lowercased.
 * No `.`, trailing `.`, or empty suffix → no extension (null).
 */
export function filenameExtension(originalFilename: string): string | null {
  const name = originalFilename.trim();
  const dot = name.lastIndexOf('.');
  if (dot < 0 || dot === name.length - 1) return null;
  const ext = name.slice(dot + 1).trim().toLowerCase();
  return ext.length > 0 ? ext : null;
}
