import { filenameExtension } from './filename';

export type PreviewKind = 'image' | 'pdf' | 'other';

const IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'gif',
  'webp',
  'heic',
  'heif',
  'bmp',
]);

/**
 * Strip / fullscreen preview kind from MIME and/or filename.
 * MIME wins when it clearly identifies image or PDF.
 */
export function previewKindFrom(
  contentType: string | null | undefined,
  originalFilename: string,
): PreviewKind {
  const mime = (contentType ?? '').trim().toLowerCase();
  if (mime.startsWith('image/')) return 'image';
  if (mime === 'application/pdf') return 'pdf';

  const ext = filenameExtension(originalFilename);
  if (ext && IMAGE_EXTENSIONS.has(ext)) return 'image';
  if (ext === 'pdf') return 'pdf';
  return 'other';
}
