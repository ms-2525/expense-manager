import { previewKindFrom } from '../previewKind';

describe('previewKindFrom', () => {
  it('classifies image MIME as image', () => {
    expect(previewKindFrom('image/jpeg', 'x.bin')).toBe('image');
    expect(previewKindFrom('image/png', 'x')).toBe('image');
  });

  it('classifies image extensions when MIME missing', () => {
    expect(previewKindFrom(null, 'receipt.JPG')).toBe('image');
    expect(previewKindFrom(undefined, 'a.webp')).toBe('image');
    expect(previewKindFrom('', 'shot.heic')).toBe('image');
  });

  it('classifies PDF MIME or .pdf as pdf', () => {
    expect(previewKindFrom('application/pdf', 'x')).toBe('pdf');
    expect(previewKindFrom(null, 'invoice.PDF')).toBe('pdf');
  });

  it('classifies everything else as other', () => {
    expect(previewKindFrom('application/vnd.ms-excel', 'a.xls')).toBe('other');
    expect(previewKindFrom(null, 'notes.txt')).toBe('other');
    expect(previewKindFrom(null, 'image')).toBe('other');
  });
});
