export type ZipRestorePlan =
  | { outcome: 'reject_all'; reason: 'no_matches' }
  | {
      outcome: 'apply';
      matchedIds: string[];
      skippedIds: string[];
    };

/**
 * Zip restore planning: match manifest attachment UUIDs to existing records.
 * Zero matches → reject entire import. Partial → apply matched, report skipped.
 */
export function planZipRestore(
  manifestAttachmentIds: readonly string[],
  existingAttachmentIds: ReadonlySet<string>,
): ZipRestorePlan {
  const matchedIds: string[] = [];
  const skippedIds: string[] = [];

  for (const id of manifestAttachmentIds) {
    if (existingAttachmentIds.has(id)) {
      matchedIds.push(id);
    } else {
      skippedIds.push(id);
    }
  }

  if (matchedIds.length === 0) {
    return { outcome: 'reject_all', reason: 'no_matches' };
  }

  return { outcome: 'apply', matchedIds, skippedIds };
}
