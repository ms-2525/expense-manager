/**
 * `.embackup` text file I/O (ticket 15).
 */

import * as FileSystem from 'expo-file-system/legacy';

import {
  BACKUP_TOO_LARGE_MESSAGE,
  MAX_BACKUP_FILE_BYTES,
} from './types';

export function cacheBackupFileUri(fileName: string): string {
  const base = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!base) {
    throw new Error('No writable directory available on this device.');
  }
  return `${base}${fileName}`;
}

export async function writeBackupFile(
  fileUri: string,
  json: string,
): Promise<void> {
  await FileSystem.writeAsStringAsync(fileUri, json, {
    encoding: FileSystem.EncodingType.UTF8,
  });
}

export async function readBackupFile(fileUri: string): Promise<string> {
  let tooLarge = false;
  try {
    const info = await FileSystem.getInfoAsync(fileUri);
    if (
      info.exists &&
      !info.isDirectory &&
      info.size > MAX_BACKUP_FILE_BYTES
    ) {
      tooLarge = true;
    }
  } catch {
    // Fall through to read + parse caps.
  }
  if (tooLarge) throw new Error(BACKUP_TOO_LARGE_MESSAGE);
  return FileSystem.readAsStringAsync(fileUri, {
    encoding: FileSystem.EncodingType.UTF8,
  });
}
