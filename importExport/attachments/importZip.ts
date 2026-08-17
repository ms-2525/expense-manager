/**
 * Restore attachment bytes from an attachments `.zip`.
 * Zod validates the manifest; domain/attachments plans match vs reject-all.
 */

import { Buffer } from 'buffer';
import * as FileSystem from 'expo-file-system/legacy';
import JSZip from 'jszip';
import { ZodError } from 'zod';

import { planZipRestore } from '@/domain/attachments';
import {
  absoluteAttachmentUri,
  ensureAttachmentsDirectory,
  relativeStorageKey,
} from '@/storage/local/attachments';

import { parseAttachmentsZipManifest } from './manifest';

export type AttachmentsZipImportResult = {
  restored: string[];
  skipped: string[];
};

export type AttachmentsZipPlanResult =
  | { outcome: 'reject_all' }
  | { outcome: 'apply'; matchedIds: string[]; skippedIds: string[] };

export async function planAttachmentsZipImport(
  zipUri: string,
  existingAttachmentIds: ReadonlySet<string>,
): Promise<AttachmentsZipPlanResult> {
  const { plan } = await loadZipPlan(zipUri, existingAttachmentIds);
  if (plan.outcome === 'reject_all') return { outcome: 'reject_all' };
  return {
    outcome: 'apply',
    matchedIds: [...plan.matchedIds],
    skippedIds: [...plan.skippedIds],
  };
}

async function loadZipPlan(
  zipUri: string,
  existingAttachmentIds: ReadonlySet<string>,
) {
  const zipBase64 = await FileSystem.readAsStringAsync(zipUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const zip = await JSZip.loadAsync(Buffer.from(zipBase64, 'base64'));

  const manifestEntry = zip.file('manifest.json');
  if (!manifestEntry) {
    throw new Error('Invalid attachments backup: missing manifest.json.');
  }

  let raw: unknown;
  try {
    raw = JSON.parse(await manifestEntry.async('string'));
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

  const plan = planZipRestore(
    manifest.files.map((f) => f.attachmentId),
    existingAttachmentIds,
  );
  return { zip, manifest, plan };
}

export async function importAttachmentsZip(
  zipUri: string,
  existingAttachmentIds: ReadonlySet<string>,
): Promise<AttachmentsZipImportResult> {
  const { zip, manifest, plan } = await loadZipPlan(
    zipUri,
    existingAttachmentIds,
  );

  if (plan.outcome === 'reject_all') {
    throw new Error(
      'No matching attachment records found. Nothing was restored.',
    );
  }

  const byId = new Map(
    manifest.files.map((f) => [f.attachmentId, f] as const),
  );

  await ensureAttachmentsDirectory();

  const restored: string[] = [];
  for (const id of plan.matchedIds) {
    const meta = byId.get(id);
    if (!meta) {
      throw new Error(
        `Invalid attachments backup: missing manifest entry for ${id}.`,
      );
    }
    const fileEntry = zip.file(meta.relativePath);
    if (!fileEntry) {
      throw new Error(
        `Invalid attachments backup: missing file for attachment ${id}.`,
      );
    }
    const fileBase64 = await fileEntry.async('base64');
    const dest = absoluteAttachmentUri(relativeStorageKey(id));
    await FileSystem.writeAsStringAsync(dest, fileBase64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    restored.push(id);
  }

  return { restored, skipped: [...plan.skippedIds] };
}
