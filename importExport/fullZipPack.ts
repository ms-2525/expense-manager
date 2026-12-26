/**
 * Pure helpers for Full ZIP Export (filename + zip packing, no FS).
 */

import { Buffer } from 'buffer';
import { format } from 'date-fns';
import JSZip from 'jszip';

import { APP_SHORT_NAME } from '@/domain/branding';

export const FULL_ZIP_PREFIX = `${APP_SHORT_NAME}-full-export-`;
export const FULL_ZIP_EXT = '.zip';

export function buildFullZipFileName(at: Date = new Date()): string {
  const stamp = format(at, 'yyyy-MM-dd_HH-mm');
  return `${FULL_ZIP_PREFIX}${stamp}${FULL_ZIP_EXT}`;
}

export type FullZipFile = { name: string; base64: string };

export async function packFullZipBase64(
  files: readonly FullZipFile[],
): Promise<string> {
  const zip = new JSZip();
  for (const file of files) {
    zip.file(file.name, file.base64, { base64: true });
  }
  const raw = await zip.generateAsync({ type: 'nodebuffer' });
  return Buffer.from(raw).toString('base64');
}
