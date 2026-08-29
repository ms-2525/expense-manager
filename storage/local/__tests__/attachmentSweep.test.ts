import { sweepOrphanAttachmentFiles } from '../attachmentFiles';

const mockListed = ['keep-me', 'orphan', 'temp'];
const mockDeleted: string[] = [];

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///docs/',
  getInfoAsync: jest.fn(async (uri: string) => ({
    exists:
      uri.endsWith('attachments') || mockListed.some((n) => uri.endsWith(n)),
    isDirectory: uri.endsWith('attachments') || uri.endsWith('temp'),
  })),
  readDirectoryAsync: jest.fn(async () => mockListed),
  deleteAsync: jest.fn(async (uri: string) => {
    mockDeleted.push(uri);
  }),
  makeDirectoryAsync: jest.fn(async () => undefined),
}));

describe('sweepOrphanAttachmentFiles', () => {
  beforeEach(() => {
    mockDeleted.length = 0;
  });

  it('deletes extras under attachments/ and keeps temp plus listed keys', async () => {
    const result = await sweepOrphanAttachmentFiles(
      new Set(['attachments/keep-me']),
    );
    expect(result.deleted).toBe(1);
    expect(mockDeleted).toEqual(['file:///docs/attachments/orphan']);
  });
});
