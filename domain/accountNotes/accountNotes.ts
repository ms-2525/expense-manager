/**
 * Per-account notes pad — pure product rules (ticket 19).
 * Persistence and UI live elsewhere.
 */

/** MaterialCommunityIcons sticky-note pair (Ionicons has no sticky-note). */
export type AccountNotesIconName = 'note-outline' | 'note';

export function hasAccountNotesContent(
  body: string,
  attachmentCount: number,
): boolean {
  return body.trim().length > 0 || attachmentCount > 0;
}

/** Save allowed only when there is trimmed text or at least one attachment. */
export function canSaveAccountNotes(
  body: string,
  attachmentCount: number,
): boolean {
  return hasAccountNotesContent(body, attachmentCount);
}

export function accountNotesIconName(
  hasContent: boolean,
): AccountNotesIconName {
  return hasContent ? 'note' : 'note-outline';
}

/** Combine text + attachment draft fingerprint for unsaved-leave checks. */
export function accountNotesDraftFingerprint(
  body: string,
  attachmentFingerprint: string,
): string {
  return `${body}\u0000${attachmentFingerprint}`;
}
