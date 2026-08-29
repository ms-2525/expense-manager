import { fullBackupAttachmentWipeFailCopy } from '../clearAttachmentFiles';

describe('fullBackupAttachmentWipeFailCopy', () => {
  it('says old photos may still be on the phone, not missing', () => {
    const copy = fullBackupAttachmentWipeFailCopy();
    expect(copy).toMatch(/still be on this phone/i);
    expect(copy).not.toMatch(/look missing/i);
  });
});
