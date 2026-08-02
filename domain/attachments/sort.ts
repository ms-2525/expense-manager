import { filenameExtension } from './filename';

export type AttachmentSortKey =
  | 'name_asc'
  | 'name_desc'
  | 'extension_asc'
  | 'extension_desc'
  | 'size_asc'
  | 'size_desc'
  | 'txn_id_asc'
  | 'txn_id_desc';

export type SortableAttachment = {
  id: string;
  originalFilename: string;
  byteSize: number;
  transactionDisplayId: string;
};

function compareText(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: 'base' });
}

function compareName(a: SortableAttachment, b: SortableAttachment): number {
  return compareText(a.originalFilename, b.originalFilename);
}

/**
 * Extension A↔Z: no-extension rows always last.
 * Within the same extension (or both missing), sort by filename.
 */
function compareExtension(
  a: SortableAttachment,
  b: SortableAttachment,
  direction: 'asc' | 'desc',
): number {
  const extA = filenameExtension(a.originalFilename);
  const extB = filenameExtension(b.originalFilename);
  const missingA = extA == null;
  const missingB = extB == null;
  if (missingA && missingB) return compareName(a, b);
  if (missingA) return 1;
  if (missingB) return -1;
  const byExt =
    direction === 'asc'
      ? compareText(extA, extB)
      : compareText(extB, extA);
  if (byExt !== 0) return byExt;
  return compareName(a, b);
}

export function sortAttachments<T extends SortableAttachment>(
  items: readonly T[],
  key: AttachmentSortKey,
): T[] {
  const copy = [...items];
  copy.sort((a, b) => {
    switch (key) {
      case 'name_asc':
        return compareName(a, b);
      case 'name_desc':
        return compareName(b, a);
      case 'extension_asc':
        return compareExtension(a, b, 'asc');
      case 'extension_desc':
        return compareExtension(a, b, 'desc');
      case 'size_asc':
        return a.byteSize - b.byteSize || compareName(a, b);
      case 'size_desc':
        return b.byteSize - a.byteSize || compareName(a, b);
      case 'txn_id_asc':
        return (
          compareText(a.transactionDisplayId, b.transactionDisplayId) ||
          compareName(a, b)
        );
      case 'txn_id_desc':
        return (
          compareText(b.transactionDisplayId, a.transactionDisplayId) ||
          compareName(a, b)
        );
      default: {
        const _exhaustive: never = key;
        return _exhaustive;
      }
    }
  });
  return copy;
}
