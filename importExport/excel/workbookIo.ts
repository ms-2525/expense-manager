/**
 * ExcelJS ↔ device bytes (expo-file-system legacy base64).
 * No hand-rolled XLSX parser — ExcelJS owns the workbook format.
 *
 * RN note: Buffer must exist before ExcelJS zip I/O (see polyfill.ts).
 * Metro resolves exceljs away from the browser min bundle (metro.config.js)
 * to avoid Hermes "Maximum call stack size exceeded" in exceljs.min.js.
 */

import './polyfill';
import { Buffer } from 'buffer';
import ExcelJS from 'exceljs';
import * as FileSystem from 'expo-file-system/legacy';

/** Load a workbook from a local file URI (document picker / cache). */
export async function loadWorkbookFromUri(
  uri: string,
): Promise<ExcelJS.Workbook> {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const workbook = new ExcelJS.Workbook();
  // Real Node Buffer — ExcelJS zip path misbehaves on plain Uint8Array + Hermes.
  // Cast: @types/node Buffer generic vs ExcelJS expected Buffer can disagree under TS 6.
  await workbook.xlsx.load(Buffer.from(base64, 'base64') as never);
  return workbook;
}

/** Write workbook to cache/document path and return the file URI. */
export async function writeWorkbookToUri(
  workbook: ExcelJS.Workbook,
  fileUri: string,
): Promise<string> {
  const raw = await workbook.xlsx.writeBuffer();
  const bytes = new Uint8Array(raw as ArrayBufferLike);
  const base64 = Buffer.from(bytes).toString('base64');
  await FileSystem.writeAsStringAsync(fileUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return fileUri;
}

export function cacheFileUri(fileName: string): string {
  const base = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!base) {
    throw new Error('No writable directory available on this device.');
  }
  return `${base}${fileName}`;
}
