/**
 * `.embackup` text file I/O (ticket 15).
 */

import * as FileSystem from 'expo-file-system/legacy';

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
  return FileSystem.readAsStringAsync(fileUri, {
    encoding: FileSystem.EncodingType.UTF8,
  });
}
