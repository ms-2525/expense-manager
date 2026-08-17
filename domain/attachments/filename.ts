/**
 * Last suffix after the final `.`, lowercased.
 * No `.`, trailing `.`, or empty suffix → no extension (null).
 */
export function filenameExtension(originalFilename: string): string | null {
  const name = originalFilename.trim();
  const dot = lastExtensionDot(name);
  if (dot < 0) return null;
  const ext = name.slice(dot + 1).trim().toLowerCase();
  return ext.length > 0 ? ext : null;
}

/** Name without the last extension. Unchanged when there is no extension. */
export function filenameStem(originalFilename: string): string {
  const name = originalFilename.trim();
  const dot = lastExtensionDot(name);
  if (dot < 0) return name;
  return name.slice(0, dot);
}

function lastExtensionDot(name: string): number {
  const dot = name.lastIndexOf('.');
  if (dot < 0 || dot === name.length - 1) return -1;
  return dot;
}
