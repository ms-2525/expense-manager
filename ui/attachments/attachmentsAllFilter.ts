/**
 * All attachments presence filter — Found / Not found wells.
 * Pure. Chrome is CountSplitCard (tap again clears to all).
 */

import { attachmentIsMissing } from '@/domain/attachments';

export type AttachmentsAllFilterKey = 'all' | 'present' | 'missing';

export type AttachmentsAllPresenceKey = Exclude<
  AttachmentsAllFilterKey,
  'all'
>;

export function attachmentsAllPresenceBucket(
  row: { bytesPresent: boolean },
): AttachmentsAllPresenceKey {
  return attachmentIsMissing(row.bytesPresent) ? 'missing' : 'present';
}

export function filterAttachmentsAll<T extends { bytesPresent: boolean }>(
  rows: readonly T[],
  key: AttachmentsAllFilterKey,
): T[] {
  if (key === 'all') return [...rows];
  return rows.filter((row) => attachmentsAllPresenceBucket(row) === key);
}

/** Overview card selects All. Found / Not found tap-again returns to All. */
export function selectAttachmentsAllFilter(
  current: AttachmentsAllFilterKey,
  next: AttachmentsAllFilterKey,
): AttachmentsAllFilterKey {
  if (next === 'all') return 'all';
  return current === next ? 'all' : next;
}

export function attachmentsAllFilterEmptyCopy(
  key: AttachmentsAllFilterKey,
): { title: string; body: string } {
  if (key === 'missing') {
    return {
      title: 'No file-not-found attachments',
      body: 'Every linked file is on this phone.',
    };
  }
  return {
    title: 'No files on this phone',
    body: 'These records are linked but the files are missing. Restore the attachments zip.',
  };
}
