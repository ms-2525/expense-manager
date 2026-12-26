import {
  clearAttachmentFilesAfterRestore,
  fullBackupAttachmentWipeFailCopy,
} from '../clearAttachmentFiles';

jest.mock('@/storage/local/attachmentFiles', () => ({
  clearPermanentAttachmentFiles: jest.fn(async () => undefined),
  clearAttachmentTempFiles: jest.fn(async () => undefined),
}));

const attachmentFiles = jest.requireMock('@/storage/local/attachmentFiles') as {
  clearPermanentAttachmentFiles: jest.Mock;
  clearAttachmentTempFiles: jest.Mock;
};

describe('clearAttachmentFilesAfterRestore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('clears permanent files and temp drafts', async () => {
    await clearAttachmentFilesAfterRestore();
    expect(attachmentFiles.clearPermanentAttachmentFiles).toHaveBeenCalledTimes(
      1,
    );
    expect(attachmentFiles.clearAttachmentTempFiles).toHaveBeenCalledTimes(1);
  });

  it('fails cleanup when temp clearing fails', async () => {
    attachmentFiles.clearAttachmentTempFiles.mockRejectedValueOnce(
      new Error('temp list boom'),
    );
    await expect(clearAttachmentFilesAfterRestore()).rejects.toThrow(
      'temp list boom',
    );
  });

  it('keeps the old photos warning copy', () => {
    const copy = fullBackupAttachmentWipeFailCopy();
    expect(copy).toMatch(/still be on this phone/i);
    expect(copy).not.toMatch(/look missing/i);
  });
});
