import { filenameExtension, filenameStem } from './filename';
import { isSafeAttachmentId } from './storageKey';

export type ZipRestoreMatch = {
  /** Live SQLite attachment row id (write destination). */
  recordId: string;
  /** Manifest `attachmentId` (zip file lookup). */
  zipAttachmentId: string;
};

export type ZipRestorePlan =
  | { outcome: 'reject_all'; reason: 'no_matches' }
  | {
      outcome: 'apply';
      matchedIds: string[];
      skippedIds: string[];
      matches: ZipRestoreMatch[];
    };

export type ZipRestoreFileHint = {
  attachmentId: string;
  originalFilename: string;
  byteSize: number;
};

export type ZipRestoreRecordHint = {
  id: string;
  originalFilename: string;
  byteSize: number;
};

/**
 * Last path segment so `files/{uuid}` and `attachments/{uuid}` still match `{uuid}`.
 */
export function normalizeAttachmentMatchId(raw: string): string {
  const trimmed = raw.trim().replace(/\\/g, '/');
  if (!trimmed) return '';
  const slash = trimmed.lastIndexOf('/');
  return slash >= 0 ? trimmed.slice(slash + 1) : trimmed;
}

/**
 * Zip member → attachment id. `files/{uuid}.pdf` still matches `{uuid}`
 * (new backups). Names that are not a path-safe id stay as the basename.
 */
export function zipMemberAttachmentId(raw: string): string {
  const base = normalizeAttachmentMatchId(raw);
  if (!base) return '';
  const ext = filenameExtension(base);
  if (!ext) return base;
  const stem = filenameStem(base);
  if (stem && isSafeAttachmentId(stem)) return stem;
  return base;
}

function existingIdIndex(
  existingAttachmentIds: ReadonlySet<string>,
): Map<string, string> {
  const index = new Map<string, string>();
  for (const id of existingAttachmentIds) {
    const key = normalizeAttachmentMatchId(id);
    if (key && !index.has(key)) index.set(key, id);
  }
  return index;
}

function filenameSizeKey(originalFilename: string, byteSize: number): string {
  return `${originalFilename.trim().toLowerCase()}::${byteSize}`;
}

function planByUniqueFilename(
  files: readonly ZipRestoreFileHint[],
  records: readonly ZipRestoreRecordHint[],
): ZipRestorePlan {
  const recordByKey = new Map<string, ZipRestoreRecordHint>();
  const duplicateKeys = new Set<string>();
  for (const record of records) {
    const key = filenameSizeKey(record.originalFilename, record.byteSize);
    if (recordByKey.has(key) || duplicateKeys.has(key)) {
      recordByKey.delete(key);
      duplicateKeys.add(key);
      continue;
    }
    recordByKey.set(key, record);
  }

  const zipKeyCounts = new Map<string, number>();
  for (const file of files) {
    const key = filenameSizeKey(file.originalFilename, file.byteSize);
    zipKeyCounts.set(key, (zipKeyCounts.get(key) ?? 0) + 1);
  }

  const matches: ZipRestoreMatch[] = [];
  const matchedIds: string[] = [];
  const skippedIds: string[] = [];
  const usedRecordIds = new Set<string>();

  for (const file of files) {
    const key = filenameSizeKey(file.originalFilename, file.byteSize);
    const record =
      (zipKeyCounts.get(key) ?? 0) === 1 ? recordByKey.get(key) : undefined;
    if (record && !usedRecordIds.has(record.id)) {
      usedRecordIds.add(record.id);
      matches.push({
        recordId: record.id,
        zipAttachmentId: file.attachmentId,
      });
      matchedIds.push(record.id);
    } else {
      skippedIds.push(file.attachmentId);
    }
  }

  if (matchedIds.length === 0) {
    return { outcome: 'reject_all', reason: 'no_matches' };
  }
  return { outcome: 'apply', matchedIds, skippedIds, matches };
}

/**
 * Zip restore planning: match manifest attachment UUIDs to existing records.
 * IDs compare on the last path segment (`files/{id}` ≡ `{id}`).
 * After UUID matches, unique filename+size runs on the unmatched remainder.
 * Zero UUID matches → same fallback on the whole zip. Still zero → reject.
 * Partial → apply matched, report skipped.
 */
export function planZipRestore(
  manifestAttachmentIds: readonly string[],
  existingAttachmentIds: ReadonlySet<string>,
  hints?: {
    files?: readonly ZipRestoreFileHint[];
    records?: readonly ZipRestoreRecordHint[];
  },
): ZipRestorePlan {
  const index = existingIdIndex(existingAttachmentIds);
  const matches: ZipRestoreMatch[] = [];
  const matchedIds: string[] = [];
  const skippedIds: string[] = [];

  for (const zipAttachmentId of manifestAttachmentIds) {
    const key = normalizeAttachmentMatchId(zipAttachmentId);
    const recordId = key ? index.get(key) : undefined;
    if (recordId) {
      matches.push({ recordId, zipAttachmentId });
      matchedIds.push(recordId);
    } else {
      skippedIds.push(zipAttachmentId);
    }
  }

  if (matchedIds.length === 0) {
    if (hints?.files && hints.records) {
      return planByUniqueFilename(hints.files, hints.records);
    }
    return { outcome: 'reject_all', reason: 'no_matches' };
  }

  if (hints?.files && hints.records && skippedIds.length > 0) {
    const uuidMatched = new Set(matchedIds);
    const unmatchedFiles = hints.files.filter((file) =>
      skippedIds.includes(file.attachmentId),
    );
    const unmatchedRecords = hints.records.filter(
      (record) => !uuidMatched.has(record.id),
    );
    const fallback = planByUniqueFilename(unmatchedFiles, unmatchedRecords);
    if (fallback.outcome === 'apply') {
      return {
        outcome: 'apply',
        matchedIds: [...matchedIds, ...fallback.matchedIds],
        skippedIds: [...fallback.skippedIds],
        matches: [...matches, ...fallback.matches],
      };
    }
  }

  return { outcome: 'apply', matchedIds, skippedIds, matches };
}
