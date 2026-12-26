import { Buffer } from 'buffer';
import { format } from 'date-fns';
import * as FileSystem from 'expo-file-system/legacy';
import JSZip from 'jszip';

import {
  exportAttachmentsZip,
  filterPresentAttachmentExportEntries,
  listAttachmentExportEntries,
} from '@/importExport/attachments';
import {
  buildExportWorkbook,
  loadExportData,
  writeWorkbookToUri,
} from '@/importExport/excel';
import { serializeBackup } from '@/importExport/fullBackup';
import { exportAndShareFullZip } from '@/importExport/fullZipExport';
import {
  buildFullZipFileName,
  packFullZipBase64,
} from '@/importExport/fullZipPack';
import { shareCacheFileThenDelete } from '@/importExport/shareCacheFile';
import type { AppDatabase } from '@/storage/local';

jest.mock('expo-file-system/legacy', () => ({
  readAsStringAsync: jest.fn(),
  writeAsStringAsync: jest.fn(),
  deleteAsync: jest.fn(),
  EncodingType: { Base64: 'base64' },
}));
jest.mock('@/importExport/attachments', () => ({
  exportAttachmentsZip: jest.fn(),
  filterPresentAttachmentExportEntries: jest.fn(),
  listAttachmentExportEntries: jest.fn(),
}));
jest.mock('@/importExport/excel', () => {
  const { buildExportFileName } = jest.requireActual(
    '@/importExport/excel/exportFilename',
  );
  return {
    buildExportFileName,
    buildExportWorkbook: jest.fn(),
    cacheFileUri: jest.fn((name: string) => `file:///cache/${name}`),
    loadExportData: jest.fn(),
    writeWorkbookToUri: jest.fn(),
  };
});
jest.mock('@/importExport/fullBackup', () => {
  const { buildBackupFileName } = jest.requireActual(
    '@/importExport/fullBackup/backupFileName',
  );
  return {
    buildBackupFileName,
    serializeBackup: jest.fn(),
    stringifyBackup: (file: unknown) => JSON.stringify(file),
  };
});
jest.mock('@/importExport/shareCacheFile', () => ({
  shareCacheFileThenDelete: jest.fn(),
}));

const readMock = FileSystem.readAsStringAsync as jest.Mock;
const writeMock = FileSystem.writeAsStringAsync as jest.Mock;
const deleteMock = FileSystem.deleteAsync as jest.Mock;
const entriesMock = listAttachmentExportEntries as jest.Mock;
const filterPresentMock = filterPresentAttachmentExportEntries as jest.Mock;
const attachmentsZipMock = exportAttachmentsZip as jest.Mock;
const loadMock = loadExportData as jest.Mock;
const buildWorkbookMock = buildExportWorkbook as jest.Mock;
const writeWorkbookMock = writeWorkbookToUri as jest.Mock;
const serializeMock = serializeBackup as jest.Mock;
const shareMock = shareCacheFileThenDelete as jest.Mock;
const fakeDb = {
  isInTransactionSync: () => false,
  execAsync: jest.fn(async () => undefined),
} as unknown as AppDatabase;

describe('buildFullZipFileName', () => {
  it('uses the WM$G short name with a 24h timestamp', () => {
    expect(buildFullZipFileName(new Date(2026, 11, 26, 13, 33))).toBe(
      'WM$G-full-export-2026-12-26_13-33.zip',
    );
  });
});

describe('packFullZipBase64', () => {
  it('stores every file at the zip root with its bytes intact', async () => {
    const base64 = await packFullZipBase64([
      {
        name: 'all_transactions_export_2026-12-26_13-33.xlsx',
        base64: Buffer.from('xlsx-bytes').toString('base64'),
      },
      {
        name: 'WM$G-backup-2026-12-26_13-33.embackup',
        base64: Buffer.from('{"formatVersion":1}').toString('base64'),
      },
    ]);
    const zip = await JSZip.loadAsync(Buffer.from(base64, 'base64'));
    const names = Object.keys(zip.files).sort();
    expect(names).toEqual(
      [
        'all_transactions_export_2026-12-26_13-33.xlsx',
        'WM$G-backup-2026-12-26_13-33.embackup',
      ].sort(),
    );
    expect(
      await zip
        .file('all_transactions_export_2026-12-26_13-33.xlsx')!
        .async('string'),
    ).toBe('xlsx-bytes');
    expect(
      await zip
        .file('WM$G-backup-2026-12-26_13-33.embackup')!
        .async('string'),
    ).toBe('{"formatVersion":1}');
  });
});

describe('exportAndShareFullZip', () => {
  const files = new Map<string, string>();
  let outerUri: string | null;
  let outerBase64: string | null;
  let shareStatus: 'shared' | 'saved';
  let loadedData: {
    transactions: unknown[];
    nameMaps: { accountName: Map<string, string> };
    masters: { accounts: { name: string }[] };
  };

  beforeEach(() => {
    jest.clearAllMocks();
    files.clear();
    outerUri = null;
    outerBase64 = null;
    shareStatus = 'shared';
    loadedData = {
      transactions: [{ id: 't1' }],
      nameMaps: { accountName: new Map([['a1', 'Cash']]) },
      masters: { accounts: [{ name: 'Cash' }] },
    };

    readMock.mockImplementation(async (uri: string) => {
      const b64 = files.get(uri);
      if (b64 == null) throw new Error(`missing file ${uri}`);
      return b64;
    });
    writeMock.mockImplementation(async (uri: string, data: string) => {
      files.set(uri, data);
      if (uri.endsWith('.zip') && uri.includes('full-export')) {
        outerUri = uri;
        outerBase64 = data;
      }
    });
    deleteMock.mockImplementation(async (uri: string) => {
      files.delete(uri);
    });
    shareMock.mockImplementation(async (uri: string) => {
      if (shareStatus === 'saved') return 'saved';
      files.delete(uri);
      return 'shared';
    });

    loadMock.mockResolvedValue(loadedData);
    buildWorkbookMock.mockReturnValue({ kind: 'workbook' });
    writeWorkbookMock.mockImplementation(
      async (workbook: { kind?: string }, uri: string) => {
        files.set(
          uri,
          Buffer.from(`xlsx:${workbook.kind}`).toString('base64'),
        );
        return uri;
      },
    );
    serializeMock.mockImplementation(
      async (_db: unknown, _userId: string, exportedAt: Date) => ({
        formatVersion: 1,
        exportedAt: exportedAt.toISOString(),
        tables: { user_profile: [{ id: 'u1', pin_hash: null }] },
      }),
    );
    entriesMock.mockResolvedValue([]);
    filterPresentMock.mockImplementation(async (entries: unknown[]) => entries);
    attachmentsZipMock.mockImplementation(
      async (
        entries: {
          attachmentId: string;
          originalFilename: string;
          contentType: string | null;
          byteSize: number;
        }[],
        destUri: string,
        opts?: { exportedAt?: string },
      ) => {
        const zip = new JSZip();
        const manifestFiles = [];
        for (const entry of entries) {
          const relativePath = `files/${entry.originalFilename}`;
          zip.file(
            relativePath,
            Buffer.from(`file-bytes:${entry.attachmentId}`).toString('base64'),
            { base64: true },
          );
          manifestFiles.push({
            attachmentId: entry.attachmentId,
            originalFilename: entry.originalFilename,
            contentType: entry.contentType ?? '',
            byteSize: entry.byteSize,
            relativePath,
          });
        }
        zip.file(
          'manifest.json',
          JSON.stringify({
            formatVersion: 1,
            exportedAt: opts?.exportedAt ?? '',
            files: manifestFiles,
          }),
        );
        const raw = await zip.generateAsync({ type: 'nodebuffer' });
        files.set(destUri, Buffer.from(raw).toString('base64'));
        return destUri;
      },
    );
  });

  async function outerZip(): Promise<JSZip> {
    expect(outerBase64).not.toBeNull();
    return JSZip.loadAsync(Buffer.from(outerBase64!, 'base64'));
  }

  it('packs Excel (masters ON), .embackup and attachments at the root with one shared stamp', async () => {
    entriesMock.mockResolvedValue([
      {
        attachmentId: 'a1',
        originalFilename: 'receipt.jpg',
        contentType: 'image/jpeg',
        byteSize: 12,
        fileUri: 'file:///attachments/a1',
      },
    ]);

    const result = await exportAndShareFullZip(fakeDb, 'u1');

    expect(result.status).toBe('shared');
    expect(result.attachmentCount).toBe(1);
    const dbExec = (fakeDb as unknown as { execAsync: jest.Mock }).execAsync;
    expect(dbExec).toHaveBeenCalledWith('BEGIN IMMEDIATE');
    expect(dbExec).toHaveBeenCalledWith('COMMIT');
    expect(filterPresentMock).toHaveBeenCalledWith([
      {
        attachmentId: 'a1',
        originalFilename: 'receipt.jpg',
        contentType: 'image/jpeg',
        byteSize: 12,
        fileUri: 'file:///attachments/a1',
      },
    ]);
    const match =
      /^WM\$G-full-export-(\d{4}-\d{2}-\d{2}_\d{2}-\d{2})\.zip$/.exec(
        result.fileName,
      );
    expect(match).not.toBeNull();
    const stamp = match![1]!;
    const excelName = `all_transactions_export_${stamp}.xlsx`;
    const backupName = `WM$G-backup-${stamp}.embackup`;
    const attachmentsName = `attachments_backup_${stamp}.zip`;

    expect(loadMock).toHaveBeenCalledWith(fakeDb, 'u1');
    expect(buildWorkbookMock).toHaveBeenCalledWith(
      loadedData.transactions,
      loadedData.nameMaps,
      { includeMasters: true, masters: loadedData.masters },
    );
    expect(serializeMock).toHaveBeenCalledWith(
      fakeDb,
      'u1',
      expect.any(Date),
    );
    const exportedAt = serializeMock.mock.calls[0]![2] as Date;
    expect(format(exportedAt, 'yyyy-MM-dd_HH-mm')).toBe(stamp);

    expect(shareMock).toHaveBeenCalledWith(`file:///cache/${result.fileName}`, {
      mimeType: 'application/zip',
      dialogTitle: 'Share full ZIP export',
      UTI: 'public.zip-archive',
    });

    const zip = await outerZip();
    expect(Object.values(zip.files).every((file) => !file.dir)).toBe(true);
    expect(Object.keys(zip.files).sort()).toEqual(
      [excelName, backupName, attachmentsName].sort(),
    );

    expect(await zip.file(excelName)!.async('string')).toBe(
      'xlsx:workbook',
    );

    const backup = JSON.parse(await zip.file(backupName)!.async('string'));
    expect(backup).toEqual({
      formatVersion: 1,
      exportedAt: exportedAt.toISOString(),
      tables: { user_profile: [{ id: 'u1', pin_hash: null }] },
    });

    expect(attachmentsZipMock).toHaveBeenCalledWith(
      [
        {
          attachmentId: 'a1',
          originalFilename: 'receipt.jpg',
          contentType: 'image/jpeg',
          byteSize: 12,
          fileUri: 'file:///attachments/a1',
        },
      ],
      `file:///cache/${attachmentsName}`,
      { exportedAt: exportedAt.toISOString() },
    );
    const innerZip = await JSZip.loadAsync(
      await zip.file(attachmentsName)!.async('nodebuffer'),
    );
    expect(
      Object.entries(innerZip.files)
        .filter(([, file]) => !file.dir)
        .map(([name]) => name)
        .sort(),
    ).toEqual(['files/receipt.jpg', 'manifest.json'].sort());
    expect(await innerZip.file('files/receipt.jpg')!.async('string')).toBe(
      'file-bytes:a1',
    );
    const manifest = JSON.parse(
      await innerZip.file('manifest.json')!.async('string'),
    );
    expect(manifest.exportedAt).toBe(exportedAt.toISOString());
    expect(manifest.files).toEqual([
      {
        attachmentId: 'a1',
        originalFilename: 'receipt.jpg',
        contentType: 'image/jpeg',
        byteSize: 12,
        relativePath: 'files/receipt.jpg',
      },
    ]);

    // Temp files cleaned; share helper owns (and deletes) the outer zip.
    expect(files.has(`file:///cache/${excelName}`)).toBe(false);
    expect(files.has(`file:///cache/${attachmentsName}`)).toBe(false);
    expect(deleteMock).toHaveBeenCalledWith(`file:///cache/${excelName}`, {
      idempotent: true,
    });
    expect(deleteMock).toHaveBeenCalledWith(
      `file:///cache/${attachmentsName}`,
      { idempotent: true },
    );
  });

  it('skips the attachments zip when no file bytes exist', async () => {
    const result = await exportAndShareFullZip(fakeDb, 'u1');

    expect(result.status).toBe('shared');
    expect(result.attachmentCount).toBe(0);
    expect(attachmentsZipMock).not.toHaveBeenCalled();
    const stamp = /^WM\$G-full-export-(.+)\.zip$/.exec(result.fileName)![1];
    const zip = await outerZip();
    expect(Object.keys(zip.files).sort()).toEqual(
      [
        `all_transactions_export_${stamp}.xlsx`,
        `WM$G-backup-${stamp}.embackup`,
      ].sort(),
    );
  });

  it('returns saved and keeps the outer zip when sharing is unavailable', async () => {
    shareStatus = 'saved';
    const result = await exportAndShareFullZip(fakeDb, 'u1');

    expect(result).toMatchObject({ status: 'saved', attachmentCount: 0 });
    expect(outerUri).toBe(`file:///cache/${result.fileName}`);
    expect(files.has(outerUri!)).toBe(true);
    expect(deleteMock).not.toHaveBeenCalledWith(outerUri!, {
      idempotent: true,
    });
    expect(
      [...files.keys()].filter((uri) => uri.includes('.xlsx')),
    ).toEqual([]);
  });

  it('cleans temp files when attachment zip building fails', async () => {
    entriesMock.mockResolvedValue([
      {
        attachmentId: 'a1',
        originalFilename: 'receipt.jpg',
        contentType: 'image/jpeg',
        byteSize: 12,
        fileUri: 'file:///attachments/a1',
      },
    ]);
    attachmentsZipMock.mockImplementation(async (_entries, destUri: string) => {
      files.set(destUri, Buffer.from('partial').toString('base64'));
      throw new Error('attachments failed');
    });

    await expect(exportAndShareFullZip(fakeDb, 'u1')).rejects.toThrow(
      'attachments failed',
    );
    expect(shareMock).not.toHaveBeenCalled();
    expect([...files.keys()]).toEqual([]);
    expect(deleteMock).toHaveBeenCalledWith(
      expect.stringMatching(/^file:\/\/\/cache\/all_transactions_export_/),
      { idempotent: true },
    );
    expect(deleteMock).toHaveBeenCalledWith(
      expect.stringMatching(/^file:\/\/\/cache\/attachments_backup_/),
      { idempotent: true },
    );
  });

  it('removes the outer zip and temp files when sharing throws', async () => {
    shareMock.mockRejectedValue(new Error('share sheet failed'));

    await expect(exportAndShareFullZip(fakeDb, 'u1')).rejects.toThrow(
      'share sheet failed',
    );
    expect(outerUri).not.toBeNull();
    expect(files.has(outerUri!)).toBe(false);
    expect(deleteMock).toHaveBeenCalledWith(outerUri!, { idempotent: true });
    expect([...files.keys()]).toEqual([]);
  });
});
