import { filenameExtension } from '../filename';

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
