import {
  attachmentIsMissing,
  canMutateAttachments,
  filePresence,
} from '../policy';

describe('canMutateAttachments', () => {
  it('allows subscribed; blocks free', () => {
    expect(canMutateAttachments('subscribed')).toBe(true);
    expect(canMutateAttachments('free')).toBe(false);
  });
});

describe('filePresence', () => {
  it('maps bytes on disk to present / missing', () => {
    expect(filePresence(true)).toBe('present');
    expect(filePresence(false)).toBe('missing');
  });
});

describe('attachmentIsMissing', () => {
  it('is missing only when bytesPresent is false', () => {
    expect(attachmentIsMissing(false)).toBe(true);
    expect(attachmentIsMissing(true)).toBe(false);
    expect(attachmentIsMissing(undefined)).toBe(false);
  });
});
