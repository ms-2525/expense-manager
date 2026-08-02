import {
  MAX_ATTACHMENTS_PER_TRANSACTION,
  MAX_BYTES_PER_FILE,
  MAX_BYTES_PER_TRANSACTION,
  validateAddAttachment,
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
