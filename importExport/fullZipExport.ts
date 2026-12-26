/**
 * One-tap Full ZIP Export: Excel (masters ON) + full .embackup + attachments
 * zip (when present), all at the root of one shareable .zip.
 */

import { Buffer } from 'buffer';
import { format } from 'date-fns';
import * as FileSystem from 'expo-file-system/legacy';

import {
  exportAttachmentsZip,
  filterPresentAttachmentExportEntries,
  listAttachmentExportEntries,
} from '@/importExport/attachments';
import {
  buildExportFileName,
  buildExportWorkbook,
  cacheFileUri,
  loadExportData,
  writeWorkbookToUri,
} from '@/importExport/excel';
import {
  buildBackupFileName,
  serializeBackup,
  stringifyBackup,
} from '@/importExport/fullBackup';
import {
  buildFullZipFileName,
  packFullZipBase64,
  type FullZipFile,
} from '@/importExport/fullZipPack';
import { shareCacheFileThenDelete } from '@/importExport/shareCacheFile';
import { runDbReadSnapshot } from '@/storage/local/dbWrite';
import type { AppDatabase } from '@/storage/local';

async function readBase64(uri: string): Promise<string> {
  return FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
}

export type FullZipExportResult = {
  status: 'shared' | 'saved';
  fileName: string;
  attachmentCount: number;
};

export async function exportAndShareFullZip(
  db: AppDatabase,
  userId: string,
): Promise<FullZipExportResult> {
  const now = new Date();
  const stamp = format(now, 'yyyy-MM-dd_HH-mm');
  const excelName = buildExportFileName(now);
  const backupName = buildBackupFileName(now);
  const zipName = buildFullZipFileName(now);
  const attachmentsName = `attachments_backup_${stamp}.zip`;
  const destUri = cacheFileUri(zipName);
  const tempUris: string[] = [];
  /** Cleared once the share helper owns `destUri` (deleted on share, kept on saved). */
  let cleanDestOnExit = true;
  try {
    const { data, backupBase64, allEntries } = await runDbReadSnapshot(
      db,
      async () => {
        const data = await loadExportData(db, userId);
        const backupBase64 = Buffer.from(
          stringifyBackup(await serializeBackup(db, userId, now)),
          'utf8',
        ).toString('base64');
        // Stat files after the DB snapshot ends so the write lock stays short.
        const allEntries = await listAttachmentExportEntries(db, userId);
        return { data, backupBase64, allEntries };
      },
    );
    const entries = await filterPresentAttachmentExportEntries(allEntries);
    const workbook = buildExportWorkbook(data.transactions, data.nameMaps, {
      includeMasters: true,
      masters: data.masters,
    });
    const excelUri = cacheFileUri(excelName);
    tempUris.push(excelUri);
    await writeWorkbookToUri(workbook, excelUri);

    const files: FullZipFile[] = [
      { name: excelName, base64: await readBase64(excelUri) },
      { name: backupName, base64: backupBase64 },
    ];
    if (entries.length > 0) {
      const attachmentsUri = cacheFileUri(attachmentsName);
      tempUris.push(attachmentsUri);
      await exportAttachmentsZip(entries, attachmentsUri, {
        exportedAt: now.toISOString(),
      });
      files.push({
        name: attachmentsName,
        base64: await readBase64(attachmentsUri),
      });
    }

    await FileSystem.writeAsStringAsync(
      destUri,
      await packFullZipBase64(files),
      { encoding: FileSystem.EncodingType.Base64 },
    );
    const share = await shareCacheFileThenDelete(destUri, {
      mimeType: 'application/zip',
      dialogTitle: 'Share full ZIP export',
      UTI: 'public.zip-archive',
    });
    cleanDestOnExit = false;
    return { status: share, fileName: zipName, attachmentCount: entries.length };
  } finally {
    await Promise.all([
      ...tempUris.map((uri) =>
        FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {}),
      ),
      ...(cleanDestOnExit
        ? [FileSystem.deleteAsync(destUri, { idempotent: true }).catch(() => {})]
        : []),
    ]);
  }
}
