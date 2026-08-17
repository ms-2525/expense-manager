import { formatAttachmentBytes } from '../bytes';

describe('formatAttachmentBytes', () => {
  it('steps KB → MB → GB', () => {
    expect(formatAttachmentBytes(0)).toBe('0.0 KB');
    expect(formatAttachmentBytes(512)).toBe('0.5 KB');
    expect(formatAttachmentBytes(1536)).toBe('1.5 KB');
    expect(formatAttachmentBytes(2 * 1024 * 1024)).toBe('2.0 MB');
    expect(formatAttachmentBytes(1024 * 1024 * 1024)).toBe('1.0 GB');
    expect(formatAttachmentBytes(Math.round(1.5 * 1024 * 1024 * 1024))).toBe(
      '1.5 GB',
    );
  });
});
