import {
  MAX_ATTACHMENTS_PER_TRANSACTION,
  MAX_BYTES_PER_FILE,
  MAX_BYTES_PER_TRANSACTION,
  MAX_ZIP_UNCOMPRESSED_BYTES,
  validateAddAttachment,
  zipMemberBytesAcceptable,
  zipRestoreUncompressedCap,
} from '../limits';

describe('attachment limits', () => {
  it('exposes product caps', () => {
    expect(MAX_ATTACHMENTS_PER_TRANSACTION).toBe(5);
    expect(MAX_BYTES_PER_FILE).toBe(10 * 1024 * 1024);
    expect(MAX_BYTES_PER_TRANSACTION).toBe(25 * 1024 * 1024);
  });

  it('rejects a 6th file', () => {
    const existing = Array.from({ length: 5 }, () => ({ byteSize: 100 }));
    const result = validateAddAttachment(existing, { byteSize: 100 });
    expect(result).toEqual({
      code: 'count',
      message: expect.stringMatching(/5/i),
    });
  });

  it('rejects a file over 10 MB', () => {
    const result = validateAddAttachment([], {
      byteSize: MAX_BYTES_PER_FILE + 1,
    });
    expect(result).toEqual({
      code: 'file_size',
      message: expect.stringMatching(/10/i),
    });
  });

  it('rejects when total would exceed 25 MB', () => {
    const existing = [{ byteSize: 20 * 1024 * 1024 }];
    const result = validateAddAttachment(existing, {
      byteSize: 6 * 1024 * 1024,
    });
    expect(result).toEqual({
      code: 'total_size',
      message: expect.stringMatching(/25/i),
    });
  });

  it('allows a valid add under all caps', () => {
    expect(
      validateAddAttachment([{ byteSize: 1024 }], { byteSize: 2048 }),
    ).toBeNull();
  });

  it('allows exactly at per-file and per-tx caps', () => {
    expect(
      validateAddAttachment([], { byteSize: MAX_BYTES_PER_FILE }),
    ).toBeNull();
    expect(
      validateAddAttachment([{ byteSize: 15 * 1024 * 1024 }], {
        byteSize: 10 * 1024 * 1024,
      }),
    ).toBeNull();
  });
});

describe('zip restore caps', () => {
  it('uses 2× manifest total when that is below 200 MB', () => {
    expect(zipRestoreUncompressedCap(50)).toBe(100);
    expect(zipRestoreUncompressedCap(0)).toBe(MAX_ZIP_UNCOMPRESSED_BYTES);
  });

  it('refuses a size mismatch or oversize member before any write', () => {
    expect(
      zipMemberBytesAcceptable({
        decodedBytes: 20,
        manifestByteSize: 12,
        uncompressedSoFar: 0,
        uncompressedCap: 200,
      }),
    ).toEqual({ ok: false, reason: 'size_mismatch' });
    expect(
      zipMemberBytesAcceptable({
        decodedBytes: MAX_BYTES_PER_FILE + 1,
        manifestByteSize: MAX_BYTES_PER_FILE + 1,
        uncompressedSoFar: 0,
        uncompressedCap: MAX_ZIP_UNCOMPRESSED_BYTES,
      }),
    ).toEqual({ ok: false, reason: 'file_too_large' });
    expect(
      zipMemberBytesAcceptable({
        decodedBytes: 60,
        manifestByteSize: 60,
        uncompressedSoFar: 50,
        uncompressedCap: 100,
      }),
    ).toEqual({ ok: false, reason: 'zip_too_large' });
    expect(
      zipMemberBytesAcceptable({
        decodedBytes: 12,
        manifestByteSize: 12,
        uncompressedSoFar: 0,
        uncompressedCap: 24,
      }),
    ).toEqual({ ok: true });
    expect(
      zipMemberBytesAcceptable({
        decodedBytes: 12,
        manifestByteSize: null,
        uncompressedSoFar: 0,
        uncompressedCap: 24,
      }),
    ).toEqual({ ok: true });
  });
});
