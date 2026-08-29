import type { AttachmentDraftItem } from '@/domain/attachments';
import { commitAttachmentDraftForParent } from '../commitAttachmentDraft';
import type { AppDatabase } from '../dbWrite';

const mockFiles = new Map<string, number>();

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///docs/',
  EncodingType: { UTF8: 'utf8', Base64: 'base64' },
  getInfoAsync: jest.fn(async (uri: string) => {
    const key = uri.replace('file:///docs/', '');
    if (!mockFiles.has(key)) {
      return { exists: false, isDirectory: false, uri };
    }
    return { exists: true, isDirectory: false, uri, size: mockFiles.get(key) };
  }),
  deleteAsync: jest.fn(async (uri: string) => {
    mockFiles.delete(uri.replace('file:///docs/', ''));
  }),
  copyAsync: jest.fn(async ({ from, to }: { from: string; to: string }) => {
    const src = from.replace('file:///docs/', '');
    const dest = to.replace('file:///docs/', '');
    mockFiles.set(dest, mockFiles.get(src) ?? 0);
  }),
  makeDirectoryAsync: jest.fn(async () => undefined),
}));

describe('commitAttachmentDraftForParent', () => {
  const db = {} as AppDatabase;
  const item: AttachmentDraftItem = {
    id: 'att-new',
    origin: 'new',
    originalFilename: 'shot.jpg',
    contentType: 'image/jpeg',
    byteSize: 12,
    localUri: 'file:///docs/attachments/temp/att-new',
    pendingRemove: false,
  };

  beforeEach(() => {
    mockFiles.clear();
    mockFiles.set('attachments/temp/att-new', 12);
  });

  it('does not promote bytes when create throws', async () => {
    await expect(
      commitAttachmentDraftForParent(
        db,
        'user-1',
        'txn-1',
        [item],
        'free',
        {
          get: async () => null,
          delete: async () => undefined,
          updateFilename: async () => undefined,
          create: async () => {
            throw new Error('create failed');
          },
        },
      ),
    ).rejects.toThrow('create failed');

    expect(mockFiles.has('attachments/att-new')).toBe(false);
    expect(mockFiles.has('attachments/temp/att-new')).toBe(true);
  });

  it('keeps the row when promote fails after create', async () => {
    const created: string[] = [];
    mockFiles.delete('attachments/temp/att-new');
    await expect(
      commitAttachmentDraftForParent(
        db,
        'user-1',
        'txn-1',
        [item],
        'free',
        {
          get: async () => null,
          delete: async () => undefined,
          updateFilename: async () => undefined,
          create: async (_db, _user, _parent, draftItem) => {
            created.push(draftItem.id);
          },
        },
      ),
    ).rejects.toThrow(/Temporary attachment file is missing/);

    expect(created).toEqual(['att-new']);
    expect(mockFiles.has('attachments/att-new')).toBe(false);
  });
});
