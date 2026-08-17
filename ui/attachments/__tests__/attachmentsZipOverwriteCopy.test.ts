import { attachmentsZipOverwriteMessage } from '../attachmentsZipOverwriteCopy';

describe('attachmentsZipOverwriteMessage', () => {
  it('says how many files will be replaced', () => {
    expect(attachmentsZipOverwriteMessage(2)).toMatch(/2 file/);
    expect(attachmentsZipOverwriteMessage(2)).toMatch(/replaced/i);
  });
});
