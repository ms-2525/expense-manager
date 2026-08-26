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

/** Stem length cap so zip/Excel labels stay usable. */
export const ATTACHMENT_STEM_MAX_LENGTH = 180;

const ILLEGAL_STEM_CHARS = /[\\/:*?"<>|\u0000-\u001f]/;

export type AttachmentRenameResult =
  | { ok: true; filename: string }
  | { ok: false; message: string };

/**
 * Build a new `original_filename` from an edited stem.
 * Keeps the current extension (and its case). Does not touch disk paths.
 */
export function applyAttachmentRename(
  originalFilename: string,
  nextStem: string,
): AttachmentRenameResult {
  let stem = nextStem.replace(/\u0000/g, '').trim();
  stem = stripRedundantExtension(stem, originalFilename).trim();
  if (!stem || stem === '.' || stem === '..') {
    return { ok: false, message: 'Enter a name.' };
  }
  if (ILLEGAL_STEM_CHARS.test(stem)) {
    return {
      ok: false,
      message: 'Remove / \\ : * ? " < > | from the name.',
    };
  }
  if (stem.length > ATTACHMENT_STEM_MAX_LENGTH) {
    return { ok: false, message: 'That name is too long.' };
  }

  const current = originalFilename.trim();
  const currentStem = filenameStem(current);
  const extensionWithDot = current.slice(currentStem.length);
  return { ok: true, filename: `${stem}${extensionWithDot}` };
}

function stripRedundantExtension(
  stem: string,
  originalFilename: string,
): string {
  const ext = filenameExtension(originalFilename);
  if (!ext) return stem;
  const suffix = `.${ext}`;
  if (stem.toLowerCase().endsWith(suffix)) {
    return stem.slice(0, stem.length - suffix.length);
  }
  return stem;
}

function lastExtensionDot(name: string): number {
  const dot = name.lastIndexOf('.');
  if (dot < 0 || dot === name.length - 1) return -1;
  return dot;
}

/**
 * Last path segment for Share / Open. Disk stays `attachments/{uuid}`;
 * the system sheet needs the real name plus extension or it looks like a bin.
 */
export function shareHandoffFilename(originalFilename: string): string {
  const segment = lastPathSegment(originalFilename.trim());
  const cleaned = segment.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim();
  const extWithDot = extensionWithCase(cleaned);
  let stem = filenameStem(cleaned).replace(/[. ]+$/g, '').trim();
  if (!stem || stem === '.' || stem === '..') stem = 'file';
  if (stem.length > ATTACHMENT_STEM_MAX_LENGTH) {
    stem = stem.slice(0, ATTACHMENT_STEM_MAX_LENGTH);
  }
  return `${stem}${extWithDot}`;
}

function lastPathSegment(name: string): string {
  const parts = name.split(/[\\/]+/).filter((part) => part.length > 0);
  return parts.length > 0 ? parts[parts.length - 1]! : '';
}

function extensionWithCase(name: string): string {
  const trimmed = name.trim();
  return trimmed.slice(filenameStem(trimmed).length);
}
