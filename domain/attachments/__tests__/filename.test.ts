import {
  applyAttachmentRename,
  ATTACHMENT_STEM_MAX_LENGTH,
  filenameExtension,
  filenameStem,
  shareHandoffFilename,
  uniqueShareHandoffFilename,
} from '../filename';

describe('filenameExtension', () => {
  it('takes the last suffix after the final dot, lowercased', () => {
    expect(filenameExtension('receipt.JPG')).toBe('jpg');
    expect(filenameExtension('image.exe.jpg')).toBe('jpg');
  });

  it('returns null when there is no extension', () => {
    expect(filenameExtension('image')).toBeNull();
    expect(filenameExtension('notes.')).toBeNull();
    expect(filenameExtension('')).toBeNull();
  });
});

describe('filenameStem', () => {
  it('drops the last extension and keeps earlier dots', () => {
    expect(filenameStem('receipt.JPG')).toBe('receipt');
    expect(filenameStem('image.exe.jpg')).toBe('image.exe');
  });

  it('returns the name unchanged when there is no extension', () => {
    expect(filenameStem('image')).toBe('image');
    expect(filenameStem('notes.')).toBe('notes.');
    expect(filenameStem('')).toBe('');
  });
});

describe('applyAttachmentRename', () => {
  it('keeps the original extension and its case', () => {
    expect(applyAttachmentRename('receipt.JPG', 'hotel bill')).toEqual({
      ok: true,
      filename: 'hotel bill.JPG',
    });
    expect(applyAttachmentRename('image.exe.jpg', 'scan')).toEqual({
      ok: true,
      filename: 'scan.jpg',
    });
  });

  it('strips a typed extension that already matches', () => {
    expect(applyAttachmentRename('photo.jpg', 'hotel.jpg')).toEqual({
      ok: true,
      filename: 'hotel.jpg',
    });
  });

  it('renames extensionless names as a whole', () => {
    expect(applyAttachmentRename('image', 'passbook')).toEqual({
      ok: true,
      filename: 'passbook',
    });
  });

  it('rejects empty, illegal, and over-long stems', () => {
    expect(applyAttachmentRename('a.jpg', '   ')).toEqual({
      ok: false,
      message: 'Enter a name.',
    });
    expect(applyAttachmentRename('a.jpg', 'a/b')).toMatchObject({ ok: false });
    expect(
      applyAttachmentRename('a.jpg', 'x'.repeat(ATTACHMENT_STEM_MAX_LENGTH + 1)),
    ).toMatchObject({ ok: false });
  });
});

describe('shareHandoffFilename', () => {
  it('keeps the stored name and extension', () => {
    expect(shareHandoffFilename('A.pdf')).toBe('A.pdf');
    expect(shareHandoffFilename('hotel bill.JPG')).toBe('hotel bill.JPG');
  });

  it('uses only the last path segment', () => {
    expect(shareHandoffFilename('folder/A.pdf')).toBe('A.pdf');
    expect(shareHandoffFilename('..\\A.pdf')).toBe('A.pdf');
  });

  it('falls back when the stem is empty after cleanup', () => {
    expect(shareHandoffFilename('???.pdf')).toBe('file.pdf');
    expect(shareHandoffFilename('')).toBe('file');
  });

  it('prefixes Windows reserved device names', () => {
    expect(shareHandoffFilename('CON.pdf')).toBe('file CON.pdf');
  });
});

describe('uniqueShareHandoffFilename', () => {
  it('keeps the first name and suffixes later collisions', () => {
    const taken = new Set<string>();
    expect(uniqueShareHandoffFilename('receipt.jpg', taken)).toBe(
      'receipt.jpg',
    );
    taken.add('receipt.jpg');
    expect(uniqueShareHandoffFilename('Receipt.JPG', taken)).toBe(
      'Receipt (2).JPG',
    );
  });
});
