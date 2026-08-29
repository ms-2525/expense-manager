import {
  canonicalAttachmentStorageKey,
  isSafeAttachmentId,
} from '../storageKey';

describe('isSafeAttachmentId', () => {
  it('accepts uuid and existing test ids', () => {
    expect(isSafeAttachmentId('att-1')).toBe(true);
    expect(
      isSafeAttachmentId('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'),
    ).toBe(true);
  });

  it('rejects path traversal and separators', () => {
    expect(isSafeAttachmentId('../secret')).toBe(false);
    expect(isSafeAttachmentId('a/b')).toBe(false);
    expect(isSafeAttachmentId('a\\b')).toBe(false);
    expect(isSafeAttachmentId('..')).toBe(false);
    expect(isSafeAttachmentId('')).toBe(false);
  });
});

describe('canonicalAttachmentStorageKey', () => {
  it('builds attachments/{id}', () => {
    expect(canonicalAttachmentStorageKey('att-1')).toBe('attachments/att-1');
  });

  it('throws on unsafe ids', () => {
    expect(() => canonicalAttachmentStorageKey('../x')).toThrow(/invalid/i);
  });
});
