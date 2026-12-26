/**
 * Restore attachment bytes from an attachments `.zip`.
 * Zod validates the manifest; domain/attachments plans match vs reject-all.
 */

import { Buffer } from 'buffer';
import * as FileSystem from 'expo-file-system/legacy';
import JSZip from 'jszip';
import { ZodError } from 'zod';

import {
  MAX_BYTES_PER_FILE,
  MAX_ZIP_UNCOMPRESSED_BYTES,
  normalizeAttachmentMatchId,
  planZipRestore,
  zipMemberBytesAcceptable,
  zipRestoreUncompressedCap,
  type ZipRestorePlan,
  type ZipRestoreRecordHint,
} from '@/domain/attachments';
import {
  absoluteAttachmentUri,
  ensureAttachmentsDirectory,
  relativeStorageKey,
} from '@/storage/local/attachments';
import {
  runDbWrite,
  withDbTransaction,
  type AppDatabase,
} from '@/storage/local/dbWrite';

import {
  attachmentsZipFileTooLargeMessage,
  attachmentsZipNoMatchMessage,
  attachmentsZipPartialWriteMessage,
  attachmentsZipSizeMismatchMessage,
  attachmentsZipTooLargeMessage,
  attachmentsZipWriteFailedMessage,
} from './attachmentsZipRestoreCopy';
import {
  parseAttachmentsZipManifest,
  zipRelativePathForAttachment,
} from './manifest';
import {
  findZipAttachmentFile,
  findZipManifestFile,
  listZipAttachmentMembers,
  missingMatchedZipFiles,
} from './zipEntries';

export type AttachmentsZipImportResult = {
  restored: string[];
  skipped: string[];
};

export type AttachmentsZipPlanResult =
  | { outcome: 'reject_all'; zipFileCount: number }
  | {
      outcome: 'apply';
      matchedIds: string[];
      skippedIds: string[];
    };

export type AttachmentZipMatchRecord = ZipRestoreRecordHint;

export type AttachmentsZipImportContext = {
  db: AppDatabase;
  userId: string;
};

type RestoreZipFile = {
  attachmentId: string;
  originalFilename: string;
  contentType: string;
  byteSize: number | null;
  relativePath: string;
  /** Manifest-declared metadata; omitted members have none to sync. */
  manifestOriginalFilename?: string;
  manifestContentType?: string;
};

type RestorePayload = {
  recordId: string;
  bytes: Uint8Array;
  byteSize: number;
  manifestOriginalFilename?: string;
  manifestContentType?: string;
};

const ATTACHMENT_METADATA_TABLES = [
  'transaction_attachments',
  'account_note_attachments',
  'bill_tracker_note_attachments',
] as const;

type AttachmentMetadataRow = {
  original_filename: string;
  content_type: string | null;
  byte_size: number;
};

type LoadedZipPlan = {
  zip: JSZip;
  manifestPath: string;
  manifest: ReturnType<typeof parseAttachmentsZipManifest>;
  restoreFiles: RestoreZipFile[];
  plan: ZipRestorePlan;
  zipFileCount: number;
};

const MAX_MANIFEST_BYTES = 2 * 1024 * 1024;
const JUNK_MEMBER_NAMES = new Set([
  'desktop.ini',
  'thumbs.db',
  '.ds_store',
]);

function zipPathKey(path: string): string {
  return path.trim().replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase();
}

function isJunkAttachmentMember(relativePath: string): boolean {
  const base = normalizeAttachmentMatchId(relativePath).toLowerCase();
  return JUNK_MEMBER_NAMES.has(base) || base.startsWith('._');
}

/**
 * Uncompressed size from JSZip metadata before inflating (null when JSZip
 * has no declared size to inspect).
 */
function declaredZipMemberBytes(file: JSZip.JSZipObject): number | null {
  const data = (file as unknown as { _data?: unknown })._data;
  if (!data || typeof data !== 'object') return null;
  const declared = (data as { uncompressedSize?: unknown }).uncompressedSize;
  if (
    typeof declared === 'number' &&
    Number.isFinite(declared) &&
    declared >= 0
  ) {
    return declared;
  }
  if (data instanceof Uint8Array) return data.byteLength;
  return null;
}

function uniqueRecordByFilename(
  records: readonly AttachmentZipMatchRecord[],
): Map<string, AttachmentZipMatchRecord | null> {
  const map = new Map<string, AttachmentZipMatchRecord | null>();
  for (const record of records) {
    const key = record.originalFilename.trim().toLowerCase();
    if (!key) continue;
    if (map.has(key)) map.set(key, null);
    else map.set(key, record);
  }
  return map;
}

function recordByExportFilename(
  records: readonly AttachmentZipMatchRecord[],
): Map<string, AttachmentZipMatchRecord> {
  const map = new Map<string, AttachmentZipMatchRecord>();
  const taken = new Set<string>();
  for (const record of records) {
    try {
      const path = zipRelativePathForAttachment(
        record.id,
        record.originalFilename,
        taken,
      );
      const basename = normalizeAttachmentMatchId(path).trim().toLowerCase();
      if (basename && !map.has(basename)) map.set(basename, record);
    } catch {
      // Unsafe live id: not exportable, so no member can belong to it.
    }
  }
  return map;
}

function restoreFilesFromZip(
  manifest: ReturnType<typeof parseAttachmentsZipManifest>,
  zip: JSZip,
  manifestPath: string,
  existingRecords: readonly AttachmentZipMatchRecord[],
): { files: RestoreZipFile[]; unmatchedIds: string[] } {
  const files: RestoreZipFile[] = manifest.files.map((file) => ({
    attachmentId: file.attachmentId,
    originalFilename: file.originalFilename,
    contentType: file.contentType,
    byteSize: file.byteSize,
    relativePath: file.relativePath,
    manifestOriginalFilename: file.originalFilename,
    manifestContentType: file.contentType,
  }));
  const recordsById = new Map<string, AttachmentZipMatchRecord>();
  for (const record of existingRecords) {
    const key = normalizeAttachmentMatchId(record.id);
    if (key && !recordsById.has(key)) recordsById.set(key, record);
  }
  const byFilename = uniqueRecordByFilename(existingRecords);
  const byExportFilename = recordByExportFilename(existingRecords);
  const listedIds = new Set<string>();
  const listedPaths = new Set<string>();
  for (const file of manifest.files) {
    const id = normalizeAttachmentMatchId(file.attachmentId);
    if (id) listedIds.add(id);
    listedPaths.add(zipPathKey(file.relativePath));
  }
  const usedRecordIds = new Set<string>();
  const unmatchedIds: string[] = [];
  for (const member of listZipAttachmentMembers(zip, manifestPath)) {
    if (listedPaths.has(zipPathKey(member.relativePath))) continue;
    const basename = normalizeAttachmentMatchId(member.relativePath).trim();
    // Old-layout backups name members `files/{id}` (no extension). Exact
    // basename only: never strip an extension (a filename stem could
    // coincide with another attachment's id).
    const exactRecord = basename ? recordsById.get(basename) : undefined;
    if (exactRecord) {
      if (listedIds.has(basename) || usedRecordIds.has(basename)) continue;
      usedRecordIds.add(basename);
      listedIds.add(basename);
      listedPaths.add(zipPathKey(member.relativePath));
      files.push({
        attachmentId: exactRecord.id,
        originalFilename: exactRecord.originalFilename,
        contentType: '',
        // Omitted from the manifest: no declared size to enforce.
        byteSize: null,
        relativePath: member.relativePath,
      });
      continue;
    }
    // New-layout backups name members `files/{exported filename}`; rematch
    // omitted manifest rows by simulated export name, then unique filename.
    const basenameKey = basename.toLowerCase();
    const candidates = [
      byExportFilename.get(basenameKey) ?? null,
      byFilename.get(basenameKey) ?? null,
    ];
    const record =
      candidates.find((candidate) => {
        if (!candidate) return false;
        const key = normalizeAttachmentMatchId(candidate.id);
        return (
          key.length > 0 &&
          !listedIds.has(key) &&
          !usedRecordIds.has(key)
        );
      }) ?? null;
    if (!record) {
      if (!isJunkAttachmentMember(member.relativePath)) {
        unmatchedIds.push(member.attachmentId);
      }
      continue;
    }
    const recordKey = normalizeAttachmentMatchId(record.id);
    usedRecordIds.add(recordKey);
    listedIds.add(recordKey);
    listedPaths.add(zipPathKey(member.relativePath));
    files.push({
      attachmentId: record.id,
      originalFilename: record.originalFilename,
      contentType: '',
      // Omitted from the manifest: no declared size to enforce.
      byteSize: null,
      relativePath: member.relativePath,
    });
  }
  return { files, unmatchedIds };
}

function toPlanResult(
  plan: ZipRestorePlan,
  zipFileCount: number,
): AttachmentsZipPlanResult {
  if (plan.outcome === 'reject_all') {
    return { outcome: 'reject_all', zipFileCount };
  }
  return {
    outcome: 'apply',
    matchedIds: [...plan.matchedIds],
    skippedIds: [...plan.skippedIds],
  };
}

export async function planAttachmentsZipImport(
  zipUri: string,
  existingRecords: readonly AttachmentZipMatchRecord[],
): Promise<AttachmentsZipPlanResult> {
  const { plan, zipFileCount } = await loadZipPlan(zipUri, existingRecords);
  return toPlanResult(plan, zipFileCount);
}

export async function planAttachmentsZipFromBase64(
  zipBase64: string,
  existingRecords: readonly AttachmentZipMatchRecord[],
): Promise<AttachmentsZipPlanResult> {
  const { plan, zipFileCount } = await loadZipPlanFromBase64(
    zipBase64,
    existingRecords,
  );
  return toPlanResult(plan, zipFileCount);
}

async function loadZipPlan(
  zipUri: string,
  existingRecords: readonly AttachmentZipMatchRecord[],
): Promise<LoadedZipPlan> {
  const zipBase64 = await FileSystem.readAsStringAsync(zipUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return loadZipPlanFromBase64(zipBase64, existingRecords);
}

async function loadZipPlanFromBase64(
  zipBase64: string,
  existingRecords: readonly AttachmentZipMatchRecord[],
): Promise<LoadedZipPlan> {
  const zip = await JSZip.loadAsync(Buffer.from(zipBase64, 'base64'));

  const manifestLoc = findZipManifestFile(zip);
  if (!manifestLoc) {
    throw new Error('Invalid attachments backup: missing manifest.json.');
  }
  const declaredManifestBytes = declaredZipMemberBytes(manifestLoc.file);
  if (declaredManifestBytes != null && declaredManifestBytes > MAX_MANIFEST_BYTES) {
    throw new Error('Invalid attachments backup: manifest.json is too large.');
  }

  let manifestText: string;
  try {
    manifestText = await manifestLoc.file.async('string');
  } catch {
    throw new Error('Invalid attachments backup: manifest.json could not be read.');
  }
  if (Buffer.byteLength(manifestText, 'utf8') > MAX_MANIFEST_BYTES) {
    throw new Error('Invalid attachments backup: manifest.json is too large.');
  }

  let raw: unknown;
  try {
    raw = JSON.parse(manifestText);
  } catch {
    throw new Error(
      'Invalid attachments backup: manifest.json is not valid JSON.',
    );
  }

  let manifest;
  try {
    manifest = parseAttachmentsZipManifest(raw);
  } catch (e) {
    if (e instanceof ZodError) {
      throw new Error(
        'Invalid attachments backup: manifest.json failed validation.',
      );
    }
    throw e;
  }

  const existingIds = new Set(existingRecords.map((r) => r.id));
  const { files: restoreFiles, unmatchedIds } = restoreFilesFromZip(
    manifest,
    zip,
    manifestLoc.path,
    existingRecords,
  );
  const plan = planZipRestore(
    restoreFiles.map((f) => f.attachmentId),
    existingIds,
    {
      files: restoreFiles.map((f) => ({
        attachmentId: f.attachmentId,
        originalFilename: f.originalFilename,
        byteSize: f.byteSize ?? 0,
      })),
      records: existingRecords,
    },
  );
  if (plan.outcome === 'apply' && unmatchedIds.length > 0) {
    plan.skippedIds.push(...unmatchedIds);
  }
  const zipFileCount = restoreFiles.length + unmatchedIds.length;
  return {
    zip,
    manifestPath: manifestLoc.path,
    manifest,
    restoreFiles,
    plan,
    zipFileCount,
  };
}

export async function loadAttachmentsZipFromUri(
  zipUri: string,
  existingRecords: readonly AttachmentZipMatchRecord[],
): Promise<LoadedZipPlan> {
  return loadZipPlan(zipUri, existingRecords);
}

/**
 * Align restored rows with the bytes/zip entry that actually landed: byte_size
 * from decoded bytes; manifest filename/content type when the zip declared them.
 * One DB transaction so a crash never leaves half the metadata updated.
 */
async function syncRestoredAttachmentMetadata(
  db: AppDatabase,
  userId: string,
  payloads: readonly RestorePayload[],
): Promise<void> {
  if (payloads.length === 0) return;
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      const updatedAt = new Date().toISOString();
      for (const payload of payloads) {
        if (!Number.isInteger(payload.byteSize) || payload.byteSize < 0) {
          throw new Error('Invalid restored attachment size.');
        }
        const manifestName = payload.manifestOriginalFilename?.trim()
          ? payload.manifestOriginalFilename
          : null;
        const manifestType = payload.manifestContentType?.trim()
          ? payload.manifestContentType
          : null;
        for (const table of ATTACHMENT_METADATA_TABLES) {
          const row = await db.getFirstAsync<AttachmentMetadataRow>(
            `SELECT original_filename, content_type, byte_size FROM ${table}
             WHERE id = ? AND user_id = ?`,
            payload.recordId,
            userId,
          );
          if (!row) continue;
          const nextFilename = manifestName ?? row.original_filename;
          const nextContentType = manifestType ?? row.content_type;
          if (
            row.byte_size === payload.byteSize &&
            row.original_filename === nextFilename &&
            row.content_type === nextContentType
          ) {
            continue;
          }
          await db.runAsync(
            `UPDATE ${table}
             SET original_filename = ?, content_type = ?, byte_size = ?, updated_at = ?
             WHERE id = ? AND user_id = ?`,
            nextFilename,
            nextContentType,
            payload.byteSize,
            updatedAt,
            payload.recordId,
            userId,
          );
        }
      }
    });
  });
}

export async function importLoadedAttachmentsZip(
  loaded: LoadedZipPlan,
  existingRecords: readonly AttachmentZipMatchRecord[],
  context?: AttachmentsZipImportContext,
): Promise<AttachmentsZipImportResult> {
  const { zip, manifestPath, restoreFiles, plan, zipFileCount } = loaded;

  if (plan.outcome === 'reject_all') {
    throw new Error(
      attachmentsZipNoMatchMessage({
        zipFileCount,
        recordCount: existingRecords.length,
      }),
    );
  }

  const byId = new Map(
    restoreFiles.map((f) => [f.attachmentId, f] as const),
  );

  const missing = missingMatchedZipFiles(
    zip,
    plan.matches.map((match) => {
      const meta = byId.get(match.zipAttachmentId);
      return {
        zipAttachmentId: match.zipAttachmentId,
        relativePath: meta?.relativePath ?? '',
      };
    }),
    manifestPath,
  );
  if (missing.length > 0) {
    throw new Error(attachmentsZipPartialWriteMessage(0, plan.matches.length));
  }

  const matchedFiles = plan.matches.map((match) => byId.get(match.zipAttachmentId));
  const anyUnknownSize = matchedFiles.some(
    (file) => file == null || file.byteSize == null,
  );
  const summedKnownBytes = matchedFiles.reduce((sum, file) => {
    const size = file?.byteSize;
    return sum + (typeof size === 'number' && Number.isFinite(size) ? size : 0);
  }, 0);
  const uncompressedCap = anyUnknownSize
    ? MAX_ZIP_UNCOMPRESSED_BYTES
    : zipRestoreUncompressedCap(summedKnownBytes);

  const payloads: RestorePayload[] = [];
  let uncompressedSoFar = 0;
  for (const match of plan.matches) {
    const meta = byId.get(match.zipAttachmentId);
    if (!meta) {
      throw new Error(attachmentsZipPartialWriteMessage(0, plan.matches.length));
    }
    const fileEntry = findZipAttachmentFile(
      zip,
      meta.relativePath,
      meta.attachmentId,
      manifestPath,
    );
    if (!fileEntry) {
      throw new Error(attachmentsZipPartialWriteMessage(0, plan.matches.length));
    }
    const declaredBytes = declaredZipMemberBytes(fileEntry);
    if (declaredBytes != null) {
      if (meta.byteSize != null && declaredBytes !== meta.byteSize) {
        throw new Error(attachmentsZipSizeMismatchMessage());
      }
      if (declaredBytes > MAX_BYTES_PER_FILE) {
        throw new Error(attachmentsZipFileTooLargeMessage());
      }
      if (uncompressedSoFar + declaredBytes > uncompressedCap) {
        throw new Error(attachmentsZipTooLargeMessage());
      }
    }
    const bytes = await fileEntry.async('uint8array');
    const check = zipMemberBytesAcceptable({
      decodedBytes: bytes.byteLength,
      manifestByteSize: meta.byteSize,
      uncompressedSoFar,
      uncompressedCap,
    });
    if (!check.ok) {
      if (check.reason === 'size_mismatch') {
        throw new Error(attachmentsZipSizeMismatchMessage());
      }
      if (check.reason === 'file_too_large') {
        throw new Error(attachmentsZipFileTooLargeMessage());
      }
      throw new Error(attachmentsZipTooLargeMessage());
    }
    uncompressedSoFar += bytes.byteLength;
    payloads.push({
      recordId: match.recordId,
      bytes,
      byteSize: bytes.byteLength,
      manifestOriginalFilename: meta.manifestOriginalFilename,
      manifestContentType: meta.manifestContentType,
    });
  }

  await ensureAttachmentsDirectory();

  const parts: string[] = [];
  const backups: { dest: string; bak: string }[] = [];
  const newDests: string[] = [];
  try {
    // Write every part first so an I/O failure leaves the user's files intact.
    const staged = payloads.map((payload) => {
      const dest = absoluteAttachmentUri(relativeStorageKey(payload.recordId));
      const part = `${dest}.part`;
      parts.push(part);
      return { dest, part, payload };
    });
    for (const item of staged) {
      const fileBase64 = Buffer.from(item.payload.bytes).toString('base64');
      await FileSystem.writeAsStringAsync(item.part, fileBase64, {
        encoding: FileSystem.EncodingType.Base64,
      });
    }
    // Swap in each file; keep the old bytes aside until every swap succeeds.
    for (const item of staged) {
      const destInfo = await FileSystem.getInfoAsync(item.dest);
      if (destInfo.exists) {
        const bak = `${item.dest}.bak`;
        await FileSystem.deleteAsync(bak, { idempotent: true });
        await FileSystem.moveAsync({ from: item.dest, to: bak });
        backups.push({ dest: item.dest, bak });
      } else {
        newDests.push(item.dest);
      }
      await FileSystem.moveAsync({ from: item.part, to: item.dest });
    }
    if (context) {
      await syncRestoredAttachmentMetadata(
        context.db,
        context.userId,
        payloads,
      );
    }
    for (const backup of backups) {
      await FileSystem.deleteAsync(backup.bak, { idempotent: true }).catch(
        () => {},
      );
    }
  } catch {
    let rollbackComplete = true;
    for (const dest of newDests.reverse()) {
      try {
        await FileSystem.deleteAsync(dest, { idempotent: true });
      } catch {
        rollbackComplete = false;
      }
    }
    for (const backup of backups.reverse()) {
      try {
        await FileSystem.deleteAsync(backup.dest, { idempotent: true });
        await FileSystem.moveAsync({ from: backup.bak, to: backup.dest });
      } catch {
        rollbackComplete = false;
      }
    }
    for (const part of parts) {
      try {
        await FileSystem.deleteAsync(part, { idempotent: true });
      } catch {
        rollbackComplete = false;
      }
    }
    throw new Error(attachmentsZipWriteFailedMessage(rollbackComplete));
  }

  return {
    restored: payloads.map((p) => p.recordId),
    skipped: [...plan.skippedIds],
  };
}

export async function importAttachmentsZip(
  zipUri: string,
  existingRecords: readonly AttachmentZipMatchRecord[],
  context?: AttachmentsZipImportContext,
): Promise<AttachmentsZipImportResult> {
  const loaded = await loadZipPlan(zipUri, existingRecords);
  return importLoadedAttachmentsZip(loaded, existingRecords, context);
}
