import {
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
