/**
 * Build an attachments `.zip` (manifest.json + file bytes).
 * Thin I/O only — caller supplies records whose bytes already exist.
 */

import { Buffer } from 'buffer';
import * as FileSystem from 'expo-file-system/legacy';
import JSZip from 'jszip';

import { normalizeAttachmentMatchId } from '@/domain/attachments';

import {
  parseAttachmentsZipManifest,
  zipRelativePathForAttachment,
  type AttachmentsZipManifestV1,
} from './manifest';

export type AttachmentsZipExportEntry = {
  attachmentId: string;
  originalFilename: string;
  contentType: string | null;
  byteSize: number;
  /** Absolute local URI; bytes must already exist. */
  fileUri: string;
  /** Storage key for presence checks (optional). */
  storageKey?: string;
};

/**
 * Pack `entries` into a zip at `destUri` and return that URI.
 * Uses JSZip + expo-file-system legacy base64 (same Buffer path as Excel I/O).
 */
export async function exportAttachmentsZip(
  entries: readonly AttachmentsZipExportEntry[],
  destUri: string,
  opts?: { exportedAt?: string },
): Promise<string> {
  const zip = new JSZip();
  const exportedAt = opts?.exportedAt ?? new Date().toISOString();
  const files: AttachmentsZipManifestV1['files'] = [];

  const takenLower = new Set<string>();
  const seenIds = new Set<string>();
  for (const entry of entries) {
    const normalizedId = normalizeAttachmentMatchId(entry.attachmentId).toLowerCase();
    if (!normalizedId || seenIds.has(normalizedId)) {
      throw new Error(
        'Invalid attachments backup: duplicate or missing attachment id. Nothing was saved.',
      );
    }
    seenIds.add(normalizedId);
    const originalFilename = entry.originalFilename.trim()
      ? entry.originalFilename
      : entry.attachmentId.trim();
    let fileBase64: string;
    try {
      fileBase64 = await FileSystem.readAsStringAsync(entry.fileUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
    } catch (error) {
      // A file removed after the DB snapshot is skipped; other I/O errors fail.
      try {
        const info = await FileSystem.getInfoAsync(entry.fileUri);
        if (!info.exists) continue;
      } catch {
        // Treat a failed existence check like a missing file.
        continue;
      }
      throw error;
    }
    const relativePath = zipRelativePathForAttachment(
      entry.attachmentId,
      entry.originalFilename,
      takenLower,
    );
    const byteSize = Buffer.from(fileBase64, 'base64').byteLength;
    zip.file(relativePath, fileBase64, { base64: true });
    files.push({
      attachmentId: entry.attachmentId,
      originalFilename,
      contentType: entry.contentType ?? '',
      byteSize,
      relativePath,
    });
  }

  const manifest: AttachmentsZipManifestV1 = parseAttachmentsZipManifest({
    formatVersion: 1,
    exportedAt,
    files,
  });
  zip.file('manifest.json', JSON.stringify(manifest));

  const raw = await zip.generateAsync({ type: 'nodebuffer' });
  const outBase64 = Buffer.from(raw).toString('base64');
  await FileSystem.writeAsStringAsync(destUri, outBase64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return destUri;
}

/** Cache/document path helper for a shareable zip filename. */
export function attachmentsZipCacheUri(fileName: string): string {
  const base = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!base) {
    throw new Error('No writable directory available on this device.');
  }
  return `${base}${fileName}`;
}
