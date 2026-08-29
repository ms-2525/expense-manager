/**
 * Restore attachment bytes from an attachments `.zip`.
 * Zod validates the manifest; domain/attachments plans match vs reject-all.
 */

import { Buffer } from 'buffer';
import * as FileSystem from 'expo-file-system/legacy';
import JSZip from 'jszip';
import { ZodError } from 'zod';

import {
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
  attachmentsZipFileTooLargeMessage,
  attachmentsZipNoMatchMessage,
  attachmentsZipPartialWriteMessage,
  attachmentsZipSizeMismatchMessage,
  attachmentsZipTooLargeMessage,
} from './attachmentsZipRestoreCopy';
import { parseAttachmentsZipManifest } from './manifest';
import { findZipAttachmentFile, findZipManifestFile, missingMatchedZipFiles } from './zipEntries';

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

type LoadedZipPlan = {
  zip: JSZip;
  manifestPath: string;
  manifest: ReturnType<typeof parseAttachmentsZipManifest>;
  plan: ZipRestorePlan;
};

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
  const { plan, manifest } = await loadZipPlan(zipUri, existingRecords);
  return toPlanResult(plan, manifest.files.length);
}

export async function planAttachmentsZipFromBase64(
  zipBase64: string,
  existingRecords: readonly AttachmentZipMatchRecord[],
): Promise<AttachmentsZipPlanResult> {
  const { plan, manifest } = await loadZipPlanFromBase64(
    zipBase64,
    existingRecords,
  );
  return toPlanResult(plan, manifest.files.length);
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

  let raw: unknown;
  try {
    raw = JSON.parse(await manifestLoc.file.async('string'));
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
  const plan = planZipRestore(
    manifest.files.map((f) => f.attachmentId),
    existingIds,
    { files: manifest.files, records: existingRecords },
  );
  return { zip, manifestPath: manifestLoc.path, manifest, plan };
}

export async function loadAttachmentsZipFromUri(
  zipUri: string,
  existingRecords: readonly AttachmentZipMatchRecord[],
): Promise<LoadedZipPlan> {
  return loadZipPlan(zipUri, existingRecords);
}

export async function importLoadedAttachmentsZip(
  loaded: LoadedZipPlan,
  existingRecords: readonly AttachmentZipMatchRecord[],
): Promise<AttachmentsZipImportResult> {
  const { zip, manifest, manifestPath, plan } = loaded;

  if (plan.outcome === 'reject_all') {
    throw new Error(
      attachmentsZipNoMatchMessage({
        zipFileCount: manifest.files.length,
        recordCount: existingRecords.length,
      }),
    );
  }

  const byId = new Map(
    manifest.files.map((f) => [f.attachmentId, f] as const),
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

  const summedManifestBytes = manifest.files.reduce(
    (sum, file) => sum + (Number.isFinite(file.byteSize) ? file.byteSize : 0),
    0,
  );
  const uncompressedCap = zipRestoreUncompressedCap(summedManifestBytes);

  const payloads: { recordId: string; bytes: Uint8Array }[] = [];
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
    payloads.push({ recordId: match.recordId, bytes });
  }

  await ensureAttachmentsDirectory();

  const writtenDests: string[] = [];
  const partUris: string[] = [];
  try {
    for (const payload of payloads) {
      const dest = absoluteAttachmentUri(relativeStorageKey(payload.recordId));
      const part = `${dest}.part`;
      partUris.push(part);
      const fileBase64 = Buffer.from(payload.bytes).toString('base64');
      await FileSystem.writeAsStringAsync(part, fileBase64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const destInfo = await FileSystem.getInfoAsync(dest);
      if (destInfo.exists) {
        await FileSystem.deleteAsync(dest, { idempotent: true });
      }
      await FileSystem.moveAsync({ from: part, to: dest });
      writtenDests.push(dest);
    }
  } catch (error) {
    for (const part of partUris) {
      await FileSystem.deleteAsync(part, { idempotent: true });
    }
    for (const dest of writtenDests) {
      await FileSystem.deleteAsync(dest, { idempotent: true });
    }
    if (error instanceof Error && error.message.includes('not a complete restore')) {
      throw error;
    }
    throw new Error(
      attachmentsZipPartialWriteMessage(0, plan.matches.length),
    );
  }

  return {
    restored: payloads.map((p) => p.recordId),
    skipped: [...plan.skippedIds],
  };
}

export async function importAttachmentsZip(
  zipUri: string,
  existingRecords: readonly AttachmentZipMatchRecord[],
): Promise<AttachmentsZipImportResult> {
  const loaded = await loadZipPlan(zipUri, existingRecords);
  return importLoadedAttachmentsZip(loaded, existingRecords);
}
