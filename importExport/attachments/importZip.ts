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
  type ZipRestorePlan,
  type ZipRestoreRecordHint,
} from '@/domain/attachments';
import {
  absoluteAttachmentUri,
  ensureAttachmentsDirectory,
  relativeStorageKey,
} from '@/storage/local/attachments';

import { attachmentsZipNoMatchMessage, attachmentsZipPartialWriteMessage } from './attachmentsZipRestoreCopy';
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

export async function importAttachmentsZip(
  zipUri: string,
  existingRecords: readonly AttachmentZipMatchRecord[],
): Promise<AttachmentsZipImportResult> {
  const { zip, manifest, manifestPath, plan } = await loadZipPlan(
    zipUri,
    existingRecords,
  );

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

  await ensureAttachmentsDirectory();

  const restored: string[] = [];
  for (const match of plan.matches) {
    const meta = byId.get(match.zipAttachmentId);
    if (!meta) {
      throw new Error(
        attachmentsZipPartialWriteMessage(restored.length, plan.matches.length),
      );
    }
    const fileEntry = findZipAttachmentFile(
      zip,
      meta.relativePath,
      meta.attachmentId,
      manifestPath,
    );
    if (!fileEntry) {
      throw new Error(
        attachmentsZipPartialWriteMessage(restored.length, plan.matches.length),
      );
    }
    try {
      const fileBase64 = await fileEntry.async('base64');
      const dest = absoluteAttachmentUri(relativeStorageKey(match.recordId));
      await FileSystem.writeAsStringAsync(dest, fileBase64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      restored.push(match.recordId);
    } catch {
      throw new Error(
        attachmentsZipPartialWriteMessage(restored.length, plan.matches.length),
      );
    }
  }

  return { restored, skipped: [...plan.skippedIds] };
}
