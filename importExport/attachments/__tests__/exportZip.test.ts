import { Buffer } from 'buffer';
import JSZip from 'jszip';

import { exportAttachmentsZip } from '../exportZip';

const mockWritten = new Map<string, string>();
const mockFileBodies = new Map<string, string>();

jest.mock('expo-file-system/legacy', () => ({
  EncodingType: { Base64: 'base64' },
  cacheDirectory: 'file:///cache/',
  documentDirectory: 'file:///docs/',
  readAsStringAsync: jest.fn(async (uri: string) => {
    const body = mockFileBodies.get(uri);
    if (body == null) throw new Error(`missing ${uri}`);
    return body;
  }),
  writeAsStringAsync: jest.fn(async (uri: string, data: string) => {
    mockWritten.set(uri, data);
  }),
}));

describe('exportAttachmentsZip', () => {
  beforeEach(() => {
    mockWritten.clear();
    mockFileBodies.clear();
  });

  it('stores the actual packed byte length in the manifest, not stale DB size', async () => {
    mockFileBodies.set('file:///docs/attachments/att-1', 'aGVsbG8=');
    const dest = 'file:///cache/out.zip';
    await exportAttachmentsZip(
      [
        {
          attachmentId: 'att-1',
          originalFilename: 'My Receipt.jpg',
          contentType: 'image/jpeg',
          byteSize: 999,
          fileUri: 'file:///docs/attachments/att-1',
        },
      ],
      dest,
      { exportedAt: '2026-08-29T00:00:00.000Z' },
    );

    const zip = await JSZip.loadAsync(
      Buffer.from(mockWritten.get(dest)!, 'base64'),
    );
    const manifest = JSON.parse(
      await zip.file('manifest.json')!.async('string'),
    );
    expect(manifest.files).toEqual([
      {
        attachmentId: 'att-1',
        originalFilename: 'My Receipt.jpg',
        contentType: 'image/jpeg',
        byteSize: 5,
        relativePath: 'files/My Receipt.jpg',
      },
    ]);
    expect(await zip.file('files/My Receipt.jpg')!.async('string')).toBe(
      'hello',
    );
  });

  it('rejects blank or duplicate (case-insensitive) attachment ids before writing', async () => {
    mockFileBodies.set('file:///docs/attachments/att-1', 'aGVsbG8=');
    await expect(
      exportAttachmentsZip(
        [
          {
            attachmentId: '   ',
            originalFilename: 'a.jpg',
            contentType: 'image/jpeg',
            byteSize: 5,
            fileUri: 'file:///docs/attachments/att-1',
          },
        ],
        'file:///cache/out.zip',
      ),
    ).rejects.toThrow(/duplicate or missing attachment id/i);
    await expect(
      exportAttachmentsZip(
        [
          {
            attachmentId: 'att-1',
            originalFilename: 'a.jpg',
            contentType: 'image/jpeg',
            byteSize: 5,
            fileUri: 'file:///docs/attachments/att-1',
          },
          {
            attachmentId: 'ATT-1',
            originalFilename: 'b.jpg',
            contentType: 'image/jpeg',
            byteSize: 5,
            fileUri: 'file:///docs/attachments/att-1',
          },
        ],
        'file:///cache/out.zip',
      ),
    ).rejects.toThrow(/duplicate or missing attachment id/i);
    expect(mockWritten.has('file:///cache/out.zip')).toBe(false);
  });
});
