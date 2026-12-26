import * as FileSystem from 'expo-file-system/legacy';

import { clearAttachmentTempFiles } from '../attachmentFiles';

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///docs/',
  getInfoAsync: jest.fn(),
  readDirectoryAsync: jest.fn(),
  deleteAsync: jest.fn(),
}));

const getInfoMock = FileSystem.getInfoAsync as jest.Mock;
const readDirectoryMock = FileSystem.readDirectoryAsync as jest.Mock;
const deleteMock = FileSystem.deleteAsync as jest.Mock;

describe('clearAttachmentTempFiles', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('deletes every child entry in attachments/temp idempotently', async () => {
    getInfoMock.mockResolvedValue({ exists: true, isDirectory: true });
    readDirectoryMock.mockResolvedValue(['draft-1', 'draft-2']);
    deleteMock.mockResolvedValue(undefined);

    await clearAttachmentTempFiles();

    expect(readDirectoryMock).toHaveBeenCalledWith(
      'file:///docs/attachments/temp',
    );
    expect(deleteMock).toHaveBeenCalledWith(
      'file:///docs/attachments/temp/draft-1',
      { idempotent: true },
    );
    expect(deleteMock).toHaveBeenCalledWith(
      'file:///docs/attachments/temp/draft-2',
      { idempotent: true },
    );
  });

  it('ignores a missing temp directory', async () => {
    getInfoMock.mockResolvedValue({ exists: false, isDirectory: false });

    await expect(clearAttachmentTempFiles()).resolves.toBeUndefined();
    expect(readDirectoryMock).not.toHaveBeenCalled();
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it('propagates a listing failure so cleanup reports failed', async () => {
    getInfoMock.mockResolvedValue({ exists: true, isDirectory: true });
    readDirectoryMock.mockRejectedValue(new Error('cannot list'));

    await expect(clearAttachmentTempFiles()).rejects.toThrow('cannot list');
  });
});
