import {
  attachmentsZipFileTooLargeMessage,
  attachmentsZipNoMatchMessage,
  attachmentsZipSizeMismatchMessage,
  attachmentsZipTooLargeMessage,
} from '../attachmentsZipRestoreCopy';

describe('attachmentsZipNoMatchMessage', () => {
  it('explains empty books after a full restore', () => {
    expect(
      attachmentsZipNoMatchMessage({ zipFileCount: 3, recordCount: 0 }),
    ).toMatch(/no attachment records/i);
  });

  it('includes zip vs books counts when records exist but ids differ', () => {
    const message = attachmentsZipNoMatchMessage({
      zipFileCount: 3,
      recordCount: 5,
    });
    expect(message).toMatch(/3 file/);
    expect(message).toMatch(/5 record/);
    expect(message).toMatch(/Nothing was restored/);
  });
});

describe('zip fail-closed copy', () => {
  it('says no files were written on size / cap failures', () => {
    expect(attachmentsZipSizeMismatchMessage()).toMatch(/No files were written/i);
    expect(attachmentsZipTooLargeMessage()).toMatch(/No files were written/i);
    expect(attachmentsZipFileTooLargeMessage()).toMatch(/10 MB/i);
  });
});
