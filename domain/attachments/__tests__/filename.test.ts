import { filenameExtension, filenameStem } from '../filename';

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
