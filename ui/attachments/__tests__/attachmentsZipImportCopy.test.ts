import { attachmentsZipImportMessage } from '../attachmentsZipImportCopy';

describe('attachmentsZipImportMessage', () => {
  it('says how many files will rematch', () => {
    expect(attachmentsZipImportMessage(3)).toMatch(/3 file/);
    expect(attachmentsZipImportMessage(3)).toMatch(/rematch/i);
    expect(attachmentsZipImportMessage(3)).toMatch(/transactions/i);
  });
});
